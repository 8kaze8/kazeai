import "server-only";
import { getTranslations } from "next-intl/server";
import type { Post } from "@/content/post";
import type { Quest } from "@/content/quest";
import { DEFAULT_LOCALE, LOCALE_CODES, type Locale } from "@/i18n/locales";
import { env } from "@/lib/env";
import {
  breadcrumbNode,
  jsonLdGraph,
  pageUrl,
  personName,
  personNode,
  postNode,
  questNode,
  siteIds,
  webPageNode,
  websiteNode,
  type JsonLdNode,
  type Translation,
} from "@/lib/seo/jsonld";
import { EMPLOYER, KNOWS_ABOUT } from "@/lib/seo/identity";
import { JsonLd } from "@/lib/seo/JsonLdScript";
import { absoluteUrl, ogImagePath } from "@/lib/seo/urls";
import { getAlternates, getLinks, getProfile } from "@/server/data";
import {
  postSeo,
  questSeo,
  sectionSeo,
  type PageSeo,
  type SectionPath,
} from "./pages";

/*
 * The structured data of one page: Kaze, the site, the page, its
 * breadcrumb and (for quests and finished posts) the work itself, as one
 * `@graph`. Pages render one of these next to their h1.
 */

async function graph(seo: PageSeo, extra: JsonLdNode[], mainEntity?: string) {
  const site = env.NEXT_PUBLIC_SITE_URL;
  const [t, profile, links] = await Promise.all([
    getTranslations({ locale: seo.locale, namespace: "meta" }),
    getProfile(seo.locale),
    getLinks(seo.locale),
  ]);
  const nodes: JsonLdNode[] = [];
  if (profile) {
    nodes.push(
      personNode(site, profile, links, {
        worksFor: EMPLOYER,
        knowsAbout: KNOWS_ABOUT,
        // The Desk's OG card: the only image of the site (there is no photo).
        image: absoluteUrl(site, ogImagePath(DEFAULT_LOCALE, "/")),
      }),
    );
  }
  nodes.push(
    websiteNode(site, t("siteName"), LOCALE_CODES),
    webPageNode({
      site,
      locale: seo.locale,
      path: seo.path,
      type: seo.type,
      name: seo.title,
      description: seo.description,
      dateModified: seo.lastModified,
      aboutKaze: seo.aboutKaze,
      mainEntity:
        mainEntity ??
        (seo.type === "ProfilePage" ? siteIds(site).person : undefined),
    }),
    breadcrumbNode(site, seo.locale, seo.path, seo.home, seo.crumbs),
    ...extra,
  );
  return jsonLdGraph(nodes);
}

const translationsOf = (
  section: "/quests" | "/research",
  alternates: ReadonlyArray<{ locale: Locale; slug: string }>,
): Translation[] =>
  alternates.map((a) => ({ locale: a.locale, path: `${section}/${a.slug}` }));

/** A section page: the Desk, a floor, About, CV, Contact, Archives, Loot. */
export async function SectionJsonLd({
  locale,
  path,
}: {
  locale: Locale;
  path: SectionPath;
}) {
  return <JsonLd data={await graph(await sectionSeo(locale, path), [])} />;
}

/** A quest window: the page plus the quest as a CreativeWork. */
export async function QuestJsonLd({
  locale,
  quest,
}: {
  locale: Locale;
  quest: Quest;
}) {
  const [seo, alternates] = await Promise.all([
    questSeo(locale, quest),
    getAlternates("quest", quest.key),
  ]);
  const node = questNode({
    site: env.NEXT_PUBLIC_SITE_URL,
    quest,
    translations: translationsOf("/quests", alternates),
    datePublished: quest.publishedAt,
    dateModified: seo.lastModified,
  });
  return <JsonLd data={await graph(seo, [node], String(node["@id"]))} />;
}

/** A post window: finished articles are BlogPostings, samples just pages. */
export async function PostJsonLd({
  locale,
  post,
}: {
  locale: Locale;
  post: Post;
}) {
  const seo = await postSeo(locale, post);
  if (post.kind !== "article") return <JsonLd data={await graph(seo, [])} />;
  const site = env.NEXT_PUBLIC_SITE_URL;
  const [alternates, profile] = await Promise.all([
    getAlternates("post", post.key),
    getProfile(locale),
  ]);
  const node = postNode({
    site,
    post,
    description: seo.description,
    translations: translationsOf("/research", alternates),
    dateModified: seo.lastModified,
    author: profile
      ? { name: personName(profile), url: pageUrl(site, locale, "/about") }
      : undefined,
  });
  return <JsonLd data={await graph(seo, [node], String(node["@id"]))} />;
}
