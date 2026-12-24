/**
 * Every public URL the SEO layer prints (canonical, hreflang, sitemap, RSS,
 * JSON-LD ids, OG images) is built here, from a locale and a locale-less
 * path ("/about", "/quests/<slug>"). Nothing reads the request: callers pass
 * the locale explicitly, so sitemap, robots, OG and RSS work outside it.
 */
import { DEFAULT_LOCALE, LOCALE_CODES, type Locale } from "@/i18n/locales";

/** "/en" + "/about" → "/en/about"; the root path has no trailing slash. */
export function localizedPath(locale: Locale, path: string): string {
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/** Locale-less path of one page in each language it is published in. */
export type LocalePaths = Partial<Record<Locale, string>>;

/**
 * Where a page's x-default points, for its hreflang links and the sitemap
 * alike. The home page: the site root, which negotiates the language. Any
 * other page: its English version, or, when it has none, its first published
 * language, so the target is always a real page and never a redirect.
 */
export function xDefaultPath(paths: LocalePaths): string {
  const locale = paths[DEFAULT_LOCALE]
    ? DEFAULT_LOCALE
    : LOCALE_CODES.find((l) => paths[l]);
  const path = locale && paths[locale];
  if (!path) throw new Error("xDefaultPath: the page has no language");
  return path === "/" ? "/" : localizedPath(locale, path);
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
