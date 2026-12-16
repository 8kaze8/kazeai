import { getTranslations } from "next-intl/server";
import { ImageResponse } from "next/og";
import { isLocale, LOCALE_CODES } from "@/i18n/locales";
import { env } from "@/lib/env";
import { localizedPath, OG_SIZE } from "@/lib/seo/urls";
import { getProfile } from "@/server/data";
import { OgCard, ogFonts } from "@/server/seo/OgCard";
import { allPagesSeo, pageSeoByPath } from "@/server/seo/pages";

/**
 * The share image of every public page: `/<locale>/og` + the page's path
 * (`ogImagePath`, referenced by `pageMeta`). Every published page is
 * rendered at build time; content edits re-render it through the content
 * cache tags; a page published later renders on its first request. Any
 * other path is a plain 404, found by looking in the cached page lists
 * (never a per-slug query).
 */
export async function generateStaticParams() {
  // Route handlers have no parent params: both segments are listed here.
  const pages = await Promise.all(LOCALE_CODES.map((l) => allPagesSeo(l)));
  return pages.flat().map((p) => ({
    locale: p.locale,
    path: p.path === "/" ? [] : p.path.slice(1).split("/"),
  }));
}

/**
 * Next stores this answer per URL like any other (a 9-byte body); it cannot
 * be made request-time here (`connection()` in a statically generated route
 * handler is a 500), and the lookup itself costs no cache entry.
 */
const notFound = () => new Response("Not found", { status: 404 });

export async function GET(
  _request: Request,
  { params }: RouteContext<"/[locale]/og/[[...path]]">,
) {
  const { locale, path } = await params;
  if (!isLocale(locale)) return notFound();
  const seo = await pageSeoByPath(locale, `/${(path ?? []).join("/")}`);
  if (!seo) return notFound();
  const [t, profile, fonts] = await Promise.all([
    getTranslations({ locale, namespace: "meta" }),
    getProfile(locale),
    ogFonts(),
  ]);
  const host = new URL(env.NEXT_PUBLIC_SITE_URL).host;
  return new ImageResponse(
    <OgCard
      siteName={t("siteName")}
      address={`${host}${localizedPath(locale, seo.path)}`}
      kicker={seo.og.kicker}
      heading={seo.og.heading}
      description={seo.description}
      icon={seo.og.icon}
      accent={seo.og.accent}
      name={profile?.name ?? t("siteName")}
      role={profile?.role ?? ""}
    />,
    { ...OG_SIZE, fonts },
  );
}
