"use client";
/**
 * Top bar (os.js `KOS.chrome`, P-LAY-17/18): logo, main nav (desktop), the
 * EN/TR switch and the clock. The bottom nav (mobile) repeats the main nav.
 * Nav entries are real links; the one for the active window's view is
 * `aria-current` (any quest marks "Quests").
 */
import { Link, useLocale, usePathname } from "@/i18n/link";
import { LOCALE_CODES, LOCALES, type Locale } from "@/i18n/locales";
import type { Block } from "@/content/blocks";
import { equivalentPath } from "../model/routes";
import type { NavKey } from "@/features/windows/model/views";
import { PixelIcon } from "./PixelIcon";
import { Clock } from "./Clock";

const NAV: ReadonlyArray<{ key: NavKey; href: string }> = [
  { key: "quests", href: "/quests" },
  { key: "about", href: "/about" },
  { key: "cv", href: "/cv" },
  { key: "contact", href: "/contact" },
];

export function NavLinks({
  labels,
  current,
}: {
  labels: Block<"os.chrome">["nav"];
  current: NavKey | null;
}) {
  return NAV.map((n) => (
    <Link
      key={n.key}
      href={n.href}
      data-nav={n.key}
      aria-current={current === n.key ? "true" : undefined}
    >
      <PixelIcon name={n.key} />
      <span>{labels[n.key]}</span>
    </Link>
  ));
}

/**
 * EN/TR. A language switch loads a new document (plain links): the whole
 * shell, `<html lang>` and every string change, and a client navigation
 * would keep the old language's shell alive, hidden, next to the new one.
 * Game progress lives in localStorage, so nothing is lost.
 */
function LocaleSwitch({
  label,
  links,
}: {
  label: string;
  links: Record<string, Partial<Record<Locale, string>>>;
}) {
  const locale = useLocale();
  const path = usePathname();
  return (
    <nav className="lang" aria-label={label}>
      {LOCALE_CODES.map((l) => {
        const p = equivalentPath(path, l, links);
        return (
          <a
            key={l}
            href={p === "/" ? `/${l}` : `/${l}${p}`}
            hrefLang={LOCALES[l].bcp47}
            lang={LOCALES[l].bcp47}
            aria-label={LOCALES[l].name}
            aria-current={l === locale ? "true" : undefined}
          >
            {l.toUpperCase()}
          </a>
        );
      })}
    </nav>
  );
}

export function TopBar({
  chrome,
  current,
  language,
  localeLinks,
}: {
  chrome: Block<"os.chrome">;
  current: NavKey | null;
  language: string;
  localeLinks: Record<string, Partial<Record<Locale, string>>>;
}) {
  return (
    <header className="topbar">
      <span className="logo">{chrome.logo}</span>
      <nav aria-label={chrome.navLabel}>
        <NavLinks labels={chrome.nav} current={current} />
      </nav>
      <LocaleSwitch label={language} links={localeLinks} />
      <Clock label={chrome.clock.label} meals={chrome.clock.meals} />
    </header>
  );
}

/** Phones: the four pages and one door to everything else (MoreSheet). */
export function BotNav({
  chrome,
  current,
  more,
  onMore,
}: {
  chrome: Block<"os.chrome">;
  current: NavKey | null;
  more: string;
  onMore: () => void;
}) {
  return (
    <nav className="botnav" aria-label={chrome.navLabel}>
      <NavLinks labels={chrome.nav} current={current} />
      <button
        type="button"
        className="more-btn"
        aria-haspopup="dialog"
        onClick={onMore}
      >
        <PixelIcon name="more" />
        <span>{more}</span>
      </button>
    </nav>
  );
}
