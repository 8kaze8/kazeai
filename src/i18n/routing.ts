import { defineRouting } from "next-intl/routing";
import { DEFAULT_LOCALE, LOCALE_CODES } from "./locales";

export const routing = defineRouting({
  locales: LOCALE_CODES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "always",
  // hreflang is emitted once, in HTML, by our own `getAlternates()` helper.
  alternateLinks: false,
  // HTTPS-only site (HSTS; .dev is preloaded): the language cookie is Secure.
  localeCookie: { secure: true },
});
