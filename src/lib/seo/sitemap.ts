/**
 * The sitemap as a pure function of the published pages. One row per page
 * per language, each listing every published language of that page (and
 * x-default, from the same `xDefaultPath`), the same set the page's own
 * hreflang links print. `lastModified` is the content's own date, never
 * the build time; a page with no known date has none.
 */
import type { MetadataRoute } from "next";
import { LOCALE_CODES, LOCALES, type Locale } from "@/i18n/locales";
import {
  absoluteUrl,
  localizedPath,
  type LocalePaths,
  xDefaultPath,
} from "./urls";

/** One page in one language, as the SEO layer lists it. */
export interface SitemapInput {
  locale: Locale;
  /** Shared by the language versions of one page (see PageSeo.group). */
  group: string;
  /** Locale-less path in this language. */
  path: string;
  lastModified: string | null;
}

export function buildSitemap(
  site: string,
  pages: readonly SitemapInput[],
): MetadataRoute.Sitemap {
  const groups = new Map<string, Map<Locale, SitemapInput>>();
  for (const p of pages) {
    const g = groups.get(p.group) ?? new Map<Locale, SitemapInput>();
    if (g.has(p.locale)) {
      throw new Error(`sitemap: "${p.group}" twice in "${p.locale}"`);
    }
    g.set(p.locale, p);
    groups.set(p.group, g);
  }
  const url = (p: SitemapInput) =>
    absoluteUrl(site, localizedPath(p.locale, p.path));
  const rows: MetadataRoute.Sitemap = [];
  for (const locale of LOCALE_CODES) {
    for (const g of groups.values()) {
      const page = g.get(locale);
      if (!page) continue;
      const languages: Record<string, string> = {};
      const paths: LocalePaths = {};
      for (const l of LOCALE_CODES) {
        const other = g.get(l);
        if (!other) continue;
        languages[LOCALES[l].bcp47] = url(other);
        paths[l] = other.path;
      }
      // The root is spelled as Next prints the pages' own link (no slash).
      languages["x-default"] = absoluteUrl(site, xDefaultPath(paths)).replace(
        /\/$/,
        "",
      );
      rows.push({
        url: url(page),
        ...(page.lastModified ? { lastModified: page.lastModified } : {}),
        alternates: { languages },
      });
    }
  }
  return rows;
}
