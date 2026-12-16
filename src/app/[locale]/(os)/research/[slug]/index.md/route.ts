import { isLocale, LOCALE_CODES } from "@/i18n/locales";
import { markdownResponse } from "@/server/seo/markdownResponse";
import { postMarkdown, twinSlugs } from "@/server/seo/twins";

/**
 * `/<locale>/research/<slug>/index.md`: a finished post as plain markdown
 * (its page links here with `rel="alternate" type="text/markdown"`).
 * Route handlers have no root params, so the locale comes from the URL
 * explicitly (see research/feed.xml). Built at deploy time and refreshed
 * through the content cache tags; samples and unknown slugs are 404s.
 */
export async function generateStaticParams({
  params,
}: {
  params?: { locale?: string };
} = {}) {
  const locales = LOCALE_CODES.filter(
    (l) => !params?.locale || params.locale === l,
  );
  const rows = await Promise.all(
    locales.map(async (locale) =>
      (await twinSlugs(locale, "posts")).map((slug) => ({ locale, slug })),
    ),
  );
  return rows.flat();
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ locale: string; slug: string }> },
) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return new Response("Not found", { status: 404 });
  return markdownResponse(
    await postMarkdown(locale, slug),
    locale,
    `/research/${slug}`,
  );
}
