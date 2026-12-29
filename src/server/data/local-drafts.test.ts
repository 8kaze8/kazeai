import { describe, expect, it } from "vitest";
import { loadLocalDrafts, mergeDrafts, parseDraft } from "./local-drafts";

const source = `---
key: a-draft
slug: bir-taslak
title: "Bir taslak: deneme"
subtitle: "Alt başlık"
date: 2026-12-29
category: Kreatif Teknoloji
tags: ["#AI", "#VIDEO"]
read_time: 4 min
seo_title: "Bir taslak"
seo_description: "Kısa açıklama"
---

Metin.
`;

describe("local drafts", () => {
  it("files a one-language draft under its own language, unpublished", () => {
    const p = parseDraft("a-draft.tr.md", source);
    expect(p.status).toBe("draft");
    expect(Object.keys(p.translations)).toEqual(["tr"]);
    expect(p.translations.tr).toMatchObject({
      slug: "bir-taslak",
      title: "Bir taslak: deneme",
      bodyMd: "Metin.",
      publishedAt: null,
    });
  });

  it("joins the two languages of a draft into one post", () => {
    const posts = mergeDrafts([
      parseDraft("a-draft.en.md", source.replace("bir-taslak", "a-draft")),
      parseDraft("a-draft.tr.md", source),
      parseDraft("b-draft.tr.md", source),
    ]);
    expect(posts.map((p) => p.key)).toEqual(["a-draft", "b-draft"]);
    expect(posts[0]?.translations.en?.slug).toBe("a-draft");
    expect(posts[0]?.translations.tr?.slug).toBe("bir-taslak");
  });

  it("refuses a file without front matter", () => {
    expect(() => parseDraft("a-draft.tr.md", "Metin.")).toThrow(/not a draft/);
  });

  it("every file in content/drafts is valid", async () => {
    for (const p of await loadLocalDrafts()) expect(p.status).toBe("draft");
  });
});
