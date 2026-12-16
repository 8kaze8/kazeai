import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { absoluteUrl } from "@/lib/seo/urls";

/**
 * Everything public may be crawled, by search engines and AI crawlers
 * alike: this is a personal site, and being found and quoted (including in
 * model answers) is the point. The AI bots are named explicitly so a
 * blanket block elsewhere (a CDN's "managed robots.txt") cannot be
 * mistaken for intent. The admin is never crawled.
 *
 * Indexing of preview hosts is stopped by the `X-Robots-Tag: noindex`
 * header (next.config.ts), not here: that header wins over any Allow.
 */
const AI_BOTS = [
  // Search and user-triggered fetches (answers with citations).
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  // Model training (personal-brand reach).
  "GPTBot",
  "ClaudeBot",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  const disallow = "/admin";
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      { userAgent: AI_BOTS, allow: "/", disallow },
    ],
    sitemap: absoluteUrl(env.NEXT_PUBLIC_SITE_URL, "/sitemap.xml"),
  };
}
