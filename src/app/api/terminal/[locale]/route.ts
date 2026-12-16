import { isLocale, LOCALE_CODES } from "@/i18n/locales";
import { getTerminalData } from "@/server/data/terminal";

/**
 * `/api/terminal/<locale>`: the terminal's copy as JSON, fetched when the
 * terminal first opens (it is not part of any page's payload). Prerendered
 * per locale; the data-layer reads carry their cache tags, so admin edits
 * expire it like any page. Route handlers have no root params: the locale
 * is the path segment.
 */
export function generateStaticParams() {
  return LOCALE_CODES.map((locale) => ({ locale }));
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/terminal/[locale]">,
) {
  const { locale } = await params;
  if (!isLocale(locale)) return new Response("Not found", { status: 404 });
  return Response.json(await getTerminalData(locale));
}
