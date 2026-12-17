import { describe, expect, it } from "vitest";
import {
  blockSchemas,
  BLOCK_KEYS,
  isBlockKey,
  parseBlock,
} from "@/content/blocks";
import {
  fill,
  safeUrlSchema,
  slugSchema,
  template,
  text,
} from "@/content/common";
import { demoContentSchemas, questDemoSchema } from "@/content/demo";
import { lootItemSchema } from "@/content/loot";
import { postSchema } from "@/content/post";

describe("common rules", () => {
  it("safeUrl is the DB allowlist: https, mailto, site paths", () => {
    for (const ok of [
      "https://github.com/8kaze8",
      "mailto:hey@kazeai.dev",
      "/cv.pdf",
      "/",
      "/en/quests/creative-factory",
    ]) {
      expect(safeUrlSchema.safeParse(ok).success, ok).toBe(true);
    }
    for (const bad of [
      "http://kazeai.dev",
      "javascript:alert(1)",
      "//evil.example",
      "/\\evil.example",
      "data:text/html,x",
      "https://",
      " https://x.dev",
      "ftp://x",
    ]) {
      expect(safeUrlSchema.safeParse(bad).success, bad).toBe(false);
    }
  });

  it("slugs are lower-case ASCII kebab", () => {
    expect(slugSchema.safeParse("creative-factory").success).toBe(true);
    for (const bad of [
      "Creative",
      "kreatif-fabrikası",
      "a--b",
      "-a",
      "a b",
      "",
    ]) {
      expect(slugSchema.safeParse(bad).success, bad).toBe(false);
    }
  });

  it("text is never empty or padded", () => {
    expect(text().safeParse("ok").success).toBe(true);
    for (const bad of ["", " ", " padded", "padded "]) {
      expect(text().safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it("templates keep their placeholders", () => {
    const t = template("n", "total");
    expect(t.safeParse("{n} of {total}").success).toBe(true);
    expect(t.safeParse("{n} of 12").success).toBe(false);
    expect(fill("{n} of {total}, {n}", { n: 3, total: 12 })).toBe("3 of 12, 3");
    expect(fill("{n} {unknown}", { n: 1 })).toBe("1 {unknown}");
  });
});

describe("demo content", () => {
  it("has one schema per demo key, and the union discriminates on it", () => {
    expect(Object.keys(demoContentSchemas).sort()).toEqual([
      "babel",
      "catapult",
      "dna",
      "forge",
      "guild",
      "leanbot",
      "mcp",
      "medi",
      "mimario",
      "night",
      "none",
      "scrying",
      "social",
      "treasury",
      "watch",
      "workshop",
    ]);
    expect(
      questDemoSchema.safeParse({ demoKey: "none", content: {} }).success,
    ).toBe(true);
    // forge copy under a dna key is rejected
    expect(
      questDemoSchema.safeParse({ demoKey: "dna", content: { pipeline: {} } })
        .success,
    ).toBe(false);
    expect(
      questDemoSchema.safeParse({ demoKey: "nope", content: {} }).success,
    ).toBe(false);
  });

  it("checks the demos' internal consistency", () => {
    const mcpBase = {
      heading: "h",
      note: "n",
      center: "chat",
      servers: Array.from({ length: 5 }, (_, i) => ({
        name: `s${i}`,
        role: "r",
        spell: "x",
      })),
      callLabel: "Call {name}",
      console: {
        idle: "i",
        ask: "“{role}”",
        line: "{name}: {spell}",
        done: "d",
        wholeAsk: "w",
        wholeDone: "w",
      },
      whole: "w",
      roadName: "r",
    };
    expect(
      demoContentSchemas.mcp.safeParse({
        ...mcpBase,
        wholeOrder: [4, 0, 3, 2, 1],
      }).success,
    ).toBe(true);
    expect(
      demoContentSchemas.mcp.safeParse({
        ...mcpBase,
        wholeOrder: [4, 4, 3, 2, 1],
      }).success,
    ).toBe(false);
  });
});

describe("loot rules (mirror the DB CHECKs)", () => {
  const base = {
    locale: "en",
    key: "l1",
    sortOrder: 0,
    tier: "epic",
    icon: "forge",
    name: "Hammer",
    value: "13 pipelines",
    publishedAt: null,
  } as const;

  it("results come from a quest (with its key) or the door", () => {
    expect(
      lootItemSchema.safeParse({
        ...base,
        kind: "result",
        trigger: "quest",
        questKey: "forge",
        how: null,
      }).success,
    ).toBe(true);
    expect(
      lootItemSchema.safeParse({
        ...base,
        kind: "result",
        trigger: "quest",
        questKey: null,
        how: null,
      }).success,
    ).toBe(false);
    expect(
      lootItemSchema.safeParse({
        ...base,
        kind: "result",
        trigger: "fed",
        questKey: null,
        how: null,
      }).success,
    ).toBe(false);
  });

  it("curios come from events and say how to find them", () => {
    expect(
      lootItemSchema.safeParse({
        ...base,
        kind: "curio",
        trigger: "fed",
        questKey: null,
        how: "Feed someone",
      }).success,
    ).toBe(true);
    expect(
      lootItemSchema.safeParse({
        ...base,
        kind: "curio",
        trigger: "fed",
        questKey: null,
        how: null,
      }).success,
    ).toBe(false);
  });
});

describe("posts", () => {
  const base = {
    locale: "en",
    key: "k",
    sortOrder: 0,
    coverPath: null,
    slug: "k",
    title: "T",
    category: "C",
    tags: ["#AI"],
    seoTitle: null,
    seoDescription: null,
    publishedAt: null,
  } as const;

  it("articles have a body, subtitle, date and reading time; samples have none", () => {
    const article = {
      ...base,
      kind: "article",
      dated: "2026-12-15",
      subtitle: "S",
      bodyMd: "Body",
      readingMinutes: 7,
    };
    const sample = {
      ...base,
      kind: "sample",
      dated: null,
      subtitle: null,
      bodyMd: null,
      readingMinutes: null,
    };
    expect(postSchema.safeParse(article).success).toBe(true);
    expect(postSchema.safeParse(sample).success).toBe(true);
    expect(postSchema.safeParse({ ...article, bodyMd: null }).success).toBe(
      false,
    );
    expect(postSchema.safeParse({ ...sample, bodyMd: "x" }).success).toBe(
      false,
    );
    expect(postSchema.safeParse({ ...article, tags: ["AI"] }).success).toBe(
      false,
    );
  });
});

describe("block registry", () => {
  it("knows every key and only those", () => {
    expect(BLOCK_KEYS).toHaveLength(Object.keys(blockSchemas).length);
    expect(isBlockKey("dice.notes")).toBe(true);
    expect(isBlockKey("toString")).toBe(false);
    expect(() => parseBlock("status.lines", { initial: "x" })).toThrow();
  });
});
