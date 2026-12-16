import { describe, expect, it, vi } from "vitest";
import type { SeedBundle } from "@/content/seed";

/*
 * A language without a live profile must not take its pages down: the
 * default language's profile stands in (the admin cannot unpublish the
 * profile; this is the safety net for rows edited elsewhere).
 */

const cache = vi.hoisted(() => ({ tags: [] as string[][] }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  cacheLife: () => {},
  cacheTag: (...tags: string[]) => cache.tags.push(tags),
}));
vi.mock("@/lib/env", () => ({ env: { CONTENT_SOURCE: "seed" } }));
vi.mock("@/lib/supabase/public", () => ({ createPublicClient: () => null }));
vi.mock("./seed-bundle", async (original) => {
  const real: { loadSeedBundle(): Promise<SeedBundle> } = await original();
  const bundle = structuredClone(await real.loadSeedBundle());
  const tr = bundle.profile.translations.tr;
  if (!tr) throw new Error("fixture: tr profile");
  tr.publishedAt = null; // unpublished in Turkish
  return { loadSeedBundle: async () => bundle };
});

const data = await import("./index");

vi.setSystemTime(new Date("2026-12-20T12:00:00Z"));

describe("getProfile", () => {
  it("falls back to the English profile, refreshed with it", async () => {
    const tr = await data.getProfile("tr");
    expect(tr?.locale).toBe("en");
    expect(tr?.name).toBe((await data.getProfile("en"))?.name);
    expect(cache.tags[0]).toEqual([
      "content",
      "profile",
      "profile:tr",
      "profile:en",
    ]);
  });
});
