import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import type { ContentLocale } from "@/content/common";
import type { SeedBundle } from "@/content/seed";
import { env } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import { contentLife, dbNextPublishAt, seedNextPublishAt } from "./schedule";
import { loadSeedBundle } from "./seed-bundle";
import { isLive } from "./source";
import { contentTags } from "./tags";

/**
 * When each piece of public content last changed, per language: the input
 * for sitemap `lastModified` and JSON-LD `dateModified`. Never "now".
 *
 *   - Supabase: the newest `updated_at` of the published base row and its
 *     translation (the admin's trigger stamps both on every write).
 *   - Seed: the JSON has no `updated_at`, so the translation's
 *     `publishedAt` is the newest date it knows. Blocks carry no date.
 *
 * Timestamps are ISO-8601 UTC. `null` = no dated row (unknown, so the
 * sitemap omits `lastModified` rather than inventing one).
 */
export type Freshness = {
  profile: string | null;
  links: string | null;
  quests: string | null;
  loot: string | null;
  timeline: string | null;
  skills: string | null;
  posts: string | null;
  blocks: string | null;
  /** Per quest key / post key. */
  quest: Record<string, string>;
  post: Record<string, string>;
};

/** The newest of some ISO timestamps, as ISO-8601 UTC (or null). */
export function newest(
  ...dates: ReadonlyArray<string | null | undefined>
): string | null {
  let best: number | null = null;
  for (const d of dates) {
    if (!d) continue;
    const t = Date.parse(d);
    if (Number.isFinite(t) && (best === null || t > best)) best = t;
  }
  return best === null ? null : new Date(best).toISOString();
}

type Dated = { key: string; at: string };

function summarize(
  rows: Record<Exclude<keyof Freshness, "quest" | "post">, Dated[]>,
): Freshness {
  const max = (list: Dated[]) => newest(...list.map((r) => r.at));
  const byKey = (list: Dated[]) =>
    Object.fromEntries(list.map((r) => [r.key, r.at]));
  return {
    profile: max(rows.profile),
    links: max(rows.links),
    quests: max(rows.quests),
    loot: max(rows.loot),
    timeline: max(rows.timeline),
    skills: max(rows.skills),
    posts: max(rows.posts),
    blocks: max(rows.blocks),
    quest: byKey(rows.quests),
    post: byKey(rows.posts),
  };
}

/** Seed: the publish date of every live translation (RLS rules). */
export function seedFreshness(
  bundle: SeedBundle,
  locale: ContentLocale,
  now: number = Date.now(),
): Freshness {
  const live = (row: {
    key?: string;
    status?: "draft" | "published";
    isSecret?: boolean;
    translations: Partial<
      Record<ContentLocale, { publishedAt: string | null }>
    >;
  }): Dated[] => {
    if (row.status !== undefined && row.status !== "published") return [];
    if (row.isSecret) return [];
    const at = row.translations[locale]?.publishedAt ?? null;
    if (!at || !isLive(at, now)) return [];
    return [{ key: row.key ?? "", at: new Date(at).toISOString() }];
  };
  return summarize({
    profile: live(bundle.profile),
    links: bundle.links.flatMap(live),
    quests: bundle.quests.flatMap(live),
    loot: bundle.loot.flatMap(live),
    timeline: bundle.timeline.flatMap(live),
    skills: bundle.skills.flatMap(live),
    posts: bundle.posts.flatMap(live),
    blocks: [],
  });
}

const stamp = z.object({
  updated_at: z.string(),
  published_at: z.string().nullable(),
});
const baseRow = z.looseObject({
  key: z.string().optional(),
  updated_at: z.string(),
});

/** Supabase: newest `updated_at` of each published base row + translation. */
export async function supabaseFreshness(
  db: SupabaseClient,
  locale: ContentLocale,
  now: number = Date.now(),
): Promise<Freshness> {
  const read = async (
    table: string,
    translations: string,
    opts: { key?: boolean; status?: boolean; secret?: boolean } = {},
  ): Promise<Dated[]> => {
    let q = db
      .from(table)
      .select(
        `${opts.key ? "key, " : ""}updated_at, ${translations}!inner(updated_at, published_at)`,
      )
      .eq(`${translations}.locale`, locale)
      .not(`${translations}.published_at`, "is", null);
    if (opts.status !== false) q = q.eq("status", "published");
    if (opts.secret) q = q.eq("is_secret", false);
    const res = await q;
    if (res.error) throw new Error(`freshness: ${table}: ${res.error.message}`);
    return z
      .array(z.unknown())
      .parse(res.data ?? [])
      .flatMap((raw) => {
        const r = baseRow.parse(raw);
        const t = z.array(stamp).length(1).parse(r[translations])[0];
        if (!t || !isLive(t.published_at, now)) return [];
        const at = newest(r.updated_at, t.updated_at);
        return at ? [{ key: r.key ?? "", at }] : [];
      });
  };
  const blocks = async (): Promise<Dated[]> => {
    const res = await db
      .from("content_blocks")
      .select("key, updated_at")
      .eq("locale", locale);
    if (res.error) throw new Error(`freshness: blocks: ${res.error.message}`);
    return z
      .array(z.object({ key: z.string(), updated_at: z.string() }))
      .parse(res.data ?? [])
      .map((b) => ({ key: b.key, at: newest(b.updated_at) ?? b.updated_at }));
  };
  const [profile, links, quests, loot, timeline, skills, posts, blockRows] =
    await Promise.all([
      read("site_profile", "site_profile_translations", { status: false }),
      read("links", "link_translations"),
      read("quests", "quest_translations", { key: true, secret: true }),
      read("loot_items", "loot_item_translations"),
      read("timeline_entries", "timeline_entry_translations"),
      read("skills", "skill_translations"),
      read("posts", "post_translations", { key: true }),
      blocks(),
    ]);
  return summarize({
    profile,
    links,
    quests,
    loot,
    timeline,
    skills,
    posts,
    blocks: blockRows,
  });
}

/** Which source answers, as a cache-key component (see ./index.ts). */
type Origin = "seed" | `supabase:${string}`;

async function cachedFreshness(
  from: Origin,
  locale: ContentLocale,
): Promise<Freshness> {
  "use cache";
  // Any content write may move a date: file it under every content tag.
  cacheTag(contentTags.all);
  // …and so may a scheduled translation going live (./schedule.ts).
  if (from === "seed") {
    const bundle = await loadSeedBundle();
    cacheLife(contentLife(seedNextPublishAt(bundle, Date.now()), Date.now()));
    return seedFreshness(bundle, locale);
  }
  const db = createPublicClient();
  cacheLife(contentLife(await dbNextPublishAt(db), Date.now()));
  return supabaseFreshness(db, locale);
}

/** Last-change dates of the public content in `locale`. */
export const getFreshness = (locale: ContentLocale) =>
  cachedFreshness(
    env.CONTENT_SOURCE === "supabase"
      ? `supabase:${env.NEXT_PUBLIC_SUPABASE_URL}`
      : "seed",
    locale,
  );
