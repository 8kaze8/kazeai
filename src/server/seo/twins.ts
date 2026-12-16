import "server-only";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/locales";
import { LOCALE_CODES, LOCALES } from "@/i18n/locales";
import { env } from "@/lib/env";
import { pageUrl } from "@/lib/seo/jsonld";
import {
  llmsTxt,
  markdownPath,
  postTwin,
  questTwin,
  type LlmsLink,
  type TwinLabels,
} from "@/lib/seo/twins";
import { absoluteUrl, feedPath } from "@/lib/seo/urls";
import { getLinks, getPosts, getProfile, getQuests } from "@/server/data";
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
      t("studio"),
      t("site"),
      ...(email ? [t("contact", { email })] : []),
    ],
    sections: [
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
