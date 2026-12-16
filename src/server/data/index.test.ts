import { beforeEach, describe, expect, it, vi } from "vitest";

const cache = vi.hoisted(() => ({
  tags: [] as string[][],
  lives: [] as unknown[],
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  cacheLife: (profile: unknown) => cache.lives.push(profile),
  cacheTag: (...tags: string[]) => cache.tags.push(tags),
}));
vi.mock("@/lib/env", () => ({ env: { CONTENT_SOURCE: "seed" } }));
vi.mock("@/lib/supabase/public", () => ({
  createPublicClient: () => {
    throw new Error("the seed source must not touch Supabase");
  },
}));

const data = await import("./index");
const { MAX_LIFE } = await import("./schedule");

vi.setSystemTime(new Date("2026-12-20T12:00:00Z"));

beforeEach(() => {
  cache.tags.length = 0;
  cache.lives.length = 0;
});

describe("cached content reads", () => {
  it("cache forever and tag entity + locale (+ item)", async () => {
    await data.getQuest("tr", "watchtower");
    expect(cache.lives).toEqual([MAX_LIFE]);
    expect(cache.tags).toEqual([
      ["content", "quests", "quests:tr", "quests:tr:watchtower"],
    ]);
    await data.getLoot("en");
    expect(cache.tags.at(-1)).toEqual(["content", "loot", "loot:en", "quests"]);
  });

  it("cache only until the next scheduled translation goes live", async () => {
    // The seed publishes everything at 2026-12-15T00:00:00Z.
    vi.setSystemTime(new Date("2026-12-14T23:00:00Z"));
    try {
      expect(await data.getQuests("en")).toEqual([]);
      await data.getPosts("en");
      await data.getAlternates("quest", "forge");
      expect(cache.lives).toEqual(
        Array(3).fill({ stale: 300, revalidate: 3600, expire: 3660 }),
      );
      // Blocks have no publication date.
      cache.lives.length = 0;
      await data.getBlock("en", "roof.sign");
      expect(cache.lives).toEqual(["max"]);
    } finally {
      vi.setSystemTime(new Date("2026-12-20T12:00:00Z"));
    }
  });

  it("read the seed when CONTENT_SOURCE is seed", async () => {
    expect((await data.getQuests("en")).map((q) => q.key)).toHaveLength(15);
    expect((await data.getProfile("tr"))?.locale).toBe("tr");
  });

  it("tag blocks per key and fall back to English for a missing block", async () => {
    const block = await data.getBlock("tr", "roof.sign");
    expect(block.heading).toBe("Ay bir D20.");
    expect(cache.tags.at(-1)).toEqual([
      "content",
      "blocks",
      "blocks:tr",
      "blocks:tr:roof.sign",
    ]);
  });

  it("give hreflang alternates for published translations only", async () => {
    expect(await data.getAlternates("quest", "forge")).toEqual([
      { locale: "en", slug: "creative-factory" },
      { locale: "tr", slug: "creative-factory" },
    ]);
    expect(
      await data.getAlternates("post", "what-is-mcp-model-context-protocol"),
    ).toEqual([
      { locale: "en", slug: "what-is-mcp-model-context-protocol" },
      { locale: "tr", slug: "mcp-nedir-model-context-protocol-rehberi" },
    ]);
    expect(await data.getAlternates("post", "no-such-post")).toEqual([]);
  });

  it("export the tag helpers admin actions need", () => {
    expect(data.contentTags.entity("posts")).toBe("posts");
    expect(data.tagsFor("skills", "en")).toEqual([
      "content",
      "skills",
      "skills:en",
    ]);
  });
});
