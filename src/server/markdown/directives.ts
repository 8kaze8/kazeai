/**
 * The post directives (remark-directive syntax), which replace the
 * prototype's post-specific DOM hacks in lab.js:
 *
 *   :cmd[neofetch]                       a command the reader can run in the
 *                                        terminal (P-POST-12)
 *   :::chart{caption="…"} <table> :::    the table gets a Table / Bars toggle
 *                                        (P-POST-13)
 *   :alba[a black cat]{coat=black say="No."}
 *                                        a phrase that recolours Alba
 *                                        (P-ALBA-34/35, P-POST-14); `say`
 *                                        overrides her last word
 *   :::pick <list> :::                   each list item is a choice that opens
 *                                        its answer: native <details>, so it
 *                                        works by keyboard and without JS
 *   :::without-ai{work=film} <text> :::  a drawing of the work beside the text
 *   ::without-ai                         all of them, side by side (one post's
 *                                        own game: research/model/withoutAi)
 *   :::play{kind=spot ask="…"} … :::     a small game (./play.ts)
 *
 * Each becomes a `kos-*` element for the sanitizer allowlist and the
 * component map. A directive that is unknown, of the wrong kind (`::cmd`)
 * or malformed is rendered as the plain text it was written as.
 *
 * Footnotes (part of GFM) are not supported either: their ids and links
 * would not survive the sanitizer's id prefix, so they stay plain text.
 */
import type {
  Paragraph,
  PhrasingContent,
  Root,
  RootContent,
  Text,
} from "mdast";
import type {
  ContainerDirective,
  LeafDirective,
  TextDirective,
} from "mdast-util-directive";
import { toString } from "mdast-util-to-string";
import type { Plugin } from "unified";
import { SKIP, visit } from "unist-util-visit";
import { isWorkId } from "@/features/research/model/withoutAi";
import { play } from "./play";

export const KOS_CMD = "kos-cmd";
export const KOS_ALBA = "kos-alba";
export const KOS_CHART = "kos-chart";
/** Only marks the range; the sanitizer unwraps it, leaving the list. */
export const KOS_PICK = "kos-pick";
export const KOS_WITHOUT_AI = "kos-without-ai";

export const CMD_MAX = 80;
export const ALBA_TEXT_MAX = 160;
export const SAY_MAX = 40;
export const CAPTION_MAX = 80;
export const COATS = ["black", "tabby"] as const;

type Directive = TextDirective | LeafDirective | ContainerDirective;
type Node = Root | RootContent;

const isDirective = (n: Node): n is Directive =>
  n.type === "textDirective" ||
  n.type === "leafDirective" ||
  n.type === "containerDirective";

/** A directive's attributes, or null when one has no value. */
function attrs(d: Directive): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(d.attributes ?? {})) {
    if (typeof v === "string") out[k] = v;
  }
  return out;
}

const only = (a: Record<string, string>, allowed: readonly string[]) =>
  Object.keys(a).every((k) => allowed.includes(k));

const oneLine = (s: string, max: number) =>
  s.length > 0 && s.length <= max && !/[\r\n]/.test(s);

/** `:cmd[label]`: the label is the command. */
/** A label's text; raw HTML inside it is dropped, as everywhere else. */
const labelOf = (d: Directive) => toString(d, { includeHtml: false }).trim();

function cmd(d: Directive): boolean {
  const label = labelOf(d);
  if (d.type !== "textDirective" || !only(attrs(d), [])) return false;
  if (!oneLine(label, CMD_MAX)) return false;
  d.data = {
    hName: KOS_CMD,
    hProperties: { cmd: label },
    hChildren: [{ type: "text", value: label }],
  };
  return true;
}

/** `:alba[phrase]{coat=black|tabby say="…"}`. */
function alba(d: Directive): boolean {
  const a = attrs(d);
  const label = labelOf(d);
  const coat = COATS.find((c) => c === a.coat);
  if (d.type !== "textDirective" || !coat || !only(a, ["coat", "say"])) {
    return false;
  }
  if (!oneLine(label, ALBA_TEXT_MAX)) return false;
  if (a.say !== undefined && !oneLine(a.say.trim(), SAY_MAX)) return false;
  d.data = {
    hName: KOS_ALBA,
    hProperties: a.say ? { coat, say: a.say.trim() } : { coat },
    hChildren: [{ type: "text", value: label }],
  };
  return true;
}

/** `:::chart{caption}` around exactly one table. */
function chart(d: Directive): boolean {
  const a = attrs(d);
  if (d.type !== "containerDirective" || !only(a, ["caption"])) return false;
  if (a.caption !== undefined && !oneLine(a.caption.trim(), CAPTION_MAX)) {
    return false;
  }
  const body = d.children.filter(
    (c) => !(c.type === "paragraph" && c.data?.directiveLabel),
  );
  if (body.length !== 1 || body[0]?.type !== "table") return false;
  d.children = body;
  d.data = {
    hName: KOS_CHART,
    hProperties: a.caption ? { caption: a.caption.trim() } : {},
  };
  return true;
}

/** `:::pick` around one list: an item's first paragraph opens the rest. */
function pick(d: Directive): boolean {
  if (d.type !== "containerDirective" || !only(attrs(d), [])) return false;
  const list = d.children[0];
  if (d.children.length !== 1 || list?.type !== "list") return false;
  const ok = list.children.every(
    (i) => i.children.length > 1 && i.children[0]?.type === "paragraph",
  );
  if (!ok) return false;
  list.spread = true;
  for (const item of list.children) {
    const [choice, ...answer] = item.children;
    if (choice?.type !== "paragraph") continue;
    choice.data = { hName: "summary" };
    item.spread = true;
    item.children = [
      {
        type: "blockquote",
        data: { hName: "details" },
        children: [choice, ...answer],
      },
    ];
  }
  d.data = { hName: KOS_PICK };
  return true;
}

/** `:::without-ai{work=…}` around text, or `::without-ai` alone. */
function withoutAi(d: Directive): boolean {
  const a = attrs(d);
  const one = d.type === "containerDirective";
  if (d.type === "textDirective" || !only(a, one ? ["work"] : [])) return false;
  if (one ? !isWorkId(a.work) || !d.children.length : d.children.length) {
    return false;
  }
  d.data = { hName: KOS_WITHOUT_AI, hProperties: one ? { work: a.work } : {} };
  return true;
}

const KNOWN = new Map<string, (d: Directive) => boolean>([
  ["cmd", cmd],
  ["alba", alba],
  ["chart", chart],
  ["pick", pick],
  ["without-ai", withoutAi],
  ["play", play],
]);

/** The markdown exactly as written (`position` offsets into the file). */
function sourceOf(n: RootContent, file: string): string {
  const start = n.position?.start.offset;
  const end = n.position?.end.offset;
  return start !== undefined && end !== undefined
    ? file.slice(start, end)
    : toString(n);
}

const text = (value: string): Text => ({ type: "text", value });
const paragraph = (value: string): Paragraph => ({
  type: "paragraph",
  children: [text(value)],
});

/** What an unsupported node becomes: its own source, as plain text. */
function plain(n: RootContent, file: string): RootContent {
  const value = sourceOf(n, file);
  return n.type === "textDirective" || n.type === "footnoteReference"
    ? (text(value) satisfies PhrasingContent)
    : paragraph(value);
}

/**
 * remark plugin: known directives → `kos-*` elements, everything else that
 * the site does not render (unknown directives, footnotes) → plain text,
 * and `#` headings → `##` (the page's title is its only h1).
 */
export const remarkKazeDirectives: Plugin<[], Root> = function () {
  return (tree: Root, file: { value: unknown }) => {
    const src = String(file.value);
    visit(tree, (node, index, parent) => {
      if (node.type === "heading" && node.depth === 1) node.depth = 2;
      const unsupported =
        isDirective(node) ||
        node.type === "footnoteReference" ||
        node.type === "footnoteDefinition";
      if (!unsupported || !parent || index === undefined) return;
      if (isDirective(node) && KNOWN.get(node.name)?.(node)) return;
      (parent.children as RootContent[])[index] = plain(node, src);
      return [SKIP, index + 1];
    });
  };
};
