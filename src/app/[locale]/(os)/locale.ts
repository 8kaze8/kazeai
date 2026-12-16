import "server-only";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import type { Locale } from "@/i18n/locales";
import { routing } from "@/i18n/routing";

/**
 * The page's locale. Layouts and pages render in parallel, so every page
 * checks it too (an unknown first segment never reaches here in practice:
 * next.config rewrites it to a 404).
 */
export async function pageLocale(
  params: Promise<{ locale: string }>,
): Promise<Locale> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return locale;
}
