import type { MetadataRoute } from "next";
import { LOCALE_CODES } from "@/i18n/locales";
import { env } from "@/lib/env";
import { buildSitemap } from "@/lib/seo/sitemap";
import { allPagesSeo } from "@/server/seo/pages";

/**
 * Every published page in every language (sections, quests, posts), with
 * hreflang alternates and the content's own last-change date. The 404
 * page, the admin and the dev harness are not pages of the site. The
 * locale is passed explicitly: there is no request locale here.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = await Promise.all(LOCALE_CODES.map((l) => allPagesSeo(l)));
  // Sample posts keep their page and OG image, not a search listing (E-01).
  const listed = pages.flat().filter((p) => p.indexed);
  return buildSitemap(env.NEXT_PUBLIC_SITE_URL, listed);
}
