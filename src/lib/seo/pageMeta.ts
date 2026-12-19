/**
 * Page metadata for every public route (architecture §4): canonical self,
 * hreflang for the languages the page is actually published in, x-default →
 * the site root (which negotiates the language), and Open Graph locales.
 * Every page also gets its own OG image (`ogImagePath`, a 1200×630 PNG in
 * the page's language), a large Twitter card and a link to the feed of its
 * language, and posts and quests link their plain-markdown twin
 * (`./twins.ts`). Next replaces (does not merge) `openGraph` and `twitter`
 * between layout and page, so this is the only place they are set.
 */
import type { Metadata } from "next";
import type { Alternate } from "@/server/data";
import { LOCALE_CODES, LOCALES, type Locale } from "@/i18n/locales";
import { markdownPath } from "./twins";
import { feedPath, localizedPath, OG_SIZE, ogImagePath } from "./urls";

export { localizedPath };

/** Locale-less path of this page in each published language. */
export type LocalePaths = Partial<Record<Locale, string>>;

export interface PageMetaInput {
  locale: Locale;
  /** Path of this page in every language it exists in ("/about"). */
  paths: LocalePaths;
  /** Page title (the layout's template adds the site name). */
  title?: string;
  /** Used as-is (home page: "KazeOS · Kadir Zeyrek (Kaze)"). */
  absoluteTitle?: string;
  description: string;
  siteName: string;
  type?: "website" | "article" | "profile";
  /**
   * The page's markdown version: `true` = its twin at `<page>/index.md`
   * (posts, quests); a path = another file that covers it (`/kaze.md` for
   * the home, About and CV pages).
   */
  markdownTwin?: boolean | string;
}

/** The same path in every locale (static routes such as /about). */
export function samePathEverywhere(path: string): LocalePaths {
  return Object.fromEntries(LOCALE_CODES.map((l) => [l, path]));
}

/** Paths from `getAlternates()` rows: one slug per published language. */
export function pathsFromAlternates(
  section: "/quests" | "/research",
  alternates: readonly Alternate[],
): LocalePaths {
  return Object.fromEntries(
    alternates.map((a) => [a.locale, `${section}/${a.slug}`]),
  );
}

export function pageMeta(i: PageMetaInput): Metadata {
  const self = i.paths[i.locale];
  if (!self) throw new Error(`pageMeta: no path for "${i.locale}"`);
  const canonical = localizedPath(i.locale, self);
  const published = LOCALE_CODES.filter((l) => i.paths[l]);
  const languages: Record<string, string> = {};
  for (const l of published) {
    const p = i.paths[l];
    if (p) languages[LOCALES[l].bcp47] = localizedPath(l, p);
  }
  languages["x-default"] = "/";
  const title = i.absoluteTitle ? { absolute: i.absoluteTitle } : i.title;
  const fullTitle =
    i.absoluteTitle ?? (i.title ? `${i.title} · ${i.siteName}` : i.siteName);
  const image = {
    url: ogImagePath(i.locale, self),
    ...OG_SIZE,
    type: "image/png",
    alt: fullTitle,
  };
  return {
    title,
    description: i.description,
    alternates: {
      canonical,
      languages,
      types: {
        "application/rss+xml": [{ url: feedPath(i.locale), title: i.siteName }],
        ...(i.markdownTwin
          ? {
              "text/markdown": [
                {
                  url:
                    typeof i.markdownTwin === "string"
                      ? i.markdownTwin
                      : markdownPath(i.locale, self),
                  title: fullTitle,
                },
              ],
            }
          : {}),
      },
    },
    openGraph: {
      type: i.type ?? "website",
      siteName: i.siteName,
      title: fullTitle,
      description: i.description,
      url: canonical,
      locale: LOCALES[i.locale].ogLocale,
      alternateLocale: published
        .filter((l) => l !== i.locale)
        .map((l) => LOCALES[l].ogLocale),
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: i.description,
      images: [image],
    },
  };
}
