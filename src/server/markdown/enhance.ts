/**
 * Trusted hast steps that run AFTER the sanitizer. Everything they add is
 * built by code from already-sanitized text, never from markdown markup:
 *
 * - `toc`: the contents list (`##` headings), read before sanitizing so it
 *   uses the same ids;
 * - `sections`: one `<section data-sec>` per chapter (lab.js `markdown()`),
 *   which the reading view watches;
 * - tables: column/row headers (`scope`), the first column as row headers;
 * - links: external ones open in a new tab (P-POST-04); in-page `#x` links
 *   point at the prefixed ids (`#s-x`), as the sanitizer renamed them;
 * - images: only from the site itself or this project's public Storage
 *   (what the CSP's img-src loads); any other becomes its alt text;
 * - directives: their localized labels, and the chart's bars.
 */
import type { Element, ElementContent, Properties, Root } from "hast";
import { toString } from "hast-util-to-string";
import { SKIP, visit } from "unist-util-visit";
import type { ContentLocale } from "@/content/common";
import { KOS_ALBA, KOS_CHART, KOS_CMD } from "./directives";
import { KOS_PLAY, playElement } from "./play";
import { ID_PREFIX } from "./sanitize";

export interface TocEntry {
  /** The heading's (and its section's) id, e.g. `s-the-brief`. */
  id: string;
  title: string;
}

/** Labels the directives need, in the page's language (lab.copy). */
export interface ProseLabels {
  /** Title of a runnable command ("Run it in the terminal"). */
  run: string;
  /** Title of an Alba phrase ("Show Alba"). */
  coat: string;
  chart: {
    /** Group label ("Show sizes as"). */
    label: string;
    table: string;
    bars: string;
    /** Caption above the bars when the directive has none. */
    caption: string;
  };
}

/** The post a command was sent from (terminal: "Back to the post"). */
export interface ProseOrigin {
  href: string;
  title: string;
}

const el = (
  tagName: string,
  properties: Properties,
  children: ElementContent[] = [],
): Element => ({ type: "element", tagName, properties, children });

const txt = (value: string): ElementContent => ({ type: "text", value });

const isEl = (n: unknown, tag?: string): n is Element =>
  typeof n === "object" &&
  n !== null &&
  (n as { type?: unknown }).type === "element" &&
  (tag === undefined || (n as Element).tagName === tag);

/**
 * github-slugger lower-cases "İ" to "i" + a combining dot (U+0307); the
 * Turkish capital means a plain "i" in an id.
 */
export function fixSlugs(tree: Root): void {
  visit(tree, "element", (node) => {
    const id = node.properties.id;
    if (typeof id === "string") node.properties.id = id.replace(/\u0307/g, "");
  });
}

/** The `##` headings at the top level, in order (before sanitizing). */
export function collectToc(tree: Root): TocEntry[] {
  return tree.children
    .filter((n): n is Element => isEl(n, "h2"))
    .flatMap((h) => {
      const id = h.properties.id;
      const title = toString(h).trim();
      return typeof id === "string" && id && title
        ? [{ id: ID_PREFIX + id, title }]
        : [];
    });
}

/**
 * Groups the top level into sections: what comes before the first `##`
 * (if anything), then one section per `##`, its heading focusable for the
 * contents list.
 */
export function sectionize(tree: Root): void {
  const sections: Element[] = [];
  let current: Element | null = null;
  for (const node of tree.children) {
    if (isEl(node, "h2")) {
      const id = node.properties.id;
      node.properties.tabIndex = -1;
      current = el("section", typeof id === "string" ? { dataSec: id } : {});
      sections.push(current);
    } else if (node.type === "text" && !node.value.trim()) {
      continue; // the newlines remark-rehype puts between blocks
    } else if (!current) {
      current = el("section", {});
      sections.push(current);
    }
    if (node.type !== "doctype") current.children.push(node);
  }
  tree.children = sections;
}

/** "1,253 KB" → 1253 (en), "1.253 KB" → 1253 (tr), "+56 KB" → 56. */
export function parseAmount(v: string, locale: ContentLocale): number {
  const digits = v.replace(/[^\d.,]/g, "");
  const [group, decimal] = locale === "tr" ? [".", ","] : [",", "."];
  return Number.parseFloat(digits.split(group).join("").replace(decimal, "."));
}

interface Bar {
  name: string;
  value: string;
  note: string;
  k: number;
  add: boolean;
  at: number;
}

/** The bars for a chart's table (lab.js), or null if a row is no number. */
export function chartBars(table: Element, locale: ContentLocale): Bar[] | null {
  const body = table.children.find((c): c is Element => isEl(c, "tbody"));
  const rows = (body?.children ?? []).filter((r): r is Element =>
    isEl(r, "tr"),
  );
  const bars: Bar[] = [];
  for (const r of rows) {
    const cells = r.children.filter(
      (c): c is Element => isEl(c, "td") || isEl(c, "th"),
    );
    const [a, b, c] = cells.map((x) => toString(x).trim());
    if (a === undefined || b === undefined) return null;
    const k = parseAmount(b, locale);
    if (!(k > 0)) return null;
    bars.push({
      name: a,
      value: b,
      note: c ?? "",
      k,
      add: b[0] === "+",
      at: 0,
    });
  }
  if (bars.length === 0) return null;
  bars.forEach((r, i) => {
    r.at = r.add && i > 0 ? (bars[i - 1]?.k ?? 0) : 0;
  });
  return bars;
}

const pct = (n: number) => `${Number(n.toFixed(3))}%`;

function barsElement(bars: Bar[], caption: string): Element {
  const max = Math.max(...bars.map((r) => r.k + r.at));
  return el("div", { className: ["bars"] }, [
    el("p", {}, [txt(caption)]),
    ...bars.map((r) =>
      el("div", r.note ? { title: r.note } : {}, [
        el("span", {}, [txt(r.name)]),
        el("i", {}, [
          ...(r.at
            ? [el("u", { style: `width:${pct((r.at / max) * 100)}` })]
            : []),
          el("b", { style: `--w:${pct(Math.max(0.4, (r.k / max) * 100))}` }),
        ]),
        el("em", {}, [txt(r.value)]),
      ]),
    ),
  ]);
}

/** Header cells get a scope; the first body column is the row header. */
function tableHeaders(table: Element): void {
  for (const part of table.children) {
    if (!isEl(part, "thead") && !isEl(part, "tbody")) continue;
    for (const row of part.children) {
      if (!isEl(row, "tr")) continue;
      const cells = row.children.filter((c): c is Element => isEl(c));
      if (part.tagName === "thead") {
        for (const c of cells) c.properties.scope = "col";
      } else if (cells[0]) {
        cells[0].tagName = "th";
        cells[0].properties.scope = "row";
      }
    }
  }
}

/** The public Storage URL prefix of the Supabase project at `url`. */
export function storageImagePrefix(url: string): string {
  return `${new URL(url).origin}/storage/v1/object/public/`;
}

/** A stand-in origin for resolving the site's own paths. */
const SELF = "https://self.invalid";

/**
 * Whether an image may load: a path on the site itself (`/…`), or an https
 * URL under one of `prefixes`. Both are judged after the browser's own URL
 * parsing, so `//host`, `/\host` or `..` cannot escape.
 */
export function allowedImage(
  src: string,
  prefixes: readonly string[],
): boolean {
  let url: URL;
  try {
    url = new URL(src, SELF);
  } catch {
    return false;
  }
  if (url.origin === SELF) return src.startsWith("/");
  const at = `${url.origin}${url.pathname}`;
  return url.protocol === "https:" && prefixes.some((p) => at.startsWith(p));
}

/** Everything a sanitized tree gets before it becomes React. */
export function enhance(
  tree: Root,
  o: {
    locale: ContentLocale;
    labels: ProseLabels;
    origin?: ProseOrigin;
    /** Absolute image URL prefixes allowed besides the site's own paths. */
    images?: readonly string[];
  },
): void {
  visit(tree, "element", (node, index, parent) => {
    switch (node.tagName) {
      case "a": {
        const href = node.properties.href;
        // `//host`, `/\host`, `\\host`: browsers resolve all of them off-site.
        if (typeof href === "string" && /^[/\\]{2}/.test(href)) {
          delete node.properties.href;
          return;
        }
        if (typeof href === "string" && /^https?:/i.test(href)) {
          node.properties.target = "_blank";
          node.properties.rel = ["noopener", "noreferrer"];
        } else if (typeof href === "string" && /^#./.test(href)) {
          node.properties.href = `#${ID_PREFIX}${href.slice(1)}`;
        }
        return;
      }
      case "img": {
        const src = node.properties.src;
        if (typeof src !== "string" || !allowedImage(src, o.images ?? [])) {
          if (!parent || index === undefined) return;
          const alt = node.properties.alt;
          parent.children.splice(
            index,
            1,
            ...(typeof alt === "string" && alt ? [txt(alt)] : []),
          );
          return index;
        }
        node.properties.loading = "lazy";
        node.properties.decoding = "async";
        return;
      }
      case "table":
        tableHeaders(node);
        return;
      case KOS_CMD:
        node.properties.title = o.labels.run;
        if (o.origin) {
          node.properties.href = o.origin.href;
          node.properties.origin = o.origin.title;
        }
        return;
      case KOS_PLAY:
        playElement(node, o.locale);
        return;
      case KOS_ALBA:
        node.properties.title = o.labels.coat;
        return;
      case KOS_CHART: {
        const table = node.children.find((c): c is Element => isEl(c, "table"));
        const bars = table ? chartBars(table, o.locale) : null;
        if (!table || !bars) {
          // Not a chart after all: keep the plain table.
          if (parent && index !== undefined) {
            parent.children.splice(index, 1, ...node.children);
            return index;
          }
          return;
        }
        tableHeaders(table);
        const caption = node.properties.caption;
        node.properties = {
          label: o.labels.chart.label,
          table: o.labels.chart.table,
          bars: o.labels.chart.bars,
        };
        node.children = [
          table,
          barsElement(
            bars,
            typeof caption === "string" && caption
              ? caption
              : o.labels.chart.caption,
          ),
        ];
        return SKIP;
      }
      default:
        return;
    }
  });
}
