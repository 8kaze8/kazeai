"use client";
/**
 * Locale-aware navigation for the public site, on plain `next/link` and
 * `next/navigation`. Every string is resolved on the server, so the client
 * needs only the URL prefix; next-intl's client provider (and the message
 * formatter it ships) stays out of the browser bundle.
 *
 * Hrefs are locale-less ("/about"); the current `[locale]` param is added.
 */
import NextLink from "next/link";
import type { Route } from "next";
import {
  useParams,
  usePathname as useNextPathname,
  useRouter as useNextRouter,
} from "next/navigation";
import { useMemo, type ComponentProps } from "react";
import { DEFAULT_LOCALE, isLocale, type Locale } from "./locales";

/** The page's locale, from the `[locale]` segment. */
export function useLocale(): Locale {
  const p = useParams<{ locale?: string }>();
  return isLocale(p?.locale) ? p.locale : DEFAULT_LOCALE;
}

/** "/about" → "/en/about"; "/" → "/en". */
export function localize(locale: Locale, href: string): string {
  return href === "/" ? `/${locale}` : `/${locale}${href}`;
}

/** The locale-less path of `path` ("/en/about" → "/about"). */
export function stripLocale(path: string, locale: Locale): string {
  const prefix = `/${locale}`;
  if (path === prefix) return "/";
  return path.startsWith(`${prefix}/`) ? path.slice(prefix.length) : path;
}

type LinkProps = Omit<ComponentProps<typeof NextLink>, "href"> & {
  /** Locale-less href ("/quests/watchtower"). */
  href: string;
};

export function Link({ href, ...rest }: LinkProps) {
  const locale = useLocale();
  return <NextLink href={localize(locale, href) as Route} {...rest} />;
}

/** The current path without its locale prefix ("/" for the Desk). */
export function usePathname(): string {
  const locale = useLocale();
  return stripLocale(useNextPathname() ?? "/", locale);
}

export interface LocaleRouter {
  push(href: string, opts?: { scroll?: boolean }): void;
  replace(href: string, opts?: { scroll?: boolean }): void;
}

export function useRouter(): LocaleRouter {
  const router = useNextRouter();
  const locale = useLocale();
  return useMemo(
    () => ({
      push: (href, opts) => router.push(localize(locale, href) as Route, opts),
      replace: (href, opts) =>
        router.replace(localize(locale, href) as Route, opts),
    }),
    [router, locale],
  );
}
