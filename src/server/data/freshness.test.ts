import { beforeAll, describe, expect, it, vi } from "vitest";
import type { SeedBundle } from "@/content/seed";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
vi.mock("@/lib/env", () => ({ env: { CONTENT_SOURCE: "seed" } }));
vi.mock("@/lib/supabase/public", () => ({
  createPublicClient: () => {
    throw new Error("the seed source must not touch Supabase");
  },
}));

const { newest, seedFreshness } = await import("./freshness");
const { loadSeedBundle } = await import("./seed-bundle");

const NOW = Date.parse("2026-12-20T12:00:00Z");
let bundle: SeedBundle;
beforeAll(async () => {
  bundle = await loadSeedBundle();
});

describe("newest", () => {
  it("picks the latest date, normalizes to ISO UTC, ignores blanks", () => {
    expect(
      newest("2026-12-15T00:00:00Z", null, "2026-12-16T01:00:00+03:00", ""),
    ).toBe("2026-12-15T22:00:00.000Z");
    expect(newest(null, undefined)).toBeNull();
  });
});

describe("seedFreshness", () => {
  it("dates come from the content (publishedAt), never from now", () => {
    const f = seedFreshness(bundle, "en", NOW);
    expect(f.profile).toBe("2026-12-15T00:00:00.000Z");
    expect(f.quest.forge).toBe("2026-12-15T00:00:00.000Z");
    expect(f.blocks).toBeNull();
  });

  it("unpublished, future and secret rows have no date", () => {
    const b = structuredClone(bundle);
    const [first] = b.quests;
    if (!first) throw new Error("seed has no quests");
    first.translations.en = {
      ...first.translations.en!,
      publishedAt: "2027-01-01T00:00:00Z",
    };
    const f = seedFreshness(b, "en", NOW);
    expect(f.quest[first.key]).toBeUndefined();
    // a post published in both languages has a date; an unpublished one not
    const [post] = b.posts;
    if (!post) throw new Error("seed has no posts");
    expect(f.post[post.key]).toBeTruthy();
    post.translations.en = { ...post.translations.en!, publishedAt: null };
    expect(seedFreshness(b, "en", NOW).post[post.key]).toBeUndefined();
  });
});
