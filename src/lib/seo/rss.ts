/**
 * RSS 2.0 for the Research Lab, one feed per language. Pure: the route
 * handler passes published articles and the channel copy in.
 */

/** XML 1.0 `Char`: tab, LF, CR and the planes minus surrogates/U+FFFE-F. */
const xmlChar = (cp: number) =>
  cp === 0x9 ||
  cp === 0xa ||
  cp === 0xd ||
  (cp >= 0x20 && cp <= 0xd7ff) ||
  (cp >= 0xe000 && cp <= 0xfffd) ||
  (cp >= 0x10000 && cp <= 0x10ffff);

/**
 * Text for XML character data and attribute values: the five markup
 * characters are escaped and characters XML 1.0 forbids (most C0 controls,
 * lone surrogates, U+FFFE/FFFF) are dropped.
 */
export function escapeXml(text: string): string {
  let clean = "";
  for (const ch of text) {
    if (xmlChar(ch.codePointAt(0) ?? 0)) clean += ch;
  }
  return clean
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** RFC 822 date (what RSS 2.0 requires), from an ISO date or timestamp. */
export function rfc822(iso: string): string {
  return new Date(iso).toUTCString();
}

export interface RssItem {
  title: string;
  /** Absolute URL of the post. */
  link: string;
  description: string;
  /** ISO date or timestamp. */
  published: string;
  categories: readonly string[];
}

export interface RssChannel {
  title: string;
  description: string;
  /** Absolute URL of the Lab in this language. */
  link: string;
  /** Absolute URL of this feed. */
  self: string;
  /** BCP 47 language tag. */
  language: string;
  items: readonly RssItem[];
}

export function buildRss(c: RssChannel): string {
  const items = [...c.items].sort(
    (a, b) => Date.parse(b.published) - Date.parse(a.published),
  );
  const newest = items[0]?.published;
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "<channel>",
    `<title>${escapeXml(c.title)}</title>`,
    `<link>${escapeXml(c.link)}</link>`,
    `<description>${escapeXml(c.description)}</description>`,
    `<language>${escapeXml(c.language)}</language>`,
    `<atom:link href="${escapeXml(c.self)}" rel="self" type="application/rss+xml"/>`,
    // The newest post's date, never the build time.
    ...(newest ? [`<lastBuildDate>${rfc822(newest)}</lastBuildDate>`] : []),
    ...items.flatMap((i) => [
      "<item>",
      `<title>${escapeXml(i.title)}</title>`,
      `<link>${escapeXml(i.link)}</link>`,
      `<guid isPermaLink="true">${escapeXml(i.link)}</guid>`,
      `<description>${escapeXml(i.description)}</description>`,
      `<pubDate>${rfc822(i.published)}</pubDate>`,
      ...i.categories.map((cat) => `<category>${escapeXml(cat)}</category>`),
      "</item>",
    ]),
    "</channel>",
    "</rss>",
  ];
  return `${lines.join("\n")}\n`;
}
