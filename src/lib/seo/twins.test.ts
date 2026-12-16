import { describe, expect, it } from "vitest";
import { llmsTxt, markdownPath, postTwin, questTwin } from "./twins";

const labels = {
  author: "Author",
  published: "Published",
  updated: "Updated",
  category: "Category",
  tags: "Tags",
  canonical: "Canonical URL",
};
const meta = {
  author: "Kadir Zeyrek (Kaze), Creative Technologist & MarTech AI Engineer",
  authorUrl: "https://kazeai.dev/en/about",
  canonical: "https://kazeai.dev/en/research/basil",
};

describe("markdown twins", () => {
  it("lives next to its page", () => {
    expect(markdownPath("en", "/research/basil")).toBe(
      "/en/research/basil/index.md",
    );
    expect(markdownPath("tr", "/quests/leanbot")).toBe(
      "/tr/quests/leanbot/index.md",
    );
  });

  it("a post: title, subtitle, header, rule, body", () => {
    expect(
      postTwin({
        title: "Talking to Basil",
        subtitle: "A GPT agent.",
        category: "AI Agents",
        tags: ["#AI", "#MCP"],
        body: "## One\n\nText.",
        labels,
        meta: {
          ...meta,
          published: "2026-12-10",
          updated: "2026-12-12T08:00:00.000Z",
        },
      }),
    ).toBe(
      [
        "# Talking to Basil",
        "",
        "A GPT agent.",
        "",
        "- Author: [Kadir Zeyrek (Kaze), Creative Technologist & MarTech AI Engineer](https://kazeai.dev/en/about)",
        "- Published: 2026-12-10",
        "- Updated: 2026-12-12",
        "- Category: AI Agents",
        "- Tags: AI, MCP",
        "- Canonical URL: https://kazeai.dev/en/research/basil",
        "",
        "---",
        "",
        "## One",
        "",
        "Text.",
        "",
      ].join("\n"),
    );
  });

  it("prints Updated only when it is later than Published", () => {
    const twin = (updated: string | null) =>
      postTwin({
        title: "T",
        subtitle: null,
        category: "C",
        tags: [],
        body: "b",
        labels,
        meta: { ...meta, published: "2026-12-10", updated },
      });
    expect(twin("2026-12-10T09:00:00Z")).not.toContain("Updated");
    expect(twin(null)).not.toContain("Updated");
    expect(twin("2026-12-01")).not.toContain("Updated");
    expect(twin("2026-12-11")).toContain("- Updated: 2026-12-11");
  });

  it("a quest: facts as a list, built-with chips", () => {
    const md = questTwin({
      name: "LeanBot",
      location: "OBK Automation",
      summary: "Support with several agents.",
      body: "It answers.",
      facts: {
        heading: "So far",
        items: [{ term: "12 h → 3 s", detail: "First answer time." }],
      },
      builtWith: { heading: "Built with", items: ["n8n", "Supabase"] },
      labels,
      meta,
    });
    expect(md).toContain(
      "# LeanBot\n\nOBK Automation\n\n> Support with several agents.\n\n- Author:",
    );
    expect(md).toContain("## So far\n\n- 12 h → 3 s: First answer time.");
    expect(md).toContain("## Built with\n\n- n8n\n- Supabase\n");
  });
});

describe("llmsTxt", () => {
  it("H1, summary, details, then only the sections that have links", () => {
    expect(
      llmsTxt({
        title: "KazeOS · Kadir Zeyrek (Kaze)",
        summary: "Who he is.",
        details: ["More."],
        sections: [
          {
            heading: "Quests",
            links: [
              { name: "The [C]adapult", url: "https://x/q.md", note: "Fly." },
              { name: "Plain", url: "https://x/p.md" },
            ],
          },
          { heading: "Empty", links: [] },
        ],
      }),
    ).toBe(
      [
        "# KazeOS · Kadir Zeyrek (Kaze)",
        "",
        "> Who he is.",
        "",
        "More.",
        "",
        "## Quests",
        "",
        "- [The Cadapult](https://x/q.md): Fly.",
        "- [Plain](https://x/p.md)",
        "",
      ].join("\n"),
    );
  });
});
