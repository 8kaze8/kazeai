/**
 * Proves the English seed is the prototype's text, verbatim: every English
 * string (split at its `{placeholders}`) must occur in the prototype's
 * sources or rendered views. The few strings that are assembled by code or
 * come from a documented decision are listed in ALLOWED with the reason.
 */
import { corpus, source, textOf } from "./sandbox";

/** Paths (dot-joined, `*` = any array index) allowed to differ, and why. */
export const ALLOWED: Record<string, string> = {
  "blocks.alba.lines.en.classic.doubleClick":
    "parity.md P-DEC-01 (v1 interaction brought back), not in the prototype",
  "blocks.alba.lines.en.classic.angry":
    "parity.md P-DEC-01 (v1 interaction brought back), not in the prototype",
  "blocks.terminal.help.en.missingOne":
    "terminal.js builds it as `${n} command${n>1?'s are':' is'} missing…`",
  "blocks.terminal.help.en.missingMany":
    "terminal.js builds it as `${n} command${n>1?'s are':' is'} missing…`",
  "blocks.love.en.uptime.one":
    "love.js builds it as `uptime: ${n} ${n===1?'day':'days'} together`",
  "blocks.love.en.uptime.other":
    "love.js builds it as `uptime: ${n} ${n===1?'day':'days'} together`",
  "blocks.lab.copy.en.around.previous":
    "lab.js builds `${d<0?'Previous':'Next'} on the pile`",
  "posts.0.translations.en.title":
    "docs/v2/blog is the post's source; title case fixed after the copy audit",
  "posts.0.translations.en.bodyMd":
    "docs/v2/blog is the post's source; US spelling after the copy audit",
  "blocks.adforge.copy.en.backdrops.*":
    "ad.js capitalises the backdrop key for its tag (`s.bg[0].toUpperCase()+…`)",
  "blocks.tour.en.*":
    "Alba's tour and /start (Kaze, 2026-12-19); added after the prototype",
  "blocks.agent.en.*":
    "the agent walkthrough (Kaze, 2026-12-19): /kaze.md, the Kaze skill, the Desk note; added after the prototype",
};

const SKIP_KEYS = new Set([
  "key",
  "slug",
  "url",
  "icon",
  "target",
  "kind",
  "format",
  "port",
  "state",
  "publishedAt",
  "dated",
  "cvPath",
  "coverPath",
  "accent",
  "demoKey",
  "tier",
  "trigger",
  "questKey",
  "status",
]);

const SCRIPTS = [
  "mordor.js",
  "content.js",
  "os.js",
  "alba.js",
  "wm.js",
  "play.js",
  "ad.js",
  "quests2.js",
  "lab.js",
  "ascii.js",
  "love.js",
  "terminal.js",
  "v2-b-wild.html",
];

function allowed(path: string) {
  if (ALLOWED[path]) return true;
  return Object.keys(ALLOWED).some(
    (p) => p.endsWith(".*") && path.startsWith(p.slice(0, -1)),
  );
}

export type Mismatch = { path: string; text: string; fragment: string };

/**
 * A post body with its markdown directives (src/server/markdown) turned
 * back into the prototype's spelling: `:cmd[ls]` was the inline code `ls`,
 * `:alba[text]{…}` was plain text, and `:::chart{…}` … `:::` was a bare
 * table. What is left must match `kazeos/posts.js` like any other string.
 */
export function undirect(md: string): string {
  return md
    .replace(/:cmd\[([^\]\n]+)\]/g, "`$1`")
    .replace(/:alba\[([^\]\n]+)\]\{[^}\n]*\}/g, "$1")
    .replace(/^:::chart(?:\{[^}\n]*\})?\n/gm, "")
    .replace(/^:::\n/gm, "");
}

const POST_BODY = /^posts\.\d+\.translations\.en\.bodyMd$/;

/** Returns every English string that is not in the prototype. */
export function verifyEnglish(
  bundle: unknown,
  renderedViews: string[],
): Mismatch[] {
  const haystack =
    corpus(renderedViews.map(textOf)) +
    "\n" +
    SCRIPTS.map((f) => textOf(source(f))).join("\n");
  const out: Mismatch[] = [];
  const walk = (v: unknown, path: string[], locale: string | null) => {
    if (typeof v === "string") {
      if (locale !== "en") return;
      const p = path.join(".");
      if (allowed(p)) return;
      const text = POST_BODY.test(p) ? undirect(v) : v;
      for (const fragment of text.split(/\{[a-zA-Z0-9]+\}/)) {
        if (fragment.trim() && !haystack.includes(fragment)) {
          out.push({ path: p, text: v, fragment });
          return;
        }
      }
      return;
    }
    if (Array.isArray(v)) {
      v.forEach((x, i) => walk(x, [...path, String(i)], locale));
      return;
    }
    if (v && typeof v === "object") {
      for (const [k, x] of Object.entries(v)) {
        if (SKIP_KEYS.has(k)) continue;
        const loc = k === "en" || k === "tr" ? k : locale;
        walk(x, [...path, k], loc);
      }
    }
  };
  walk(bundle, [], null);
  return out;
}
