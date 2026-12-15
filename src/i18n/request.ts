import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import { routing } from "./routing";

/**
 * RULE: `next/root-params` is unavailable in Server Actions, Route Handlers
 * (RSS), sitemap/robots and opengraph-image. Those MUST pass the locale
 * explicitly: `getTranslations({ locale, namespace })`.
 */
export default getRequestConfig(async ({ locale: override }) => {
  const candidate = override ?? (await rootLocale());
  const locale = hasLocale(routing.locales, candidate)
    ? candidate
    : routing.defaultLocale;
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
