/**
 * Plain-markdown versions of the site for agents and LLM crawlers (the
 * llms.txt convention): every published post and quest has a twin at
 * `/<locale>/<section>/<slug>/index.md`, and `/llms.txt` lists them.
 *
 * Pure string builders: the route handlers load the data (published
 * content only) and pass it, with the body already converted to plain
 * markdown (`src/server/markdown/plain.ts`) and the labels from messages.
 */
import type { Locale } from "@/i18n/locales";
import { localizedPath } from "./urls";

/** `/en/research/<slug>` → `/en/research/<slug>/index.md`. */
export function markdownPath(locale: Locale, path: string): string {
  const page = localizedPath(locale, path);
  return `${page}/index.md`;
}

/** The labels of a twin's header, in the twin's language. */
export interface TwinLabels {
  author: string;
  published: string;
  updated: string;
  category: string;
  tags: string;
  canonical: string;
}

export interface TwinMeta {
  /** "Kadir Zeyrek (Kaze), Creative Technologist & MarTech AI Engineer". */
  author: string;
  /** Absolute URL of the About page in the twin's language. */
  authorUrl: string;
  /** Absolute URL of the HTML page. */
  canonical: string;
  /** ISO date or timestamp. */
  published?: string | null;
  updated?: string | null;
}

const day = (iso: string | null | undefined) =>
  iso && Number.isFinite(Date.parse(iso))
    ? new Date(iso).toISOString().slice(0, 10)
    : null;

/** One line of text, for a heading or a list item. */
const line = (s: string) => s.replace(/\s+/g, " ").trim();

function header(
  meta: TwinMeta,
  labels: TwinLabels,
  extra: Array<[string, string]>,
): string {
  const published = day(meta.published);
  const updated = day(meta.updated);
  const rows: Array<[string, string]> = [
    [labels.author, `[${meta.author}](${meta.authorUrl})`],
    ...(published ? [[labels.published, published] as [string, string]] : []),
    ...(updated && published && updated > published
      ? [[labels.updated, updated] as [string, string]]
      : []),
    ...extra,
    [labels.canonical, meta.canonical],
  ];
  return rows.map(([k, v]) => `- ${k}: ${v}`).join("\n");
}

const doc = (parts: ReadonlyArray<string | null | undefined | false>) =>
  `${parts
    .filter((p): p is string => typeof p === "string" && p.trim() !== "")
    .join("\n\n")
    .trim()}\n`;

export interface PostTwinInput {
  title: string;
  subtitle: string | null;
  category: string;
  /** "#AI" style; printed without the hash. */
  tags: readonly string[];
  /** Plain markdown. */
  body: string;
  meta: TwinMeta;
  labels: TwinLabels;
}

export function postTwin(p: PostTwinInput): string {
  const tags = p.tags.map((t) => t.replace(/^#/, "")).join(", ");
  return doc([
    `# ${line(p.title)}`,
    p.subtitle ? line(p.subtitle) : null,
    header(p.meta, p.labels, [
      [p.labels.category, p.category],
      ...(tags ? [[p.labels.tags, tags] as [string, string]] : []),
    ]),
    "---",
    p.body,
  ]);
}

export interface QuestTwinInput {
  name: string;
  location: string;
  summary: string;
  /** Plain markdown. */
  body: string;
  facts: {
    heading: string;
    items: ReadonlyArray<{ term: string; detail: string }>;
  } | null;
  builtWith: { heading: string; items: readonly string[] } | null;
  meta: TwinMeta;
  labels: TwinLabels;
}

export function questTwin(q: QuestTwinInput): string {
  return doc([
    `# ${line(q.name)}`,
    line(q.location),
    `> ${line(q.summary)}`,
    header(q.meta, q.labels, []),
    "---",
    q.body,
    q.facts
      ? `## ${line(q.facts.heading)}\n\n${q.facts.items
          .map((f) => `- ${line(f.term)}: ${line(f.detail)}`)
          .join("\n")}`
      : null,
    q.builtWith
      ? `## ${line(q.builtWith.heading)}\n\n${q.builtWith.items
          .map((b) => `- ${line(b)}`)
          .join("\n")}`
      : null,
  ]);
}

/** A link in llms.txt: `- [name](url): note`. */
export interface LlmsLink {
  name: string;
  url: string;
  note?: string | null;
}

export interface LlmsInput {
  /** H1: the site and who it belongs to. */
  title: string;
  /** The blockquote: one-paragraph summary. */
  summary: string;
  /** Plain paragraphs after the summary. */
  details: readonly string[];
  sections: ReadonlyArray<{ heading: string; links: readonly LlmsLink[] }>;
}

/** `/llms.txt` (https://llmstxt.org): H1, summary, details, link lists. */
export function llmsTxt(i: LlmsInput): string {
  const item = (l: LlmsLink) =>
    `- [${line(l.name).replace(/[[\]]/g, "")}](${l.url})${
      l.note ? `: ${line(l.note)}` : ""
    }`;
  return doc([
    `# ${line(i.title)}`,
    `> ${line(i.summary)}`,
    ...i.details.map(line),
    ...i.sections
      .filter((s) => s.links.length)
      .map((s) => `## ${line(s.heading)}\n\n${s.links.map(item).join("\n")}`),
  ]);
}
