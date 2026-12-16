import "server-only";
import type { Locale } from "@/i18n/locales";
import { env } from "@/lib/env";
import { pageUrl } from "@/lib/seo/jsonld";

/**
 * A markdown twin's response: `text/markdown`, in the page's language, with
 * the HTML page as its canonical (an HTTP `Link` header, since a markdown
 * file has no <head>) so search engines keep indexing the page itself.
 */
export function markdownResponse(
  text: string | null,
  locale: Locale,
  path: string,
): Response {
  if (text === null) {
    return new Response("Not found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  const canonical = pageUrl(env.NEXT_PUBLIC_SITE_URL, locale, path);
  return new Response(text, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Language": locale,
      Link: `<${canonical}>; rel="canonical"`,
    },
  });
}
