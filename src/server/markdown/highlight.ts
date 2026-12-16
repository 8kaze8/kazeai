/**
 * Code highlighting with shiki, on the server only: the output is plain
 * markup with inline colours, so readers get no highlighter JS. The theme
 * is KazeOS's own palette (tokens.css), dark on `--night`.
 */
import type { Element, Root } from "hast";
import { toString } from "hast-util-to-string";
import { createHighlighterCore, type HighlighterCore } from "shiki/core";
import type { ThemeRegistration } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import { SKIP, visit } from "unist-util-visit";

export const kazeosTheme: ThemeRegistration = {
  name: "kazeos",
  type: "dark",
  colors: { "editor.background": "#081212", "editor.foreground": "#dcebe8" },
  settings: [
    { settings: { foreground: "#dcebe8", background: "#081212" } },
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: "#a3c4bf", fontStyle: "italic" },
    },
    {
      scope: ["string", "string.quoted", "markup.inline.raw"],
      settings: { foreground: "#7ee6a1" },
    },
    {
      scope: [
        "constant.numeric",
        "constant.language",
        "constant.character",
        "constant.other",
      ],
      settings: { foreground: "#ffc061" },
    },
    {
      scope: ["keyword", "storage", "storage.type", "storage.modifier"],
      settings: { foreground: "#25f4f4" },
    },
    {
      scope: ["entity.name.function", "support.function"],
      settings: { foreground: "#8fc1ff" },
    },
    {
      scope: [
        "entity.name.type",
        "entity.name.class",
        "support.type",
        "support.class",
      ],
      settings: { foreground: "#bda0ff" },
    },
    { scope: ["entity.name.tag"], settings: { foreground: "#ff9ec4" } },
    {
      scope: ["entity.other.attribute-name", "support.type.property-name"],
      settings: { foreground: "#ffc061" },
    },
    { scope: ["variable.parameter"], settings: { foreground: "#ff9ec4" } },
    { scope: ["markup.inserted"], settings: { foreground: "#7ee6a1" } },
    {
      scope: ["markup.deleted", "invalid"],
      settings: { foreground: "#ff7566" },
    },
    {
      scope: ["markup.heading", "markup.bold"],
      settings: { foreground: "#ffc061", fontStyle: "bold" },
    },
  ],
};

let highlighter: Promise<HighlighterCore> | undefined;

function load(): Promise<HighlighterCore> {
  highlighter ??= createHighlighterCore({
    themes: [kazeosTheme],
    langs: [
      import("shiki/langs/shellscript.mjs"),
      import("shiki/langs/typescript.mjs"),
      import("shiki/langs/tsx.mjs"),
      import("shiki/langs/javascript.mjs"),
      import("shiki/langs/jsx.mjs"),
      import("shiki/langs/json.mjs"),
      import("shiki/langs/css.mjs"),
      import("shiki/langs/html.mjs"),
      import("shiki/langs/markdown.mjs"),
      import("shiki/langs/python.mjs"),
      import("shiki/langs/sql.mjs"),
      import("shiki/langs/yaml.mjs"),
      import("shiki/langs/diff.mjs"),
    ],
    engine: createJavaScriptRegexEngine(),
  });
  return highlighter;
}

const langOf = (code: Element): string | null => {
  const cls = code.properties.className;
  const list = Array.isArray(cls) ? cls : [];
  for (const c of list) {
    if (typeof c === "string" && c.startsWith("language-")) {
      return c.slice("language-".length).toLowerCase();
    }
  }
  return null;
};

/**
 * Trusted step after the sanitizer: every `pre > code` becomes a
 * focusable block (P-A11Y-08); a known language is coloured by shiki.
 */
export async function highlight(tree: Root): Promise<void> {
  const blocks: { pre: Element; code: Element }[] = [];
  visit(tree, "element", (el) => {
    if (el.tagName !== "pre") return;
    const code = el.children.find(
      (c): c is Element => c.type === "element" && c.tagName === "code",
    );
    if (code) blocks.push({ pre: el, code });
    return SKIP;
  });
  if (blocks.length === 0) return;
  const hl = await load();
  const known = new Set(hl.getLoadedLanguages());
  for (const { pre, code } of blocks) {
    pre.properties = { tabIndex: 0 };
    const lang = langOf(code);
    if (!lang || !known.has(lang)) continue;
    const out = hl.codeToHast(toString(code).replace(/\n$/, ""), {
      lang,
      theme: kazeosTheme.name ?? "kazeos",
    });
    const shiki = out.children.find(
      (c): c is Element => c.type === "element" && c.tagName === "pre",
    );
    if (!shiki) continue;
    pre.properties = { className: ["shiki"], tabIndex: 0, dataLang: lang };
    pre.children = shiki.children;
  }
}
