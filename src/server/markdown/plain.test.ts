import { describe, expect, it } from "vitest";
import { loadSeedBundle } from "@/server/data/seed-bundle";
import { inlineCode, plainMarkdown } from "./plain";

const SITE = "https://kazeai.dev";
const plain = (s: string) => plainMarkdown(s, { site: SITE });

/** Any directive syntax the site would have turned into a widget. */
const DIRECTIVE = /:cmd\[|:alba\[|:::chart|\]\{coat=/;

describe("plainMarkdown", () => {
  it("turns a command button into inline code", () => {
    expect(plain("Type :cmd[open forge] to see it.")).toBe(
      "Type `open forge` to see it.",
    );
    expect(inlineCode("echo `hi`")).toBe("`` echo `hi` ``");
  });

  it("keeps an Alba phrase as its words, markup and all", () => {
    expect(plain('A :alba[*black* cat]{coat=tabby say="No."} walked in.')).toBe(
      "A *black* cat walked in.",
    );
  });

  it("unwraps a chart into its caption line and the table", () => {
    const md = [
      "Before.",
      "",
      ':::chart{caption="Runs per month"}',
      "| Month | Runs |",
      "| --- | --- |",
      "| Jan | 12 |",
      ":::",
      "",
      "After.",
    ].join("\n");
    expect(plain(md)).toBe(
      [
        "Before.",
        "",
        "Runs per month",
        "",
        "| Month | Runs |",
        "| --- | --- |",
        "| Jan | 12 |",
        "",
        "After.",
      ].join("\n"),
    );
  });

  it("unwraps a pick into its list, answers included", () => {
    expect(plain("Before.\n\n:::pick\n- One\n\n  Answer.\n:::\n\nAfter.")).toBe(
      "Before.\n\n- One\n\n  Answer.\n\nAfter.",
    );
  });

  it("keeps a drawing's text and drops the drawings", () => {
    expect(
      plain(
        "A.\n\n:::without-ai{work=film}\nB [x](/tr/quests).\n\nC.\n:::\n\n::without-ai\n\nD.",
      ),
    ).toBe("A.\n\nB [x](https://kazeai.dev/tr/quests).\n\nC.\n\nD.");
  });

  it("converts a command inside a chart's table too", () => {
    const md = [
      ':::chart{caption="c"}',
      "| Cmd | n |",
      "| --- | --- |",
      "| :cmd[help] | 1 |",
      ":::",
    ].join("\n");
    expect(plain(md)).toBe(
      ["c", "", "| Cmd | n |", "| --- | --- |", "| `help` | 1 |"].join("\n"),
    );
  });

  it("makes site links absolute and leaves the rest alone", () => {
    expect(
      plain(
        "See [the forge](/en/quests/creative-factory), [ext](https://x.dev/a) and [top](#s-a).",
      ),
    ).toBe(
      "See [the forge](https://kazeai.dev/en/quests/creative-factory), [ext](https://x.dev/a) and [top](#s-a).",
    );
    expect(plain("[ref]: /en/cv\n\nUse [the CV][ref].")).toBe(
      "[ref]: https://kazeai.dev/en/cv\n\nUse [the CV][ref].",
    );
  });

  it("leaves what the site does not render as written", () => {
    // Unknown directive, wrong kind, too-long caption: plain text on the page.
    expect(plain("Meet at 9:30 or :foo[bar].")).toBe(
      "Meet at 9:30 or :foo[bar].",
    );
    expect(plain("::cmd[help]")).toBe("::cmd[help]");
    const long = `:::chart{caption="${"x".repeat(81)}"}\n| a | b |\n| - | - |\n| 1 | 2 |\n:::`;
    expect(plain(long)).toBe(long);
  });

  it("does not touch code", () => {
    const md = "```md\n:cmd[help] and [x](/en)\n```\n\nRun `:cmd[x]`.";
    expect(plain(md)).toBe(md);
  });

  it("leaves no directive syntax in any published post or quest", async () => {
    const bundle = await loadSeedBundle();
    const bodies = [
      ...bundle.posts.flatMap((p) =>
        Object.values(p.translations).map((t) => t?.bodyMd ?? ""),
      ),
      ...bundle.quests.flatMap((q) =>
        Object.values(q.translations).map((t) => t?.bodyMd ?? ""),
      ),
    ].filter(Boolean);
    expect(bodies.length).toBeGreaterThan(20);
    for (const body of bodies) {
      const out = plain(body);
      expect(out).not.toMatch(DIRECTIVE);
      expect(out).not.toMatch(/\]\(\/(en|tr)\//);
    }
  });
});
