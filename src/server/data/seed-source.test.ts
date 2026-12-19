import { beforeAll, describe, expect, it } from "vitest";
import { BLOCK_KEYS } from "@/content/blocks";
import type { SeedBundle } from "@/content/seed";
import { loadSeedBundle } from "./seed-bundle";
import { createSeedSource } from "./seed-source";
import { comparePosts, isLive } from "./source";

const NOW = Date.parse("2026-12-20T12:00:00Z");
/** A real post, turned back into a draft where a test needs one. */
const ARTICLE = "what-is-mcp-model-context-protocol";
const ARTICLE_TR = "mcp-nedir-model-context-protocol-rehberi";

let bundle: SeedBundle;
beforeAll(async () => {
  bundle = await loadSeedBundle();
});

const source = (b: SeedBundle = bundle) =>
  createSeedSource(b, { now: () => NOW });
const clone = () => structuredClone(bundle);
/** The bundle with ARTICLE unpublished in both languages. */
const withDraft = () => {
  const b = clone();
  const article = b.posts.find((p) => p.key === ARTICLE);
  if (!article?.translations.en || !article.translations.tr)
    throw new Error("article");
  article.translations.en.publishedAt = null;
  article.translations.tr.publishedAt = null;
  return b;
};

describe("seed source: what the prototype shows", () => {
  it("profile, in both languages", async () => {
    const en = await source().profile("en");
    expect(en?.name).toBe("Kadir Zeyrek (Kaze)");
    expect(en?.mottoLines).toEqual(["Product Brain,", "Developer", "Hands."]);
    expect(en?.cvPath).toBe("cv.pdf");
    expect((await source().profile("tr"))?.locale).toBe("tr");
  });

  it("links: email, LinkedIn, GitHub, CV, in order, with the safe URLs", async () => {
    const links = await source().links("en");
    expect(links.map((l) => [l.key, l.url])).toEqual([
      ["email", "mailto:hey@kazeai.dev"],
      ["linkedin", "https://www.linkedin.com/in/kadir-zeyrek"],
      ["github", "https://github.com/8kaze8"],
      ["cv", "/cv.pdf"],
    ]);
  });

  it("fifteen quests in Dungeon order, each with its demo copy", async () => {
    const quests = await source().quests("en");
    expect(quests.map((q) => q.key)).toEqual([
      "forge",
      "catapult",
      "dna",
      "scrying",
      "babel",
      "mcp",
      "watch",
      "night",
      "treasury",
      "workshop",
      "guild",
      "leanbot",
      "mimario",
      "social",
      "medi",
    ]);
    // five rows of 12 columns; the Sealed Door (3) closes the last one
    expect(quests.map((q) => q.roomSpan)).toEqual([
      7, 5, 4, 4, 4, 3, 3, 3, 3, 5, 4, 3, 3, 3, 3,
    ]);
    for (const q of quests) expect(q.demo.demoKey).toBe(q.key);
    const forge = quests[0];
    if (forge?.demo.demoKey !== "forge") throw new Error("forge demo");
    expect(forge.demo.content.pipeline.stages.map((s) => s.name)).toEqual([
      "Brief",
      "Create",
      "Check",
      "Tag",
      "Launch",
      "Read",
    ]);
    expect(forge.headlineMetric).toBe("Thousands of AI creatives a month");
  });

  it("finds a quest by its slug in that language only", async () => {
    expect((await source().quest("en", "watchtower"))?.key).toBe("watch");
    expect((await source().quest("tr", "watchtower"))?.locale).toBe("tr");
    expect(await source().quest("en", "nope")).toBeNull();
  });

  it("27 loot items; results know their quest", async () => {
    const loot = await source().loot("en");
    expect(loot).toHaveLength(27);
    expect(loot.filter((l) => l.kind === "result")).toHaveLength(17);
    expect(loot.find((l) => l.key === "l4")).toMatchObject({
      questKey: "watch",
      tier: "rare",
      name: "Boots of Haste",
    });
    expect(loot.find((l) => l.key === "l10")).toMatchObject({
      trigger: "friend",
      questKey: null,
      tier: "mythic",
    });
    expect(loot.find((l) => l.key === "c8")).toMatchObject({
      trigger: "scholar",
      how: "Read a post, all of it",
    });
    // P-DEC-11: the Word Wall's shout
    expect(loot.at(-2)).toMatchObject({
      key: "c9",
      kind: "curio",
      tier: "legendary",
      trigger: "shout",
      name: "Thu'um of the Tabby",
      value: "Alba's shout. Unrelenting.",
      how: "Learn the three words on the roof",
    });
    // P-DEC-14: Casper's star, the last curio
    expect(loot.at(-1)).toMatchObject({
      key: "c10",
      kind: "curio",
      tier: "priceless",
      trigger: "casper",
      name: "Casper's Star",
      value: "Casper, my dear friend.",
      how: "Look up on the roof",
    });
    const tr = await source().loot("tr");
    expect(tr.at(-1)).toMatchObject({
      key: "c10",
      name: "Casper'ın Yıldızı",
      value: "Casper, canım arkadaşım.",
      how: "Çatıda yukarı bak",
    });
  });

  it("timeline and skills, in order", async () => {
    const tl = await source().timeline("en");
    expect(tl.map((e) => e.whenLabel)).toEqual([
      "Dec 2025 – now",
      "2025",
      "2021 – 2025",
      "Earlier",
      "Oct 2026",
      "May 2026",
    ]);
    expect(tl[3]?.detail).toBeNull();
    const skills = await source().skills("en");
    expect(skills).toHaveLength(13);
    expect(skills[0]?.name).toBe("Agentic AI");
  });

  it("every block parses in both languages", async () => {
    for (const key of BLOCK_KEYS) {
      expect(await source().block("en", key), key).not.toBeNull();
      expect(await source().block("tr", key), key).not.toBeNull();
    }
    const notes = await source().block("en", "dice.notes");
    expect(notes?.notes.at(-1)?.text).toBe(
      "Natural 20. You may now pet the cat. (You always could.)",
    );
  });
});

describe("seed source: publishing rules (same as RLS)", () => {
  it("fourteen articles in both languages; a draft is invisible", async () => {
    for (const locale of ["en", "tr"] as const) {
      const posts = await source().posts(locale);
      expect(posts, locale).toHaveLength(14);
      expect(posts.every((p) => p.kind === "article" && !!p.bodyMd)).toBe(true);
    }
    const s = source(withDraft());
    expect((await s.posts("en")).map((p) => p.key)).not.toContain(ARTICLE);
    expect(await s.post("en", ARTICLE)).toBeNull();
    expect(await s.alternates("post", ARTICLE)).toEqual([]);
  });

  it("publishing English only makes it English only", async () => {
    const b = withDraft();
    const article = b.posts.find((p) => p.key === ARTICLE);
    if (!article?.translations.en) throw new Error("article");
    article.translations.en.publishedAt = "2026-12-18T09:00:00Z";
    const s = source(b);
    const post = await s.post("en", ARTICLE);
    expect(post?.readingMinutes).toBeGreaterThan(0);
    expect(await s.post("tr", ARTICLE_TR)).toBeNull();
    expect(await s.alternates("post", ARTICLE)).toEqual([
      { locale: "en", slug: ARTICLE },
    ]);
    expect(await s.postsMissingIn("tr")).toEqual([
      { key: ARTICLE, alternates: [{ locale: "en", slug: ARTICLE }] },
    ]);
    expect(await s.postsMissingIn("en")).toEqual([]);
  });

  it("future-dated translations wait for their time", async () => {
    const b = withDraft();
    const article = b.posts.find((p) => p.key === ARTICLE);
    if (!article?.translations.en) throw new Error("article");
    article.translations.en.publishedAt = "2027-01-01T00:00:00Z";
    expect(await source(b).post("en", ARTICLE)).toBeNull();
  });

  it("drafts and secrets are hidden, and so is their loot", async () => {
    const b = clone();
    const watch = b.quests.find((q) => q.key === "watch");
    const medi = b.quests.find((q) => q.key === "medi");
    if (!watch || !medi) throw new Error("quests");
    watch.status = "draft";
    medi.isSecret = true;
    const s = source(b);
    const keys = (await s.quests("en")).map((q) => q.key);
    expect(keys).not.toContain("watch");
    expect(keys).not.toContain("medi");
    expect(await s.quest("en", "watchtower")).toBeNull();
    expect(await s.alternates("quest", "medi")).toEqual([]);
    const loot = (await s.loot("en")).map((l) => l.key);
    expect(loot).not.toContain("l4");
    expect(loot).toContain("l5"); // the Creative Factory's
    expect(loot).not.toContain("l9");
    expect(loot).toHaveLength(25);
  });

  it("an unpublished translation hides only that language", async () => {
    const b = clone();
    const forge = b.quests.find((q) => q.key === "forge");
    if (!forge?.translations.tr) throw new Error("forge tr");
    forge.translations.tr.publishedAt = null;
    const s = source(b);
    expect((await s.quests("tr")).map((q) => q.key)).not.toContain("forge");
    expect((await s.quests("en")).map((q) => q.key)).toContain("forge");
    expect(await s.alternates("quest", "forge")).toEqual([
      { locale: "en", slug: "creative-factory" },
    ]);
  });

  it("a missing block is null (the caller decides the fallback)", async () => {
    const b = clone();
    delete b.blocks["roof.sign"]?.tr;
    expect(await source(b).block("tr", "roof.sign")).toBeNull();
  });
});

describe("helpers", () => {
  it("isLive", () => {
    expect(isLive(null, NOW)).toBe(false);
    expect(isLive("2026-12-20T12:00:00Z", NOW)).toBe(true);
    expect(isLive("2026-12-20T12:00:01Z", NOW)).toBe(false);
  });

  it("comparePosts: articles newest first, then samples by sort order", () => {
    const posts = [
      { kind: "sample", dated: null, sortOrder: 2 },
      { kind: "article", dated: "2026-01-01", sortOrder: 9 },
      { kind: "sample", dated: null, sortOrder: 1 },
      { kind: "article", dated: "2026-12-15", sortOrder: 0 },
    ] as const;
    expect(
      [...posts].sort(comparePosts).map((p) => p.dated ?? p.sortOrder),
    ).toEqual(["2026-12-15", "2026-01-01", 1, 2]);
  });
});

describe("seed source: drafts preview (CONTENT_PREVIEW_DRAFTS)", () => {
  it("serves the unpublished post in both languages only when asked", async () => {
    const b = withDraft();
    expect((await source(b).posts("en")).map((p) => p.key)).not.toContain(
      ARTICLE,
    );
    const drafts = createSeedSource(b, { now: () => NOW, drafts: true });
    for (const locale of ["en", "tr"] as const) {
      const post = (await drafts.posts(locale)).find((p) => p.key === ARTICLE);
      expect(post?.publishedAt, locale).toBeNull();
    }
    expect(await drafts.alternates("post", ARTICLE)).toEqual([
      { locale: "en", slug: ARTICLE },
      { locale: "tr", slug: ARTICLE_TR },
    ]);
  });
});
