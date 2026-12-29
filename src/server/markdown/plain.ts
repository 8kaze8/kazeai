/**
 * A post or quest body as plain CommonMark/GFM, for the markdown twins
 * (`…/<slug>/index.md`) that agents and LLM crawlers read instead of the
 * desktop. The site's directives become what a reader would see:
 *
 *   :cmd[neofetch]                     → `neofetch`
 *   :alba[a black cat]{coat=… say=…}   → a black cat
 *   :::chart{caption="…"} <table> :::  → the caption as a line, then the table
 *   :::pick <list> :::                 → the list, answers included
 *   :::without-ai{work=…} <text> :::   → the text; `::without-ai` → nothing
 *   :::play{ask="…"} … :::            → the question, then its body
 *
 * and site-relative links (`/en/quests/…`) become absolute. Everything else
 * is the author's markdown byte for byte: the text is parsed with the same
 * plugins as the reading view (so a directive converts exactly when the
 * site would render it; a malformed or unknown one stays as written, as it
 * does on the page), and only the directive and link ranges are replaced.
 */
import type { Root, RootContent } from "mdast";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import {
  KOS_ALBA,
  KOS_CHART,
  KOS_CMD,
  KOS_PICK,
  KOS_WITHOUT_AI,
  remarkKazeDirectives,
} from "./directives";
import { KOS_PLAY } from "./play";

type Edit = { start: number; end: number; text: string };

const parser = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkDirective)
  .use(remarkKazeDirectives);

const span = (n: { position?: RootContent["position"] }) => {
  const start = n.position?.start.offset;
  const end = n.position?.end.offset;
  return start !== undefined && end !== undefined ? { start, end } : null;
};

/** Inline code that survives backticks in the command itself. */
export function inlineCode(text: string): string {
  const runs = text.match(/`+/g) ?? [];
  const fence = "`".repeat(Math.max(0, ...runs.map((r) => r.length)) + 1);
  const pad = text.startsWith("`") || text.endsWith("`") ? " " : "";
  return `${fence}${pad}${text}${pad}${fence}`;
}

/** The url of a link or definition, located inside its own source. */
function urlEdit(
  source: string,
  node: { url: string; position?: RootContent["position"] },
  site: string,
): Edit | null {
  if (!node.url.startsWith("/") || node.url.startsWith("//")) return null;
  const s = span(node);
  if (!s) return null;
  const at = source.lastIndexOf(node.url, s.end);
  if (at < s.start) return null;
  return {
    start: at,
    end: at + node.url.length,
    text: `${site.replace(/\/+$/, "")}${node.url}`,
  };
}

export function plainMarkdown(source: string, o: { site: string }): string {
  const tree = parser.runSync(parser.parse(source), source) as Root;
  const edits: Edit[] = [];
  visit(tree, (node) => {
    if (node.type === "link" || node.type === "definition") {
      const e = urlEdit(source, node, o.site);
      if (e) edits.push(e);
      return;
    }
    const name = (node.data as { hName?: string } | undefined)?.hName;
    if (!name || !("children" in node)) return;
    const s = span(node);
    if (!s) return;
    const props = (node.data as { hProperties?: Record<string, string> })
      .hProperties;
    if (name === KOS_CMD) {
      edits.push({ ...s, text: inlineCode(props?.cmd ?? "") });
    } else if (name === KOS_ALBA) {
      // The label as written (emphasis and all), without the brackets.
      const first = node.children[0];
      const last = node.children[node.children.length - 1];
      const a = first ? span(first) : null;
      const b = last ? span(last) : null;
      edits.push({ ...s, text: a && b ? source.slice(a.start, b.end) : "" });
    } else if (name === KOS_CHART) {
      // The plugin left exactly one child: the table, still at its offsets.
      const table = node.children[0];
      const t = table ? span(table) : null;
      if (!t) return;
      const caption = props?.caption;
      edits.push({
        start: s.start,
        end: t.start,
        text: caption ? `${caption}\n\n` : "",
      });
      edits.push({ start: t.end, end: s.end, text: "" });
    } else if (name === KOS_PICK || name === KOS_WITHOUT_AI) {
      const first = node.children[0];
      const last = node.children.at(-1);
      const a = first ? span(first) : null;
      const b = last ? span(last) : null;
      if (!a || !b) {
        const gap = /^\n*/.exec(source.slice(s.end))?.[0].length ?? 0;
        edits.push({ start: s.start, end: s.end + gap, text: "" });
        return;
      }
      edits.push({ start: s.start, end: a.start, text: "" });
      edits.push({ start: b.end, end: s.end, text: "" });
    } else if (name === KOS_PLAY) {
      const b = node.children[0] ? span(node.children[0]) : null;
      if (!b) return;
      edits.push({ start: s.start, end: b.start, text: `${props?.ask}\n\n` });
      edits.push({ start: b.end, end: s.end, text: "" });
    }
  });
  // A link inside a directive's label goes with the directive.
  const kept = edits.filter(
    (e) =>
      !edits.some(
        (o) =>
          o !== e && o.start <= e.start && e.end <= o.end && o.end > o.start,
      ),
  );
  // Apply from the end so earlier offsets stay valid. What is left never
  // overlaps: a chart's two edits surround its table, whose own edits lie
  // between them.
  kept.sort((a, b) => b.start - a.start);
  let out = source;
  for (const e of kept) out = out.slice(0, e.start) + e.text + out.slice(e.end);
  return out.trim();
}
