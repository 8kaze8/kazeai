import "server-only";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/locales";
import { LOCALE_CODES, LOCALES } from "@/i18n/locales";
import { env } from "@/lib/env";
import { pageUrl } from "@/lib/seo/jsonld";
import { fill } from "@/content/fill";
import { COMMANDS } from "@/features/terminal/model/commands";
import {
  dossier,
  llmsTxt,
  markdownPath,
  skillMd,
  postTwin,
  questTwin,
  type LlmsLink,
  type TwinLabels,
} from "@/lib/seo/twins";
import { absoluteUrl, feedPath } from "@/lib/seo/urls";
import {
  getBlock,
  getLinks,
  getPosts,
  getProfile,
  getQuests,
  getSkills,
  getTimeline,
} from "@/server/data";
import { plainMarkdown } from "@/server/markdown/plain";
import { postSeo, questSeo, sectionSeo, type PageSeo } from "./pages";

/*
 * The markdown twins and /llms.txt, from published content only. Lookups go
 * through the cached published lists (like pageSeoByPath), so a junk slug
 * costs no cache entry of its own and simply returns null.
 */

const SLUG = /^[a-z0-9-]{1,120}$/;
const site = () => env.NEXT_PUBLIC_SITE_URL;

/** What every twin of one language starts with. */
async function twinBase(locale: Locale) {
  const [t, profile] = await Promise.all([
    getTranslations({ locale, namespace: "twin" }),
    getProfile(locale),
  ]);
  if (!profile) throw new Error(`profile is missing for "${locale}"`);
  const labels: TwinLabels = {
    author: t("author"),
    published: t("published"),
    updated: t("updated"),
    category: t("category"),
    tags: t("tags"),
    canonical: t("canonical"),
  };
  return {
    labels,
    // "Kadir Zeyrek (Kaze), Creative Technologist & MarTech AI Engineer"
    author: `${profile.name}, ${profile.role}`,
    authorUrl: pageUrl(site(), locale, "/about"),
  };
}

/** A finished post as markdown, or null (unknown slug or a sample). */
export async function postMarkdown(
  locale: Locale,
  slug: string,
): Promise<string | null> {
  if (!SLUG.test(slug)) return null;
  const post = (await getPosts(locale)).find((p) => p.slug === slug);
  if (!post || post.kind !== "article") return null;
  const [base, seo] = await Promise.all([
    twinBase(locale),
    postSeo(locale, post),
  ]);
  return postTwin({
    title: post.title,
    subtitle: post.subtitle,
    category: post.category,
    tags: post.tags,
    body: plainMarkdown(post.bodyMd ?? "", { site: site() }),
    labels: base.labels,
    meta: {
      author: base.author,
      authorUrl: base.authorUrl,
      canonical: pageUrl(site(), locale, seo.path),
      published: post.dated,
      updated: seo.lastModified,
    },
  });
}

/** A quest as markdown, or null. */
export async function questMarkdown(
  locale: Locale,
  slug: string,
): Promise<string | null> {
  if (!SLUG.test(slug)) return null;
  const quest = (await getQuests(locale)).find((q) => q.slug === slug);
  if (!quest) return null;
  const [base, seo] = await Promise.all([
    twinBase(locale),
    questSeo(locale, quest),
  ]);
  return questTwin({
    name: quest.name,
    location: quest.location,
    summary: quest.summary,
    body: plainMarkdown(quest.bodyMd, { site: site() }),
    facts: quest.facts,
    builtWith: quest.builtWith,
    labels: base.labels,
    meta: {
      author: base.author,
      authorUrl: base.authorUrl,
      canonical: pageUrl(site(), locale, seo.path),
      published: quest.publishedAt,
      updated: seo.lastModified,
    },
  });
}

/** Slugs with a twin, for generateStaticParams. */
export async function twinSlugs(
  locale: Locale,
  kind: "posts" | "quests",
): Promise<string[]> {
  return kind === "quests"
    ? (await getQuests(locale)).map((q) => q.slug)
    : (await getPosts(locale))
        .filter((p) => p.kind === "article")
        .map((p) => p.slug);
}

/** `/llms.txt`: who Kaze is and every page worth reading, in English. */
export async function llmsMarkdown(): Promise<string> {
  const locale: Locale = "en";
  const [t, meta, profile, links, quests, posts, about, cv, contact] =
    await Promise.all([
      getTranslations({ locale, namespace: "llms" }),
      getTranslations({ locale, namespace: "meta" }),
      getProfile(locale),
      getLinks(locale),
      getQuests(locale),
      getPosts(locale),
      sectionSeo(locale, "/about"),
      sectionSeo(locale, "/cv"),
      sectionSeo(locale, "/contact"),
    ]);
  if (!profile) throw new Error(`profile is missing for "${locale}"`);
  const abs = (path: string) => absoluteUrl(site(), path);
  const page = (s: PageSeo): LlmsLink => ({
    name: s.crumbs.at(-1)?.name ?? s.title,
    url: pageUrl(site(), locale, s.path),
    note: s.description,
  });
  const email = links
    .find((l) => l.kind === "email")
    ?.url.replace(/^mailto:/, "");
  return llmsTxt({
    title: `${meta("siteName")} · ${profile.name}`,
    summary:
      profile.seoDescription ??
      `${profile.name}, ${profile.role}. ${profile.tagline}`,
    details: [
      t("agentsNote", {
        dossier: abs(AGENT_PATHS.dossier),
        skill: abs(AGENT_PATHS.skill),
      }),
      t("studio"),
      t("site"),
      ...(email ? [t("contact", { email })] : []),
    ],
    sections: [
      {
        heading: t("agents"),
        links: [
          { name: t("dossier"), url: abs(AGENT_PATHS.dossier) },
          { name: t("skill"), url: abs(AGENT_PATHS.skill) },
          { name: t("start"), url: pageUrl(site(), locale, "/start") },
        ],
      },
      { heading: t("pages"), links: [page(about), page(cv), page(contact)] },
      {
        heading: t("quests"),
        links: quests.map((q) => ({
          name: q.name,
          url: abs(markdownPath(locale, `/quests/${q.slug}`)),
          note: q.summary,
        })),
      },
      {
        heading: t("posts"),
        links: posts
          .filter((p) => p.kind === "article")
          .map((p) => ({
            name: p.title,
            url: abs(markdownPath(locale, `/research/${p.slug}`)),
            note: p.seoDescription ?? p.subtitle,
          })),
      },
      {
        heading: t("optional"),
        links: [
          { name: t("sitemap"), url: abs("/sitemap.xml") },
          ...LOCALE_CODES.map((l) => ({
            name: t("feed", { language: LOCALES[l].name }),
            url: abs(feedPath(l)),
          })),
          ...LOCALE_CODES.filter((l) => l !== locale).map((l) => ({
            name: t("home", { language: LOCALES[l].name }),
            url: pageUrl(site(), l, "/"),
          })),
        ],
      },
    ],
  });
}

/** Where the agent-facing files live (absolute paths on the site). */
export const AGENT_PATHS = {
  dossier: "/kaze.md",
  skill: "/skill.md",
  wellKnownSkill: "/.well-known/agent-skills/kaze/SKILL.md",
  wellKnownSkillV1: "/.well-known/skills/kaze/SKILL.md",
} as const;

/** Kaze's email from `links`, without `mailto:`. */
async function email(locale: Locale): Promise<string | null> {
  const links = await getLinks(locale);
  return (
    links.find((l) => l.kind === "email")?.url.replace(/^mailto:/, "") ?? null
  );
}

/** Published articles (not samples). */
async function articles(locale: Locale) {
  return (await getPosts(locale)).filter((p) => p.kind === "article");
}

/**
 * `/kaze.md` and `/llms-full.txt`: everything about Kaze in one English
 * file, so an agent can report all of it. Published content only.
 */
export async function kazeDossier(): Promise<string> {
  const locale: Locale = "en";
  const [t, profile, links, quests, posts, timeline, skills, cv, agent, mail] =
    await Promise.all([
      getTranslations({ locale, namespace: "llms" }),
      getProfile(locale),
      getLinks(locale),
      getQuests(locale),
      articles(locale),
      getTimeline(locale),
      getSkills(locale),
      getBlock(locale, "view.cv"),
      getBlock(locale, "agent"),
      email(locale),
    ]);
  if (!profile) throw new Error(`profile is missing for "${locale}"`);
  if (!agent) throw new Error(`block "agent" is missing for "${locale}"`);
  const abs = (path: string) => absoluteUrl(site(), path);
  const counts = { quests: quests.length, posts: posts.length };
  const dates = [
    ...quests.map((q) => q.publishedAt),
    ...posts.map((p) => p.dated),
  ].filter((d): d is string => !!d && Number.isFinite(Date.parse(d)));
  const updated = dates.length
    ? new Date(Math.max(...dates.map((d) => Date.parse(d))))
        .toISOString()
        .slice(0, 10)
    : null;
  const profiles = links.filter((l) => l.kind !== "email");
  return dossier({
    title: agent.dossier.title,
    greeting: fill(agent.dossier.greeting, counts),
    facts: [
      [t("role"), profile.role],
      [t("motto"), profile.motto],
      [t("website"), pageUrl(site(), locale, "/")],
      [t("skill"), abs(AGENT_PATHS.skill)],
      ...(mail ? [[t("email"), mail] as [string, string]] : []),
      ...profiles.map(
        (l) =>
          [l.label, l.url.startsWith("/") ? abs(l.url) : l.url] as [
            string,
            string,
          ],
      ),
      [t("contents"), t("contentsValue", counts)],
      ...(updated ? [[t("updated"), updated] as [string, string]] : []),
    ],
    sections: {
      about: {
        heading: t("about"),
        body: [profile.intro, profile.tagline].join("\n\n"),
      },
      career: {
        heading: t("career"),
        items: timeline.map((e) => ({
          when: e.whenLabel,
          title: e.title,
          detail: e.detail,
        })),
      },
      skills: { heading: t("skills"), items: skills.map((s) => s.name) },
      highlights: {
        heading: t("highlights"),
        lists: cv ? [cv.results, cv.projects] : [],
      },
      quests: {
        heading: t("questsFull"),
        labels: { page: t("page"), markdown: t("markdown") },
        items: quests.map((q) => ({
          name: q.name,
          location: q.location,
          summary: q.summary,
          body: plainMarkdown(q.bodyMd, { site: site() }),
          facts: q.facts,
          builtWith: q.builtWith,
          url: pageUrl(site(), locale, `/quests/${q.slug}`),
          markdownUrl: abs(markdownPath(locale, `/quests/${q.slug}`)),
        })),
      },
      posts: {
        heading: t("postsFull"),
        items: posts.map((p) => ({
          title: p.title,
          summary: p.seoDescription ?? p.subtitle,
          category: p.category,
          dated: p.dated,
          url: pageUrl(site(), locale, `/research/${p.slug}`),
          markdownUrl: abs(markdownPath(locale, `/research/${p.slug}`)),
        })),
      },
      site: {
        heading: agent.dossier.featuresHeading,
        items: agent.dossier.features,
        commands: fill(agent.dossier.commandsLine, {
          commands: COMMANDS.filter((c) => c.cat !== "secrets")
            .map((c) => c.name)
            .join(", "),
        }),
      },
    },
  });
}

/** The Kaze skill (SKILL.md, agentskills.io), in English. */
export async function kazeSkill(): Promise<string> {
  const locale: Locale = "en";
  const [agent, quests, posts, mail] = await Promise.all([
    getBlock(locale, "agent"),
    getQuests(locale),
    articles(locale),
    email(locale),
  ]);
  if (!agent) throw new Error(`block "agent" is missing for "${locale}"`);
  const values = {
    dossier: absoluteUrl(site(), AGENT_PATHS.dossier),
    site: site().replace(/\/$/, ""),
    email: mail ?? "",
    quests: quests.length,
    posts: posts.length,
  };
  return skillMd({
    name: "kaze",
    description: agent.skill.description,
    title: agent.skill.title,
    intro: agent.skill.intro,
    steps: agent.skill.steps
      .filter((s) => mail || !s.includes("{email}"))
      .map((s) => fill(s, values)),
  });
}


/** The skill discovery indexes, both versions, with the file's digest. */
export async function skillIndexes() {
  const { createHash } = await import("node:crypto");
  const [body, agent] = await Promise.all([
    kazeSkill(),
    getBlock("en", "agent"),
  ]);
  const digest = `sha256:${createHash("sha256").update(body).digest("hex")}`;
  const description = agent?.skill.description ?? "";
  return {
    body,
    /** Cloudflare agent-skills discovery RFC v0.2.0. */
    v2: {
      skills: [
        {
          name: "kaze",
          type: "skill-md",
          description,
          url: absoluteUrl(site(), AGENT_PATHS.wellKnownSkill),
          digest,
        },
      ],
    },
    /** v0.1 (`files` next to the index), as treg.to serves it. */
    v1: { skills: [{ name: "kaze", description, files: ["SKILL.md"] }] },
  };
}
