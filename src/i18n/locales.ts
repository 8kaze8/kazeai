/**
 * Single source of truth for languages. Adding a language = one entry here,
 * one `messages/<code>.json`, and its rows in the `locales` DB table.
 */
export const LOCALES = {
  en: { bcp47: "en", ogLocale: "en_US", name: "English" },
  tr: { bcp47: "tr", ogLocale: "tr_TR", name: "Türkçe" },
} as const satisfies Record<
  string,
  { bcp47: string; ogLocale: string; name: string }
>;

export type Locale = keyof typeof LOCALES;
export const LOCALE_CODES = Object.keys(LOCALES) as Locale[];
export const DEFAULT_LOCALE: Locale = "en";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && Object.hasOwn(LOCALES, value);
}
