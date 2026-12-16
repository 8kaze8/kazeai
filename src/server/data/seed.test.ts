import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CONTENT_LOCALES } from "@/content/common";
import { BLOCK_KEYS } from "@/content/blocks";
import { SEED_FILES } from "@/content/seed";
import { LOCALE_CODES } from "@/i18n/locales";
import { buildSeed } from "../../../scripts/prototype/build";
import { loadSeedBundle } from "./seed-bundle";

/** Records allowed to exist in English alone (none at the moment). */
const ENGLISH_ONLY = new Set<string>();

const placeholders = (s: string) =>
  [...s.matchAll(/\{([a-zA-Z0-9]+)\}/g)].map((m) => m[1]).sort();

/** Every string leaf with its path. */
function strings(v: unknown, at: string[] = []): [string, string][] {
  if (typeof v === "string") return [[at.join("."), v]];
  if (Array.isArray(v))
    return v.flatMap((x, i) => strings(x, [...at, String(i)]));
  if (v && typeof v === "object") {
    return Object.entries(v).flatMap(([k, x]) => strings(x, [...at, k]));
  }
  return [];
}

describe("seed bundle", () => {
  it("validates 100% against the zod schemas", async () => {
    await expect(loadSeedBundle()).resolves.toBeTruthy();
  });

  it("content locales are the app's locales", () => {
    expect([...CONTENT_LOCALES]).toEqual(LOCALE_CODES);
  });

  it("has a Turkish counterpart for every English record", async () => {
    const b = await loadSeedBundle();
    const missing: string[] = [];
    if (!b.profile.translations.tr) missing.push("profile");
    for (const entity of [
      "links",
      "quests",
      "loot",
      "timeline",
      "skills",
      "posts",
    ] as const) {
      for (const row of b[entity]) {
        const id = `${entity}:${row.key}`;
        if (
          row.translations.en &&
          !row.translations.tr &&
          !ENGLISH_ONLY.has(id)
        )
          missing.push(id);
        if (ENGLISH_ONLY.has(id) && row.translations.tr)
          missing.push(`${id} (should be EN only)`);
      }
    }
    for (const key of BLOCK_KEYS)
      if (!b.blocks[key]?.tr) missing.push(`blocks:${key}`);
    expect(missing).toEqual([]);
  });

  it("posts: published articles in both languages, no placeholders left", async () => {
    const posts = (await loadSeedBundle()).posts;
    expect(posts.length).toBeGreaterThanOrEqual(13);
    for (const p of posts) {
      expect(p.kind, p.key).toBe("article");
      expect(p.status, p.key).toBe("published");
      for (const locale of ["en", "tr"] as const) {
        const t = p.translations[locale];
        expect(t?.publishedAt, `${p.key} ${locale}`).toBeTruthy();
        expect(t?.seoTitle?.length, `${p.key} ${locale}`).toBeLessThanOrEqual(
          60,
        );
        expect(
          t?.seoDescription?.length,
          `${p.key} ${locale}`,
        ).toBeLessThanOrEqual(160);
      }
    }
  });

  it("has no empty or whitespace-only strings", async () => {
    const empty = strings(await loadSeedBundle()).filter(
      ([, s]) => s.trim() === "",
    );
    expect(empty).toEqual([]);
  });

  it("keeps every placeholder in translation", async () => {
    const b = await loadSeedBundle();
    const drift: string[] = [];
    const compare = (en: unknown, tr: unknown, where: string) => {
      const trByPath = new Map(strings(tr));
      for (const [p, s] of strings(en)) {
        const t = trByPath.get(p);
        if (
          t !== undefined &&
          placeholders(s).join() !== placeholders(t).join()
        ) {
          drift.push(`${where}.${p}: ${s} | ${t}`);
        }
      }
    };
    for (const [key, byLocale] of Object.entries(b.blocks))
      compare(byLocale.en, byLocale.tr, key);
    for (const q of b.quests)
      compare(q.translations.en, q.translations.tr, `quests.${q.key}`);
    expect(drift).toEqual([]);
  });

  it("keeps the prototype's 18 loot keys (saved games point at them) and adds 9", async () => {
    const keys = (await loadSeedBundle()).loot.map((l) => l.key);
    expect([...keys].sort()).toEqual(
      [
        ...Array.from({ length: 17 }, (_, i) => `l${i + 1}`),
        ...Array.from({ length: 10 }, (_, i) => `c${i + 1}`),
      ].sort(),
    );
  });

  it("is in sync with the prototype (npm run db:extract)", () => {
    const { bundle, mismatches } = buildSeed();
    expect(mismatches).toEqual([]);
    for (const name of SEED_FILES) {
      const file = path.resolve(
        import.meta.dirname,
        `../../../supabase/seed/${name}.json`,
      );
      expect(JSON.parse(readFileSync(file, "utf8")), name).toEqual(
        JSON.parse(JSON.stringify(bundle[name])),
      );
    }
  });
});
