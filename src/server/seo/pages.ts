import "server-only";
import { getTranslations } from "next-intl/server";
import type { Accent } from "@/content/common";
import type { Post } from "@/content/post";
import type { Quest } from "@/content/quest";
import type { Locale } from "@/i18n/locales";
import type { PageType } from "@/lib/seo/jsonld";
import { getBlock, getPosts, getProfile, getQuests } from "@/server/data";
import { getFreshness, newest, type Freshness } from "@/server/data/freshness";

/**
 * What the SEO layer knows about each public page, outside the request:
 * the same title and description as the page's `generateMetadata` (so
 * JSON-LD, OG images and the sitemap never disagree with the <head>), plus
 * the art for its OG card and the date it last changed.
 *
 * Every value comes from the data layer; the locale is always explicit.
 */

/** Pages that exist once per language, under the same path everywhere. */
export const SECTION_PATHS = [
  "/",
  "/quests",
  "/research",
  "/about",
  "/cv",
  "/contact",
  "/archives",
  "/inventory",
  "/start",
  "/privacy",
] as const;
export type SectionPath = (typeof SECTION_PATHS)[number];

export const isSectionPath = (p: string): p is SectionPath =>
  (SECTION_PATHS as readonly string[]).includes(p);

export interface PageSeo {
  locale: Locale;
  /**
   * The same page in every language shares this id: the section path, or
   * `quest:<key>` / `post:<key>` (slugs differ per language).
   */
  group: string;
  /** Locale-less path ("/quests/<slug>"). */
  path: string;
  /** The full document title, as in <title>. */
  title: string;
  description: string;
  /** JSON-LD page type. */
  type: PageType;
  /** The page is about Kaze himself. */
  aboutKaze: boolean;
  /** Breadcrumb steps after the Desk (the last is the page itself). */
  crumbs: Array<{ name: string; path: string }>;
  /** The Desk's name (the breadcrumb's first step). */
  home: string;
  lastModified: string | null;
  /** Search engines may index it (and the sitemap lists it). Sample posts
   *  ("Coming soon") stay on the site as a joke, but not in search (E-01). */
  indexed: boolean;
  og: { kicker: string; heading: string; icon: string; accent: Accent };
}

async function shared(locale: Locale) {
  const [t, fix, profile, chrome, lab, freshness] = await Promise.all([
    getTranslations({ locale, namespace: "meta" }),
    getTranslations({ locale, namespace: "a11yfix" }),
    getProfile(locale),
    getBlock(locale, "os.chrome"),
    getBlock(locale, "lab.copy"),
    getFreshness(locale),
  ]);
  if (!profile) throw new Error(`profile is missing for "${locale}"`);
  const siteName = t("siteName");
  return {
    siteName,
    profile,
    chrome,
    lab,
    freshness,
    home: chrome.floors.desk.section,
    /** The layout's title template. */
    full: (title: string) => `${title} · ${siteName}`,
    /** The description pages fall back to (routeMeta). */
    fallback: profile.seoDescription ?? profile.tagline,
    /** A section's own description (raw: they hold "%" and quotes). */
    described: (k: "quests" | "archives" | "inventory" | "contact") =>
      fix.raw(`meta.${k}`) as string,
  };
}

type Shared = Awaited<ReturnType<typeof shared>>;

const since = (
  f: Freshness,
  ...keys: Array<keyof Omit<Freshness, "quest" | "post">>
) => newest(...keys.map((k) => f[k]));

async function section(
  locale: Locale,
  path: SectionPath,
  s: Shared,
): Promise<PageSeo> {
  const { profile, chrome, lab, freshness: f } = s;
  const base = {
    locale,
    group: path,
    path,
    indexed: true,
    home: s.home,
    aboutKaze: false,
    type: "WebPage" as PageType,
  };
  const og = (
    heading: string,
    icon: string,
    accent: Accent = "cyan",
    kicker = s.siteName,
  ) => ({ kicker, heading, icon, accent });
  switch (path) {
    case "/":
      return {
        ...base,
        title: profile.seoTitle ?? profile.name,
        description: s.fallback,
        aboutKaze: true,
        crumbs: [],
        lastModified: since(f, "profile", "blocks"),
        // B-17: the moon die, KazeOS's own art, not a generic monitor
        og: og(profile.motto, "d20", "amber", profile.role),
      };
    case "/quests":
      return {
        ...base,
        title: s.full(chrome.nav.quests),
        description: s.described("quests"),
        type: "CollectionPage",
        crumbs: [{ name: chrome.nav.quests, path }],
        lastModified: since(f, "quests", "blocks"),
        og: og(chrome.floors.dungeon.section, "quests", "amber"),
      };
    case "/research":
      return {
        ...base,
        title: s.full(lab.heading),
        description: lab.lead,
        type: "CollectionPage",
        crumbs: [{ name: lab.heading, path }],
        lastModified: since(f, "posts", "blocks"),
        og: og(lab.heading, "flask", "lilac"),
      };
    case "/about": {
      const v = await getBlock(locale, "view.about");
      return {
        ...base,
        title: s.full(v.title),
        description: v.lead,
        type: "ProfilePage",
        aboutKaze: true,
        crumbs: [{ name: v.title, path }],
        lastModified: since(f, "skills", "blocks"),
        og: og(v.heading, "about"),
      };
    }
    case "/cv": {
      const v = await getBlock(locale, "view.cv");
      return {
        ...base,
        title: s.full(v.title),
        description: `${profile.name}. ${profile.role}. ${profile.tagline}`,
        type: "ProfilePage",
        aboutKaze: true,
        crumbs: [{ name: v.title, path }],
        lastModified: since(
          f,
          "profile",
          "timeline",
          "skills",
          "links",
          "blocks",
        ),
        og: og(profile.name, "cv", "cyan", v.title),
      };
    }
    case "/contact": {
      const v = await getBlock(locale, "view.contact");
      return {
        ...base,
        title: s.full(v.title),
        description: s.described("contact"),
        type: "ContactPage",
        aboutKaze: true,
        crumbs: [{ name: v.title, path }],
        lastModified: since(f, "links", "blocks"),
        og: og(v.heading, "contact", "mint", v.title),
      };
    }
    case "/archives": {
      const v = await getBlock(locale, "view.archives");
      return {
        ...base,
        title: s.full(v.title),
        description: s.described("archives"),
        crumbs: [{ name: v.title, path }],
        lastModified: since(f, "timeline", "blocks"),
        og: og(v.heading, "folder", "sky"),
      };
    }
    case "/start": {
      const tour = await getBlock(locale, "tour");
      return {
        ...base,
        title: s.full(tour.start.title),
        // the stops, then the lead if it still fits a snippet (≤160)
        description: ((stops) =>
          `${stops} ${tour.start.lead}`.length <= 160
            ? `${stops} ${tour.start.lead}`
            : stops)(
          `${tour.start.title}: ${tour.stops.map((x) => x.title).join(", ")}.`,
        ),
        crumbs: [{ name: tour.start.title, path }],
        lastModified: since(f, "blocks"),
        og: og(tour.start.title, "d20", "cyan"),
      };
    }
    case "/privacy": {
      const t = await getTranslations({ locale, namespace: "privacy" });
      return {
        ...base,
        title: s.full(t("title")),
        description: t("description"),
        crumbs: [{ name: t("title"), path }],
        lastModified: null,
        og: og(t("title"), "folder"),
      };
    }
    case "/inventory": {
      const c = await getBlock(locale, "loot.copy");
      return {
        ...base,
        title: s.full(c.title),
        description: s.described("inventory"),
        crumbs: [{ name: c.title, path }],
        lastModified: since(f, "loot", "blocks"),
        og: og(c.title, "loot", "amber"),
      };
    }
  }
}

function quest(locale: Locale, q: Quest, s: Shared): PageSeo {
  const path = `/quests/${q.slug}`;
  return {
    locale,
    group: `quest:${q.key}`,
    path,
    title: s.full(q.seoTitle ?? q.name),
    description: q.seoDescription ?? q.summary,
    type: "WebPage",
    aboutKaze: false,
    indexed: true,
    home: s.home,
    crumbs: [
      { name: s.chrome.nav.quests, path: "/quests" },
      { name: q.name, path },
    ],
    lastModified: s.freshness.quest[q.key] ?? null,
    og: {
      kicker: s.chrome.floors.dungeon.section,
      heading: q.name,
      icon: q.icon,
      accent: q.accent,
    },
  };
}

function post(locale: Locale, p: Post, s: Shared): PageSeo {
  const path = `/research/${p.slug}`;
  return {
    locale,
    group: `post:${p.key}`,
    path,
    title: s.full(p.seoTitle ?? p.title),
    description:
      p.seoDescription ??
      p.subtitle ??
      (p.kind === "sample" ? s.lab.sample.lead : s.fallback),
    type: "WebPage",
    aboutKaze: false,
    indexed: p.kind !== "sample",
    home: s.home,
    crumbs: [
      { name: s.lab.heading, path: "/research" },
      { name: p.title, path },
    ],
    lastModified: newest(s.freshness.post[p.key], p.dated),
    og: {
      kicker: p.kind === "sample" ? s.lab.draftSample : p.category,
      heading: p.title,
      icon: "flask",
      accent: "lilac",
    },
  };
}

export async function sectionSeo(locale: Locale, path: SectionPath) {
  return section(locale, path, await shared(locale));
}

export async function questSeo(locale: Locale, q: Quest) {
  return quest(locale, q, await shared(locale));
}

export async function postSeo(locale: Locale, p: Post) {
  return post(locale, p, await shared(locale));
}

/**
 * Every public page of one language: the sections, then each published
 * quest and post. The OG route and the sitemap are built from this list,
 * so a page exists for them exactly when it is published.
 */
export async function allPagesSeo(locale: Locale): Promise<PageSeo[]> {
  const [s, quests, posts] = await Promise.all([
    shared(locale),
    getQuests(locale),
    getPosts(locale),
  ]);
  const sections = await Promise.all(
    SECTION_PATHS.map((p) => section(locale, p, s)),
  );
  return [
    ...sections,
    ...quests.map((q) => quest(locale, q, s)),
    ...posts.map((p) => post(locale, p, s)),
  ];
}

/**
 * One page by its locale-less path, looked up in the published lists (one
 * cached read per language), never by a per-slug query: a junk URL costs
 * no new cache entry and resolves to null.
 */
export async function pageSeoByPath(
  locale: Locale,
  path: string,
): Promise<PageSeo | null> {
  if (isSectionPath(path)) return sectionSeo(locale, path);
  const m = /^\/(quests|research)\/([a-z0-9-]{1,120})$/.exec(path);
  if (!m) return null;
  const [, kind, slug] = m;
  if (kind === "quests") {
    const q = (await getQuests(locale)).find((x) => x.slug === slug);
    return q ? questSeo(locale, q) : null;
  }
  const p = (await getPosts(locale)).find((x) => x.slug === slug);
  return p ? postSeo(locale, p) : null;
}
