import { getTranslations } from "next-intl/server";
import { isLocale, LOCALE_CODES, LOCALES } from "@/i18n/locales";
import { env } from "@/lib/env";
import { pageUrl } from "@/lib/seo/jsonld";
import { buildRss } from "@/lib/seo/rss";
import { absoluteUrl, feedPath } from "@/lib/seo/urls";
import { getBlock, getPosts } from "@/server/data";

/**
 * `/<locale>/research/feed.xml`: the Research Lab's finished articles in
 * one language, RSS 2.0. Samples (the "draft" pages on the pile) have no
 * body or date and are not posts. Route handlers have no root params, so
 * the locale comes from the URL explicitly. Built at deploy time and
 * refreshed through the content cache tags.
 */
export function generateStaticParams(): Array<{ locale: string }> {
  return LOCALE_CODES.map((locale) => ({ locale }));
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/[locale]/research/feed.xml">,
) {
  const { locale } = await params;
  if (!isLocale(locale)) return new Response("Not found", { status: 404 });
  const site = env.NEXT_PUBLIC_SITE_URL;
  const [t, lab, posts] = await Promise.all([
    getTranslations({ locale, namespace: "meta" }),
    getBlock(locale, "lab.copy"),
    getPosts(locale),
  ]);
  const xml = buildRss({
    title: `${t("siteName")} · ${lab.heading}`,
    description: lab.lead,
    link: pageUrl(site, locale, "/research"),
    self: absoluteUrl(site, feedPath(locale)),
    language: LOCALES[locale].bcp47,
    items: posts.flatMap((p) => {
      const published = p.publishedAt ?? p.dated;
      if (p.kind !== "article" || !published) return [];
      return [
        {
          title: p.title,
          link: pageUrl(site, locale, `/research/${p.slug}`),
          description: p.seoDescription ?? p.subtitle ?? lab.lead,
          published,
          categories: [p.category, ...p.tags.map((tag) => tag.slice(1))],
        },
      ];
    }),
  });
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
