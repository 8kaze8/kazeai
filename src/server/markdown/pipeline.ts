/**
 * Markdown → sanitized hast, in this order (plan: "Blog pipeline"):
 *
 *   remark-parse → remark-gfm → remark-directive → our directives
 *   → remark-rehype → rehype-slug → contents (toc) → rehype-sanitize
 *   → trusted steps (sections, tables, links, directive labels, chart bars)
 *   → shiki
 *
 * Raw HTML never gets through: remark-rehype drops it and the sanitizer's
 * allowlist would remove it anyway. Nothing here returns markup strings;
 * `render.tsx` turns the tree into React elements.
 */
import type { Root as HastRoot } from "hast";
import type { Root as MdastRoot } from "mdast";
import rehypeSanitize from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import type { ContentLocale } from "@/content/common";
import { countWords } from "@/features/research/model/reading";
import { remarkKazeDirectives } from "./directives";
import {
  collectToc,
  enhance,
  fixSlugs,
  sectionize,
  type ProseLabels,
  type ProseOrigin,
  type TocEntry,
} from "./enhance";
import { highlight } from "./highlight";
import { sanitizeSchema } from "./sanitize";

export interface ProcessOptions {
  locale: ContentLocale;
  labels: ProseLabels;
  /** The post the text belongs to (for "Back to the post"). */
  origin?: ProseOrigin;
  /**
   * Absolute image URL prefixes allowed besides the site's own paths (the
   * project's public Storage); other images become their alt text.
   */
  images?: readonly string[];
}

export interface Processed {
  tree: HastRoot;
  toc: TocEntry[];
  /** Words in the text (for the reading-time estimate). */
  words: number;
}

const markdown = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkDirective)
  .use(remarkKazeDirectives);

const toHast = unified().use(remarkRehype).use(rehypeSlug);

const sanitize = unified().use(rehypeSanitize, sanitizeSchema);

/** All the words of a document, blocks kept apart. */
function textOf(tree: MdastRoot): string {
  const parts: string[] = [];
  visit(tree, (n) => {
    if (n.type === "text" || n.type === "inlineCode" || n.type === "code") {
      parts.push(n.value);
    }
  });
  return parts.join(" ");
}

export async function processMarkdown(
  source: string,
  o: ProcessOptions,
): Promise<Processed> {
  const file = { value: source };
  const mdast: MdastRoot = await markdown.run(markdown.parse(source), file);
  const words = countWords(textOf(mdast));
  const raw = await toHast.run(mdast);
  fixSlugs(raw);
  const toc = collectToc(raw);
  const tree = await sanitize.run(raw);
  sectionize(tree);
  enhance(tree, o);
  await highlight(tree);
  return { tree, toc, words };
}
