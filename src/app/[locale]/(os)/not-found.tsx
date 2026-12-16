import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { NotFoundPane } from "@/features/windows/ui/NotFoundWindow";

export const metadata: Metadata = { title: "404", robots: { index: false } };

/**
 * The 404 window for any `notFound()` under the desktop. Pages render
 * `<NotFoundWindow>` themselves (server-rendered body); this boundary is
 * what the browser shows when that status signal reaches it, with the same
 * content.
 */
export default async function NotFound() {
  const raw = await rootLocale();
  const locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  return <NotFoundPane locale={locale} />;
}
