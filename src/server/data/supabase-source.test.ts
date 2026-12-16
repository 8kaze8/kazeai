import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import type { ContentLocale } from "@/content/common";
import type { SeedBundle } from "@/content/seed";
import { loadSeedBundle } from "./seed-bundle";
import { createSeedSource } from "./seed-source";
import {
  camel,
  createSupabaseSource,
  mapAlternates,
  mapLoot,
  mapPost,
  mapProfile,
  mapQuest,
} from "./supabase-source";

const NOW = Date.parse("2026-12-20T12:00:00Z");
let bundle: SeedBundle;
beforeAll(async () => {
  bundle = await loadSeedBundle();
});

/* ── fixtures: the seed, shaped the way PostgREST returns it ──────────── */

const snake = (o: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(o).map(([k, v]) => [
      k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`),
      v,
    ]),
  );
/** Postgres serialises timestamptz with an explicit offset. */
const pgTime = (t: string | null) => (t ? t.replace("Z", "+00:00") : null);
const tr = (t: Record<string, unknown>, locale: ContentLocale) =>
  snake({ ...t, locale, publishedAt: pgTime(t.publishedAt as string | null) });

type Tables = Record<string, unknown[]>;

function rowsFor(locale: ContentLocale): Tables {
  const pick = <
    T extends { translations: Partial<Record<ContentLocale, object>> },
  >(
    list: T[],
  ) => list.filter((r) => r.translations[locale]);
  return {
    site_profile: [
      {
        cv_path: bundle.profile.cvPath,
        site_profile_translations: [
          tr({ ...bundle.profile.translations[locale] }, locale),
        ],
      },
    ],
    quests: pick(bundle.quests).map((q) => ({
      key: q.key,
      sort_order: q.sortOrder,
      icon: q.icon,
      accent: q.accent,
      room_span: q.roomSpan,
      demo_key: q.demoKey,
      quest_translations: [tr({ ...q.translations[locale] }, locale)],
    })),
    loot_items: pick(bundle.loot).map((l) => ({
      key: l.key,
      sort_order: l.sortOrder,
      kind: l.kind,
      tier: l.tier,
      trigger: l.trigger,
      icon: l.icon,
      quest: l.questKey ? { key: l.questKey } : null,
      loot_item_translations: [tr({ ...l.translations[locale] }, locale)],
    })),
    posts: pick(bundle.posts).map((p) => ({
      key: p.key,
      kind: p.kind,
      sort_order: p.sortOrder,
      dated: p.dated,
      cover_path: p.coverPath,
      post_translations: [tr({ ...p.translations[locale] }, locale)],
    })),
  };
}

/* ── a recording stand-in for the PostgREST query builder ─────────────── */

type Call = { table: string; select?: string; filters: string[] };

function fakeClient(tables: Tables, error: string | null = null) {
  const calls: Call[] = [];
  const client = {
    from(table: string) {
      const call: Call = { table, filters: [] };
      calls.push(call);
      const builder = {
        select(cols: string) {
          call.select = cols.replace(/\s+/g, " ");
          return builder;
        },
        eq(col: string, v: unknown) {
          call.filters.push(`${col}=eq.${String(v)}`);
          return builder;
        },
        not(col: string, op: string, v: unknown) {
          call.filters.push(`${col}=not.${op}.${String(v)}`);
          return builder;
        },
        order(col: string) {
          call.filters.push(`order=${col}`);
          return builder;
        },
        then(
          resolve: (r: {
            data: unknown;
            error: { message: string } | null;
          }) => void,
        ) {
          resolve(
            error
              ? { data: null, error: { message: error } }
              : { data: tables[table] ?? [], error: null },
          );
        },
      };
      return builder;
    },
  };
  return { client: client as unknown as SupabaseClient, calls };
}

describe("row → domain mappers", () => {
  it("camel-cases one level of keys", () => {
    expect(camel({ headline_metric: 1, demo_content: { keepMe: 1 } })).toEqual({
      headlineMetric: 1,
      demoContent: { keepMe: 1 },
    });
  });

  it("return exactly what the seed source returns, for every entity", async () => {
    const seed = createSeedSource(bundle, { now: () => NOW });
    for (const locale of ["en", "tr"] as const) {
      const t = rowsFor(locale);
      expect(mapProfile(t.site_profile?.[0], locale, NOW)).toEqual(
        await seed.profile(locale),
      );
      expect(t.quests?.map((r) => mapQuest(r, locale, NOW))).toEqual(
        await seed.quests(locale),
      );
      expect(t.loot_items?.map((r) => mapLoot(r, locale, NOW))).toEqual(
        await seed.loot(locale),
      );
      const posts = (t.posts ?? []).flatMap(
        (r) => mapPost(r, locale, NOW) ?? [],
      );
      expect(posts.map((p) => p.key).sort()).toEqual(
        (await seed.posts(locale)).map((p) => p.key).sort(),
      );
    }
  });

  it("drop translations that are not live yet", () => {
    const row = structuredClone(rowsFor("en").posts?.[0]) as {
      post_translations: { published_at: string | null }[];
    };
    expect(mapPost(row, "en", NOW)).not.toBeNull();
    for (const t of row.post_translations) t.published_at = null;
    expect(mapPost(row, "en", NOW)).toBeNull();
    for (const t of row.post_translations)
      t.published_at = "2027-01-01T00:00:00+00:00";
    expect(mapPost(row, "en", NOW)).toBeNull();
  });

  it("reject rows that break the domain schema", () => {
    const row = structuredClone(rowsFor("en").quests?.[0]) as {
      quest_translations: { slug: string }[];
    };
    const t = row.quest_translations[0];
    if (t) t.slug = "Not A Slug";
    expect(() => mapQuest(row, "en", NOW)).toThrow();
    expect(() => mapQuest({ key: "x" }, "en", NOW)).toThrow();
  });

  it("alternates come out in locale order, live ones only", () => {
    expect(
      mapAlternates(
        {
          key: "forge",
          translations: [
            {
              locale: "tr",
              slug: "creative-factory",
              published_at: "2026-12-16T00:00:00+00:00",
            },
            {
              locale: "en",
              slug: "creative-factory",
              published_at: "2026-12-16T00:00:00+00:00",
            },
          ],
        },
        NOW,
      ),
    ).toEqual([
      { locale: "en", slug: "creative-factory" },
      { locale: "tr", slug: "creative-factory" },
    ]);
    expect(
      mapAlternates(
        {
          key: "x",
          translations: [{ locale: "en", slug: "x", published_at: null }],
        },
        NOW,
      ),
    ).toEqual([]);
  });
});

describe("queries", () => {
  it("ask for published rows in one locale, joined to their translation", async () => {
    const { client, calls } = fakeClient(rowsFor("tr"));
    const src = createSupabaseSource(client, { now: () => NOW });
    const quests = await src.quests("tr");
    expect(quests).toHaveLength(15);
    const q = calls.at(-1);
    expect(q?.table).toBe("quests");
    expect(q?.select).toContain("quest_translations!inner(");
    expect(q?.filters).toEqual([
      "status=eq.published",
      "is_secret=eq.false",
      "quest_translations.locale=eq.tr",
      "quest_translations.published_at=not.is.null",
      "order=sort_order",
    ]);

    await src.quest("tr", "watchtower");
    expect(calls.at(-1)?.filters).toContain(
      "quest_translations.slug=eq.watchtower",
    );

    await src.block("tr", "dice.notes");
    expect(calls.at(-1)).toMatchObject({
      table: "content_blocks",
      filters: ["key=eq.dice.notes", "locale=eq.tr"],
    });
  });

  it("surface database errors instead of rendering nothing", async () => {
    const { client } = fakeClient({}, "permission denied");
    await expect(createSupabaseSource(client).quests("en")).rejects.toThrow(
      "content: quests: permission denied",
    );
  });

  it("validate block data and return null for a missing block", async () => {
    const good = bundle.blocks["status.lines"]?.en;
    const ok = fakeClient({ content_blocks: [{ data: good }] });
    expect(
      await createSupabaseSource(ok.client).block("en", "status.lines"),
    ).toEqual(good);
    const missing = fakeClient({ content_blocks: [] });
    expect(
      await createSupabaseSource(missing.client).block("en", "status.lines"),
    ).toBeNull();
    const broken = fakeClient({ content_blocks: [{ data: { initial: "" } }] });
    await expect(
      createSupabaseSource(broken.client).block("en", "status.lines"),
    ).rejects.toThrow();
  });
});
