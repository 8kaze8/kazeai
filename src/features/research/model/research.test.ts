import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import en from "@messages/en.json";
import tr from "@messages/tr.json";
import type { Post } from "@/content/post";
import { matches, pickCategory, pickTag } from "./labFilter";
import { around, categories, finishedState, tagsOf } from "./pile";
import {
  countWords,
  minutesLeft,
  readingMinutes,
  readProgress,
  roadStep,
} from "./reading";

describe("reading time", () => {
  it("counts words, not punctuation or spacing", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("  One, two —  three!\n\nfour ")).toBe(4);
    expect(countWords("Alba'yı gördün mü? 5fps")).toBe(4);
  });

  it("estimates whole minutes at 200 wpm, at least one", () => {
    expect(readingMinutes(0)).toBe(1);
    expect(readingMinutes(200)).toBe(1);
    expect(readingMinutes(201)).toBe(2);
    expect(readingMinutes(1300)).toBe(7);
  });

  it("measures progress from the bottom of the view", () => {
    const m = { height: 600, proseTop: 400, proseHeight: 2000 };
    expect(readProgress({ ...m, scrollTop: 0 })).toBe(0.1);
    expect(readProgress({ ...m, scrollTop: 1800 })).toBe(1);
    expect(readProgress({ ...m, scrollTop: 5000 })).toBe(1);
    expect(readProgress({ ...m, proseTop: 2000, scrollTop: 0 })).toBe(0);
  });

  it("rounds minutes left up (lab.js Math.ceil)", () => {
    expect(minutesLeft(7, 0)).toBe(7);
    expect(minutesLeft(7, 0.5)).toBe(4);
    expect(minutesLeft(7, 0.99)).toBe(1);
    expect(minutesLeft(7, 1)).toBe(0);
    expect(minutesLeft(7, 1.4)).toBe(0);
  });
});

describe("the reading road", () => {
  const base = { minutes: 7, allSeen: false, missed: false, far: 0 };

  it("walks with the text, capped at 97 %, at least 1 min left", () => {
    expect(roadStep({ ...base, progress: 0.5 })).toEqual({
      kind: "walk",
      x: 0.485,
      label: { kind: "left", minutes: 4 },
      fly: false,
      far: 0.485,
    });
    const end = roadStep({ ...base, progress: 0.999 });
    expect(end.kind === "walk" && end.label).toEqual({
      kind: "left",
      minutes: 1,
    });
  });

  it("at the end: nearly there, or by eagle when chapters were skipped", () => {
    expect(roadStep({ ...base, progress: 1 })).toMatchObject({
      x: 0.97,
      label: { kind: "nearly" },
    });
    expect(roadStep({ ...base, progress: 1, missed: true })).toMatchObject({
      label: { kind: "eagle" },
    });
  });

  it("skipping more than 16 % with chapters missed is a flight", () => {
    expect(
      roadStep({ ...base, progress: 0.5, missed: true, far: 0.3 }).kind,
    ).toBe("walk");
    expect(
      roadStep({ ...base, progress: 0.5, missed: true, far: 0.3 }),
    ).toMatchObject({ fly: true });
    expect(
      roadStep({ ...base, progress: 0.5, missed: true, far: 0.4 }),
    ).toMatchObject({ fly: false });
    expect(
      roadStep({ ...base, progress: 0.5, missed: false, far: 0 }),
    ).toMatchObject({ fly: false });
  });

  it("only a real reading arrives", () => {
    expect(roadStep({ ...base, progress: 1, allSeen: true })).toEqual({
      kind: "done",
    });
    expect(roadStep({ ...base, progress: 0.9, allSeen: true }).kind).toBe(
      "walk",
    );
  });
});

const post = (p: Partial<Post>): Post =>
  ({
    locale: "en",
    key: "k",
    kind: "sample",
    sortOrder: 0,
    dated: null,
    coverPath: null,
    slug: "k",
    title: "T",
    subtitle: null,
    category: "C",
    tags: [],
    bodyMd: null,
    readingMinutes: null,
    seoTitle: null,
    seoDescription: null,
    publishedAt: null,
    ...p,
  }) as Post;

describe("the pile", () => {
  const pile = [
    {
      post: post({
        key: "a",
        category: "Creative Technology",
        tags: ["#AI", "#DESIGN"],
      }),
      only: null,
    },
    {
      post: post({ key: "b", category: "AI Agents", tags: ["#AI", "#AGENTS"] }),
      only: null,
    },
    {
      post: post({
        key: "c",
        category: "Creative Technology",
        tags: ["#BUILD"],
      }),
      only: "en" as const,
    },
  ];

  it("lists categories with counts and tags in first-seen order", () => {
    expect(categories(pile)).toEqual([
      ["Creative Technology", 2],
      ["AI Agents", 1],
    ]);
    expect(tagsOf(pile)).toEqual(["#AI", "#DESIGN", "#AGENTS", "#BUILD"]);
  });

  it("finds the neighbours", () => {
    const n = around(pile, (e) => e.post.key === "b");
    expect([n.previous?.post.key, n.next?.post.key]).toEqual(["a", "c"]);
    expect(around(pile, (e) => e.post.key === "a").previous).toBeNull();
    expect(around(pile, () => false)).toEqual({ previous: null, next: null });
  });

  it("filters by category and tag together", () => {
    const f = { cat: "Creative Technology", tag: "#AI" };
    expect(
      pile.map((e) => matches(f, { cat: e.post.category, tags: e.post.tags })),
    ).toEqual([true, false, false]);
    expect(pickTag(f, "#AI")).toEqual({ cat: "Creative Technology", tag: "" });
    expect(pickTag(f, "#BUILD").tag).toBe("#BUILD");
    expect(pickCategory(f, "", false)).toEqual({ cat: "", tag: "#AI" });
    expect(pickCategory(f, "", true)).toEqual({ cat: "", tag: "" });
  });
});

describe("the found line (counted from the data)", () => {
  const line = (
    messages: typeof en,
    locale: "en" | "tr",
    total: number,
    finished: number,
  ) =>
    createTranslator({ locale, messages, namespace: "research" })("found", {
      total,
      finished,
      state: finishedState(total, finished),
    });

  it("English", () => {
    expect(line(en, "en", 4, 1)).toBe("4 on the bench, one of them finished.");
    expect(line(en, "en", 3, 0)).toBe("3 on the bench, none of them finished.");
    expect(line(en, "en", 5, 2)).toBe("5 on the bench, 2 of them finished.");
    expect(line(en, "en", 2, 2)).toBe("2 on the bench, all of them finished.");
    expect(line(en, "en", 1, 1)).toBe("One on the bench, and it is finished.");
    expect(line(en, "en", 1, 0)).toBe("One on the bench, not finished yet.");
  });

  it("Turkish", () => {
    expect(line(tr, "tr", 4, 1)).toBe("Tezgâhta 4 tane var, biri bitmiş.");
    expect(line(tr, "tr", 3, 0)).toBe("Tezgâhta 3 tane var, hiçbiri bitmemiş.");
    expect(line(tr, "tr", 5, 2)).toBe("Tezgâhta 5 tane var, 2 tanesi bitmiş.");
    expect(line(tr, "tr", 2, 2)).toBe("Tezgâhta 2 tane var, hepsi bitmiş.");
    expect(line(tr, "tr", 1, 1)).toBe(
      "Tezgâhta tek bir tane var, o da bitmiş.",
    );
    expect(line(tr, "tr", 1, 0)).toBe(
      "Tezgâhta tek bir tane var, o da bitmemiş.",
    );
  });
});
