/**
 * JSON-LD builders (schema.org), one `@graph` per page with stable `@id`s:
 *
 *   <site>/#kaze                 Person (the same node on every page)
 *   <site>/#site                 WebSite
 *   <page url>#page              WebPage / ProfilePage / CollectionPage…
 *   <page url>#breadcrumb        BreadcrumbList
 *   <page url>#quest             CreativeWork (a quest)
 *   <page url>#post              BlogPosting (a finished article)
 *
 * Pure functions of content-layer data: no copy is written here. Facts
 * about Kaze come from the profile and links rows, plus his employer and
 * fields (`./identity.ts`) passed in by the caller. No FAQPage or HowTo
 * (Google no longer shows either, and the site has neither).
 */
import type { Link } from "@/content/link";
import type { Post } from "@/content/post";
import type { Profile } from "@/content/profile";
import type { Quest } from "@/content/quest";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/i18n/locales";
import { absoluteUrl, localizedPath, ogImagePath } from "./urls";

export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
export type JsonLdNode = { "@type": string; [key: string]: JsonValue };
export type JsonLdGraph = { "@context": string; "@graph": JsonLdNode[] };

const ref = (id: string): JsonValue => ({ "@id": id });

/** The site-wide node ids. */
export function siteIds(site: string) {
  const root = absoluteUrl(site, "/");
  return { root, person: `${root}#kaze`, website: `${root}#site` };
}

/** Absolute URL of a page in one language. */
export function pageUrl(site: string, locale: Locale, path: string): string {
  return absoluteUrl(site, localizedPath(locale, path));
}

/**
 * "Kadir Zeyrek (Kaze)" + short name "Kaze" → "Kadir Zeyrek": the legal
 * name is the display name without the nickname in brackets.
 */
export function personName(profile: Pick<Profile, "name" | "shortName">) {
  const suffix = ` (${profile.shortName})`;
  return profile.name.endsWith(suffix)
    ? profile.name.slice(0, -suffix.length)
    : profile.name;
}

/** What the profile row does not hold (see ./identity.ts). */
export interface PersonExtras {
  /** `worksFor`: the organisation's name. */
  worksFor?: string;
  knowsAbout?: readonly string[];
  /** Absolute URL of an existing image of the site/person. */
  image?: string;
}

/** Kaze, from the profile row and the public links. */
export function personNode(
  site: string,
  profile: Pick<Profile, "name" | "shortName" | "role" | "tagline">,
  links: ReadonlyArray<Pick<Link, "kind" | "url">>,
  extras: PersonExtras = {},
): JsonLdNode {
  const ids = siteIds(site);
  const name = personName(profile);
  const node: JsonLdNode = {
    "@type": "Person",
    "@id": ids.person,
    name,
    url: ids.root,
    jobTitle: profile.role,
    description: profile.tagline,
  };
  if (name !== profile.shortName) node.alternateName = profile.shortName;
  const email = links.find((l) => l.kind === "email");
  if (email) node.email = email.url.replace(/^mailto:/, "");
  const sameAs = links
    .filter((l) => l.kind === "profile" && l.url.startsWith("https://"))
    .map((l) => l.url);
  if (sameAs.length) node.sameAs = sameAs;
  if (extras.worksFor) {
    node.worksFor = { "@type": "Organization", name: extras.worksFor };
  }
  if (extras.knowsAbout?.length) node.knowsAbout = [...extras.knowsAbout];
  if (extras.image) node.image = extras.image;
  return node;
}

/** The site itself, in every language it is published in. */
export function websiteNode(
  site: string,
  siteName: string,
  locales: readonly Locale[],
): JsonLdNode {
  const ids = siteIds(site);
  return {
    "@type": "WebSite",
    "@id": ids.website,
    url: ids.root,
    name: siteName,
    inLanguage: locales.map((l) => LOCALES[l].bcp47),
    author: ref(ids.person),
    publisher: ref(ids.person),
  };
}

export type PageType =
  "WebPage" | "ProfilePage" | "ContactPage" | "CollectionPage";

export interface PageInput {
  site: string;
  locale: Locale;
  /** Locale-less path ("/about"). */
  path: string;
  type: PageType;
  /** The page's full title (as in <title>). */
  name: string;
  description: string;
  datePublished?: string | null;
  dateModified?: string | null;
  /** The page is about Kaze (home, about, CV, contact). */
  aboutKaze?: boolean;
  /** `@id` of the page's main entity (a quest, a post, Kaze). */
  mainEntity?: string;
}

export function webPageNode(p: PageInput): JsonLdNode {
  const url = pageUrl(p.site, p.locale, p.path);
  const ids = siteIds(p.site);
  const node: JsonLdNode = {
    "@type": p.type,
    "@id": `${url}#page`,
    url,
    name: p.name,
    description: p.description,
    inLanguage: LOCALES[p.locale].bcp47,
    isPartOf: ref(ids.website),
    breadcrumb: ref(`${url}#breadcrumb`),
    primaryImageOfPage: {
      "@type": "ImageObject",
      url: absoluteUrl(p.site, ogImagePath(p.locale, p.path)),
    },
  };
  if (p.aboutKaze) node.about = ref(ids.person);
  if (p.mainEntity) node.mainEntity = ref(p.mainEntity);
  if (p.datePublished) node.datePublished = p.datePublished;
  if (p.dateModified) node.dateModified = p.dateModified;
  return node;
}

/**
 * The trail from the Desk to the page. `crumbs` are the steps after the
 * Desk, the last one being the page itself.
 */
export function breadcrumbNode(
  site: string,
  locale: Locale,
  path: string,
  home: string,
  crumbs: ReadonlyArray<{ name: string; path: string }>,
): JsonLdNode {
  const url = pageUrl(site, locale, path);
  const steps = [{ name: home, path: "/" }, ...crumbs];
  return {
    "@type": "BreadcrumbList",
    "@id": `${url}#breadcrumb`,
    itemListElement: steps.map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: s.name,
      item: pageUrl(site, locale, s.path),
    })),
  };
}

/** One published language of a quest or post. */
export type Translation = { locale: Locale; path: string };

/**
 * Links between the language versions of one work: the default language's
 * version lists its translations (`workTranslation`), the others point
 * back at it (`translationOfWork`). Without a default-language version
 * there is no original to point at, so nothing is claimed.
 */
function translationLinks(
  site: string,
  locale: Locale,
  fragment: string,
  translations: readonly Translation[],
): Record<string, JsonValue> {
  const id = (t: Translation) =>
    `${pageUrl(site, t.locale, t.path)}${fragment}`;
  if (locale === DEFAULT_LOCALE) {
    const others = translations.filter((t) => t.locale !== locale);
    return others.length
      ? { workTranslation: others.map((t) => ref(id(t))) }
      : {};
  }
  const original = translations.find((t) => t.locale === DEFAULT_LOCALE);
  return original ? { translationOfWork: ref(id(original)) } : {};
}

export interface QuestInput {
  site: string;
  quest: Pick<Quest, "locale" | "slug" | "name" | "summary" | "builtWith">;
  translations: readonly Translation[];
  datePublished?: string | null;
  dateModified?: string | null;
}

/** A quest: a piece of Kaze's work. */
export function questNode(q: QuestInput): JsonLdNode {
  const path = `/quests/${q.quest.slug}`;
  const url = pageUrl(q.site, q.quest.locale, path);
  const ids = siteIds(q.site);
  const node: JsonLdNode = {
    "@type": "CreativeWork",
    "@id": `${url}#quest`,
    url,
    name: q.quest.name,
    description: q.quest.summary,
    inLanguage: LOCALES[q.quest.locale].bcp47,
    creator: ref(ids.person),
    mainEntityOfPage: ref(`${url}#page`),
    image: absoluteUrl(q.site, ogImagePath(q.quest.locale, path)),
    ...translationLinks(q.site, q.quest.locale, "#quest", q.translations),
  };
  if (q.quest.builtWith) node.keywords = q.quest.builtWith.items.join(", ");
  if (q.datePublished) node.datePublished = q.datePublished;
  if (q.dateModified) node.dateModified = q.dateModified;
  return node;
}

export interface PostInput {
  site: string;
  post: Pick<
    Post,
    "locale" | "slug" | "title" | "subtitle" | "category" | "tags" | "dated"
  >;
  description: string;
  translations: readonly Translation[];
  dateModified?: string | null;
  /** The byline: Kaze's name and his About page in the post's language. */
  author?: { name: string; url: string };
}

/** A finished article. Samples (drafts on the pile) are not articles. */
export function postNode(p: PostInput): JsonLdNode {
  const path = `/research/${p.post.slug}`;
  const url = pageUrl(p.site, p.post.locale, path);
  const ids = siteIds(p.site);
  const node: JsonLdNode = {
    "@type": "BlogPosting",
    "@id": `${url}#post`,
    url,
    headline: p.post.title,
    description: p.description,
    inLanguage: LOCALES[p.post.locale].bcp47,
    author: p.author
      ? {
          "@type": "Person",
          "@id": ids.person,
          name: p.author.name,
          url: p.author.url,
        }
      : ref(ids.person),
    publisher: ref(ids.person),
    isPartOf: ref(ids.website),
    mainEntityOfPage: ref(`${url}#page`),
    image: absoluteUrl(p.site, ogImagePath(p.post.locale, path)),
    articleSection: p.post.category,
    ...translationLinks(p.site, p.post.locale, "#post", p.translations),
  };
  if (p.post.tags.length) {
    node.keywords = p.post.tags.map((t) => t.replace(/^#/, "")).join(", ");
  }
  if (p.post.dated) node.datePublished = p.post.dated;
  // Never modified before it was published.
  const modified =
    p.dateModified && p.post.dated
      ? Date.parse(p.dateModified) >= Date.parse(p.post.dated)
        ? p.dateModified
        : p.post.dated
      : (p.dateModified ?? p.post.dated);
  if (modified) node.dateModified = modified;
  return node;
}

export function jsonLdGraph(nodes: readonly JsonLdNode[]): JsonLdGraph {
  return { "@context": "https://schema.org", "@graph": [...nodes] };
}

/**
 * JSON for an inline `<script type="application/ld+json">`. `<`, `>` and
 * `&` are escaped as \u00XX so no content can close the script element or
 * open a comment; U+2028/2029 so the text is also valid JavaScript.
 * JSON.parse returns the original strings.
 */
export function serializeJsonLd(data: JsonLdGraph): string {
  return JSON.stringify(data).replace(
    /[<>&\u2028\u2029]/g,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );
}
