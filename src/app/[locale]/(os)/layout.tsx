import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Shell } from "@/features/os/ui/Shell";
import { LabFloor } from "@/features/research/ui/LabFloor";
import { loadLab } from "./lab-data";
import { loadShell } from "./shell-data";
import "@/styles/tokens.css";
import "@/styles/base.css";
import "@/styles/shell.css";
import "@/styles/page.css";
import "@/styles/sky.css";
import "@/styles/dice.css";
import "@/styles/alba.css";
import "@/styles/mordor.css";
import "@/styles/lab.css";
import "@/styles/play.css";
import "@/styles/quests.css";
import "@/styles/shout.css";
import "@/styles/tour.css";

/**
 * Every public page must be producible at build time (or on first request
 * for a slug the build did not know), so a page can never stream a 200
 * before deciding it is a 404. See the notFound note in docs/v2.
 */
export const ensureStatic = "navigation";

/**
 * The persistent desktop (architecture §4): sky, floors, bars, Alba and the
 * one window. The route's page is the window's content.
 */
export default async function OsLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const [shell, lab] = await Promise.all([loadShell(locale), loadLab(locale)]);
  return (
    <Shell
      locale={locale}
      copy={shell.copy}
      views={shell.views}
      rooms={shell.rooms}
      loot={shell.lootCards}
      localeLinks={shell.localeLinks}
      lab={<LabFloor {...lab} locale={locale} />}
    >
      {children}
    </Shell>
  );
}
