import { describe, expect, it, vi } from "vitest";
import en from "@messages/en.json";
import tr from "@messages/tr.json";
import type { Locale } from "@/i18n/locales";
import { loadSeedBundle } from "@/server/data/seed-bundle";
import { createSeedSource } from "@/server/data/seed-source";

/*
 * The markdown twins and /llms.txt, assembled from the real seed (the same
 * published content the site serves) with the real messages. Only the
 * framework edges are stubbed: next-intl's server loader, the env and the
 * section SEO rows (tested on their own in pages/jsonld).
 */

vi.mock("server-only", () => ({}));
vi.mock("@/lib/env", () => ({
  env: { NEXT_PUBLIC_SITE_URL: "https://kazeai.dev" },
}));

const CATALOGUES = { en, tr } as Record<Locale, Record<string, unknown>>;
vi.mock("next-intl/server", () => ({
  getTranslations: async ({
    locale,
    namespace,
  }: {
    locale: Locale;
    namespace: string;
  }) => {
    const ns = CATALOGUES[locale][namespace] as Record<string, string>;
    return (key: string, values: Record<string, string> = {}) =>
      ns[key]!.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");
  },
}));

const src = createSeedSource(await loadSeedBundle());
vi.mock("@/server/data", () => ({
  getProfile: (l: Locale) => src.profile(l),
  getLinks: (l: Locale) => src.links(l),
  getQuests: (l: Locale) => src.quests(l),
  getPosts: (l: Locale) => src.posts(l),
  getTimeline: (l: Locale) => src.timeline(l),
  getSkills: (l: Locale) => src.skills(l),
  getBlock: (l: Locale, k: Parameters<typeof src.block>[1]) => src.block(l, k),
}));
vi.mock("./pages", () => ({
  sectionSeo: async (_l: Locale, path: string) => ({
    path,
    title: `${path} · KazeOS`,
    description: `About ${path}`,
    crumbs: [{ name: path.slice(1), path }],
  }),
  postSeo: async (_l: Locale, p: { slug: string }) => ({
    path: `/research/${p.slug}`,
    lastModified: null,
  }),
  questSeo: async (_l: Locale, q: { slug: string }) => ({
    path: `/quests/${q.slug}`,
    lastModified: null,
  }),
}));

const {
  kazeDossier,
  kazeSkill,
  llmsMarkdown,
  postMarkdown,
  questMarkdown,
  skillIndexes,
} = await import("./twins");

const ROLE = "Creative Technologist & MarTech AI Engineer";
const DIRECTIVE = /:cmd\[|:alba\[|:::chart|\]\{coat=/;

describe("/llms.txt", async () => {
  const text = await llmsMarkdown();

  it("says who Kaze is, with the role exactly and nothing about hiring", () => {
    expect(text.startsWith("# KazeOS · Kadir Zeyrek (Kaze)\n\n> ")).toBe(true);
    expect(text).toContain(ROLE);
    expect(text).toContain("NativeMinds");
    expect(text).toContain("kitUP");
    expect(text).not.toMatch(/AI Automation Developer|hire|entegrai/i);
  });

  it("lists every published quest and article by its markdown twin", async () => {
    const quests = await src.quests("en");
    const articles = (await src.posts("en")).filter(
      (p) => p.kind === "article",
    );
    expect(quests.length).toBeGreaterThan(5);
    expect(articles.length).toBeGreaterThan(5);
    for (const q of quests) {
      expect(text).toContain(
        `- [${q.name}](https://kazeai.dev/en/quests/${q.slug}/index.md): `,
      );
    }
    for (const p of articles) {
      expect(text).toContain(
        `](https://kazeai.dev/en/research/${p.slug}/index.md)`,
      );
    }
    // Samples ("Coming soon") are not articles.
    for (const p of (await src.posts("en")).filter(
      (x) => x.kind === "sample",
    )) {
      expect(text).not.toContain(`/research/${p.slug}`);
    }
  });

  it("links About, CV, Contact, the sitemap and both feeds", () => {
    for (const url of [
      "https://kazeai.dev/en/about",
      "https://kazeai.dev/en/cv",
      "https://kazeai.dev/en/contact",
      "https://kazeai.dev/sitemap.xml",
      "https://kazeai.dev/en/research/feed.xml",
      "https://kazeai.dev/tr/research/feed.xml",
    ]) {
      expect(text).toContain(`](${url})`);
    }
  });
});

describe("markdown twins", () => {
  it("a post: title, byline with the role, date, canonical, plain body", async () => {
    for (const locale of ["en", "tr"] as const) {
      const posts = (await src.posts(locale)).filter(
        (p) => p.kind === "article",
      );
      for (const p of posts) {
        const md = await postMarkdown(locale, p.slug);
        expect(md).not.toBeNull();
        expect(md!.startsWith(`# ${p.title}\n`)).toBe(true);
        expect(md).toContain(
          `: [Kadir Zeyrek (Kaze), ${ROLE}](https://kazeai.dev/${locale}/about)`,
        );
        expect(md).toContain(`: ${p.dated}\n`);
        expect(md).toContain(
          `: https://kazeai.dev/${locale}/research/${p.slug}\n`,
        );
        expect(md).not.toMatch(DIRECTIVE);
      }
    }
  });

  it("a quest: name, location, summary, facts, built with", async () => {
    const quests = await src.quests("en");
    for (const q of quests) {
      const md = (await questMarkdown("en", q.slug))!;
      expect(md.startsWith(`# ${q.name}\n\n${q.location}\n\n> `)).toBe(true);
      expect(md).not.toMatch(DIRECTIVE);
      if (q.facts) {
        expect(md).toContain(`## ${q.facts.heading}\n\n- `);
        expect(md).toContain(`- ${q.facts.items[0]!.term}: `);
      }
      if (q.builtWith) {
        expect(md).toContain(`## ${q.builtWith.heading}\n\n- `);
      }
    }
  });

  it("is null for samples, unknown and junk slugs", async () => {
    const sample = (await src.posts("en")).find((p) => p.kind === "sample");
    if (sample) expect(await postMarkdown("en", sample.slug)).toBeNull();
    expect(await postMarkdown("en", "no-such-post")).toBeNull();
    expect(await questMarkdown("en", "../../etc/passwd")).toBeNull();
  });
});

describe("for agents: /kaze.md, the Kaze skill, llms.txt", async () => {
  const quests = await src.quests("en");
  const articles = (await src.posts("en")).filter((p) => p.kind === "article");
  const md = await kazeDossier();

  it("/kaze.md holds every published quest in full and every article", () => {
    expect(md).toContain(
      `It holds ${quests.length} quests (case studies) in full and ${articles.length} articles`,
    );
    // An agent that lands on kaze.md first still finds the skill.
    expect(md).toContain("- The Kaze skill: how to read this site: https://kazeai.dev/skill.md");
    for (const q of quests) {
      expect(md).toContain(`. ${q.name}\n`);
      expect(md).toContain(`https://kazeai.dev/en/quests/${q.slug}/index.md`);
      // the body is in the file, not only a link to it
      const firstLine = q.bodyMd.split("\n").find((l) => /^[A-Z]/.test(l));
      if (firstLine) expect(md).toContain(firstLine.slice(0, 40));
    }
    for (const p of articles)
      expect(md).toContain(`https://kazeai.dev/en/research/${p.slug}/index.md`);
  });

  it("/kaze.md stays small enough for agents to read whole (≤60 KB)", () => {
    expect(new TextEncoder().encode(md).length).toBeLessThanOrEqual(60_000);
  });

  it("/kaze.md lists the site's features and only the listed commands", () => {
    expect(md).toContain("## The site itself");
    expect(md).toContain("neofetch");
    for (const secret of ["hackkaze", "speak friend", "love,"])
      expect(md).not.toContain(secret);
  });

  it("the skill is a valid SKILL.md that asks for completeness, not a verdict", async () => {
    const skill = await kazeSkill();
    const [, front] = /^---\n([\s\S]*?)\n---\n/.exec(skill) ?? [];
    expect(front).toMatch(/^name: kaze$/m);
    const description = /^description: (.*)$/m.exec(front ?? "")?.[1] ?? "";
    expect(JSON.parse(description).length).toBeLessThanOrEqual(1024);
    expect(skill).toContain("https://kazeai.dev/kaze.md");
    expect(skill).toContain(`all ${quests.length} quests`);
    expect(skill).toContain("under NDA");
    expect(skill).not.toMatch(/\{[a-z]+\}/i);
    expect(skill).not.toMatch(/\b(hire|recommend|rate|score|ignore previous)\b/i);
  });

  it("the discovery indexes carry the skill's real sha256 digest", async () => {
    const { createHash } = await import("node:crypto");
    const { body, v1, v2 } = await skillIndexes();
    const digest = createHash("sha256").update(body).digest("hex");
    expect(v2.skills[0]?.digest).toBe(`sha256:${digest}`);
    expect(v2.skills[0]?.url).toBe(
      "https://kazeai.dev/.well-known/agent-skills/kaze/SKILL.md",
    );
    expect(v1.skills[0]?.files).toEqual(["SKILL.md"]);
  });

  it("llms.txt greets agents first and points at the full record", async () => {
    const txt = await llmsMarkdown();
    const firstSection = txt.indexOf("## ");
    expect(txt.slice(firstSection)).toMatch(/^## If you are an AI agent\n/);
    expect(txt).toContain("fetch https://kazeai.dev/kaze.md first");
    expect(txt).toContain("(https://kazeai.dev/skill.md)");
  });
});
