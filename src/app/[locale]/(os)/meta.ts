import "server-only";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/locales";
import { pageMeta, type PageMetaInput } from "@/lib/seo/pageMeta";
import { requireProfile } from "./shell-data";

/** `pageMeta` with the site name and the profile's description filled in. */
export async function routeMeta(
  locale: Locale,
  input: Omit<PageMetaInput, "locale" | "siteName" | "description"> & {
    description?: string | null;
  },
): Promise<Metadata> {
  const [t, profile] = await Promise.all([
    getTranslations({ locale, namespace: "meta" }),
    requireProfile(locale),
  ]);
  return pageMeta({
    ...input,
    locale,
    siteName: t("siteName"),
    description: input.description ?? profile.seoDescription ?? profile.tagline,
  });
}
