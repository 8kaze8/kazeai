import type { MetadataRoute } from "next";
import { getTranslations } from "next-intl/server";
import { DEFAULT_LOCALE } from "@/i18n/locales";
import { getProfile } from "@/server/data";

/**
 * `/manifest.webmanifest`. One per site, so it speaks the default
 * language (explicitly: there is no request locale here).
 */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const [t, profile] = await Promise.all([
    getTranslations({ locale: DEFAULT_LOCALE, namespace: "meta" }),
    getProfile(DEFAULT_LOCALE),
  ]);
  return {
    name: profile?.seoTitle ?? profile?.name ?? t("siteName"),
    short_name: t("siteName"),
    description:
      profile?.seoDescription ?? profile?.tagline ?? t("description"),
    lang: DEFAULT_LOCALE,
    start_url: "/",
    display: "browser",
    background_color: "#0a1717",
    theme_color: "#0a1717",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
