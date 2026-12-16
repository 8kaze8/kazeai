/**
 * Every public URL the SEO layer prints (canonical, hreflang, sitemap, RSS,
 * JSON-LD ids, OG images) is built here, from a locale and a locale-less
 * path ("/about", "/quests/<slug>"). Nothing reads the request: callers pass
 * the locale explicitly, so sitemap, robots, OG and RSS work outside it.
 */
import type { Locale } from "@/i18n/locales";

/** "/en" + "/about" → "/en/about"; the root path has no trailing slash. */
export function localizedPath(locale: Locale, path: string): string {
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/** Absolute URL on `site` ("https://kazeai.dev") for a site path. */
export function absoluteUrl(site: string, path: string): string {
  const base = site.replace(/\/+$/, "");
  return path === "/" ? `${base}/` : `${base}${path}`;
}

/**
 * The OG image of a page: `/<locale>/og` + the page path, served by
 * `app/[locale]/og/[[...path]]/route.tsx`. Locale-prefixed so the image is
 * in the page's language.
 */
export function ogImagePath(locale: Locale, path: string): string {
  return path === "/" ? `/${locale}/og` : `/${locale}/og${path}`;
}

/** The Research Lab feed of one language. */
export function feedPath(locale: Locale): string {
  return `/${locale}/research/feed.xml`;
}

/** OG image size (the size every network crops to). */
export const OG_SIZE = { width: 1200, height: 630 } as const;
