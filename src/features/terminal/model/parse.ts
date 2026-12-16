/**
 * The shell's pure parts (terminal.js): reading a command line, syntax
 * highlighting, the slash palette's filter, ghost completion, `open`
 * targets and pipe planning. No DOM here; the engine renders the results.
 */
import { ALIAS, isShowCommand, type CommandDef, type Show } from "./commands";

/** Strips one pair of surrounding quotes (terminal.js `strip`). */
export const stripQuotes = (s: string) => s.replace(/^(["'])(.*)\1$/, "$2");

export interface Parsed {
  /** The first word as typed, lower-cased. */
  a0: string;
  /** The command it resolves to (aliases applied; `s?`/`l?` = typos). */
  a: string;
  /** Everything after the first word, unquoted. */
  rest: string;
  /** `rest`, lower-cased. */
  arg: string;
}

/** The Word Wall's shout, however it is spelled (P-DEC-11). */
export const FUS_RO_DAH = /^fus[\s-]*ro[\s-]*dah!*$/i;
/** `casper`'s other name, with or without the space (P-DEC-14). */
export const DEAR_FRIEND = /^dear[\s-]*friend[.!]*$/i;

/**
 * One command (no pipe). A leading `/` is optional. `s l`, `l s` and `l`
 * are the train; a bare `s` or `l x` is not (P-TCMD-31). `fus ro dah`
 * (any spacing, dashes, a shout mark) is `fusrodah`; `dear friend` is
 * `casper`.
 */
export function parseCommand(line: string): Parsed {
  const s = line.trim().replace(/^\/(?=\S)/, "");
  if (FUS_RO_DAH.test(s))
    return { a0: "fusrodah", a: "fusrodah", rest: "", arg: "" };
  if (DEAR_FRIEND.test(s))
    return { a0: "dearfriend", a: "casper", rest: "", arg: "" };
  const i = s.search(/\s|$/);
  const a0 = s.slice(0, i).toLowerCase();
  const a =
    a0 === "s" && !/^s\s+l$/i.test(s)
      ? "s?"
      : a0 === "l" && !/^l(\s+s)?$/i.test(s)
        ? "l?"
        : (ALIAS[a0] ?? a0);
  const rest = stripQuotes(s.slice(i).trim());
  return { a0, a, rest, arg: rest.toLowerCase() };
}

/** The line without its leading `/` (if a command follows it). */
export const unslash = (line: string) => line.trim().replace(/^\/(?=\S)/, "");

/* ── highlighting ── */

export type TokenKind =
  "op" | "str" | "cmd" | "maybe" | "bad" | "num" | "flag" | "arg" | "space";

export interface Token {
  kind: TokenKind;
  text: string;
}

/** CSS class per token kind (`y-*`), "" for none. */
export const TOKEN_CLASS: Readonly<Record<TokenKind, string>> = {
  op: "y-op",
  str: "y-str",
  cmd: "y-cmd",
  maybe: "",
  bad: "y-bad",
  num: "y-num",
  flag: "y-flag",
  arg: "y-arg",
  space: "",
};

/**
 * terminal.js `hl()`: known command cyan, a prefix of one plain, unknown
 * coral; strings amber, numbers lilac, flags sky, arguments ink; `|` and a
 * leading `/` dim.
 */
export function highlight(
  s: string,
  known: ReadonlySet<string>,
  listed: readonly CommandDef[],
): Token[] {
  const out: Token[] = [];
  let first = true;
  const re = /(\s+)|(\|)|("[^"]*"?|'[^']*'?)|([^\s|"']+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    const [, sp, pipe, str, w] = m;
    if (sp) out.push({ kind: "space", text: sp });
    else if (pipe) {
      first = true;
      out.push({ kind: "op", text: "|" });
    } else if (str) {
      first = false;
      out.push({ kind: "str", text: str });
    } else if (w) {
      if (first) {
        first = false;
        const sl = (w[0] === "/" && w.length > 1) || w === "/" ? "/" : "";
        const n = w.slice(sl.length).toLowerCase();
        const ok = known.has(n);
        const may =
          !n ||
          listed.some((c) => c.name.startsWith(n)) ||
          [...known].some((k) => k.startsWith(n));
        if (sl) out.push({ kind: "op", text: "/" });
        out.push({
          kind: ok ? "cmd" : may ? "maybe" : "bad",
          text: w.slice(sl.length),
        });
      } else
        out.push({
          kind: /^\d+$/.test(w) ? "num" : /^-/.test(w) ? "flag" : "arg",
          text: w,
        });
    }
  }
  return out;
}

/* ── ghost completion ── */

export interface Ghost {
  text: string;
  /** An argument hint (not accepted by Tab/→). */
  hint: boolean;
}

/**
 * terminal.js `paint()`: history first, then command names, only with the
 * caret at the end; after `name ` the argument hint of a command that
 * takes one.
 */
export function ghostFor(
  v: string,
  caretAtEnd: boolean,
  history: readonly string[],
  listed: readonly CommandDef[],
  argHint: (c: CommandDef) => string,
): Ghost {
  let g = "";
  if (v && !v.startsWith("/") && caretAtEnd) {
    const c =
      [...history].reverse().find((h) => h.startsWith(v) && h !== v) ??
      listed
        .map((c) => c.name as string)
        .find((n) => n.startsWith(v.toLowerCase()) && n !== v);
    if (c) g = c.slice(v.length);
  }
  const m = /^\/?(\w+) $/.exec(v);
  const c = m ? listed.find((c) => c.name === m[1] && c.ask) : undefined;
  if (c) return { text: argHint(c), hint: true };
  return { text: g, hint: false };
}

/* ── the slash palette ── */

/** Whether the palette is open for this input (terminal.js `palette()`). */
export function paletteOpen(v: string, listed: readonly CommandDef[]): boolean {
  if (v[0] !== "/" || v.includes("|")) return false;
  if (
    /^\/\S+ /.test(v) &&
    !listed.some(
      (c) =>
        c.name.includes(" ") && c.name.startsWith(v.slice(1).toLowerCase()),
    )
  )
    return false;
  return true;
}

/** Prefix matches, then substring, then description (query > 2). */
export function paletteOptions(
  v: string,
  listed: readonly CommandDef[],
  describe: (c: CommandDef) => string,
): CommandDef[] {
  const q = v.slice(1).toLowerCase();
  if (!q) return [...listed];
  const by = (f: (c: CommandDef) => boolean) => listed.filter(f);
  return [
    ...new Set([
      ...by((c) => c.name.startsWith(q)),
      ...by((c) => c.name.includes(q)),
      ...(q.length > 2 ? by((c) => describe(c).toLowerCase().includes(q)) : []),
    ]),
  ];
}

/* ── open / cd / cat targets ── */

export interface QuestRef {
  id: string;
  name: string;
}

const NAMED: Readonly<Record<string, string>> = {
  quests: "quests",
  about: "about",
  cv: "cv",
  contact: "contact",
  loot: "inventory",
  adforge: "adforge",
  timeline: "archives",
  mordor: "road",
  alba: "alba",
};

/** terminal.js `find()`: a quest id or part of its name, or a named view. */
export function findTarget(
  input: string,
  quests: readonly QuestRef[],
): string | null {
  const n = (input || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!n) return null;
  const q = quests.find(
    (q) =>
      q.id === n ||
      q.name
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")
        .includes(n),
  );
  return q ? q.id : (NAMED[n] ?? null);
}

/* ── pipes ── */

export interface PipeStep {
  /** Command (alias applied). */
  n: string;
  /** Argument, unquoted. */
  a: string;
}

export type PipePlan =
  /** A show, optionally in rainbow colours. */
  | { kind: "show"; name: Show; rainbow: boolean }
  /** Text commands, left to right; `bowed` = ends in lolcat. */
  | { kind: "text"; steps: PipeStep[]; bowed: boolean };

/** terminal.js `pipe()`: split, resolve aliases, peel the final lolcat. */
export function planPipe(line: string): PipePlan {
  const p = line.split("|").map((part) => {
    const s = part.trim().replace(/^\//, "");
    const i = s.search(/\s|$/);
    const n = s.slice(0, i).toLowerCase();
    return { n: ALIAS[n] ?? n, a: stripQuotes(s.slice(i).trim()) };
  });
  const bowed = p[p.length - 1]?.n === "lolcat";
  if (bowed) p.pop();
  const only = p.length === 1 ? p[0] : undefined;
  if (only && isShowCommand(only.n))
    return { kind: "show", name: only.n, rainbow: bowed };
  return { kind: "text", steps: p, bowed };
}

export type PipeResult =
  | { ok: true; text: string; art: boolean }
  | { ok: false; error: "notText" | "dry" | "empty"; cmd: string };

/** A text command: argument and piped-in text → text. */
export type TextCommand = (arg: string, input: string | null) => string;

/** Runs a text pipe through `text` commands (`figlet`/`albasay` = art). */
export function runPipe(
  steps: readonly PipeStep[],
  text: Readonly<Record<string, TextCommand>>,
  known: ReadonlySet<string>,
): PipeResult {
  let t: string | null = null;
  for (const c of steps) {
    if (c.n === "lolcat") continue;
    const f = Object.hasOwn(text, c.n) ? text[c.n] : undefined;
    if (!f)
      return { ok: false, error: known.has(c.n) ? "notText" : "dry", cmd: c.n };
    t = f(c.a, t);
  }
  if (t === null) return { ok: false, error: "empty", cmd: "" };
  return {
    ok: true,
    text: t,
    art: steps.some((c) => c.n === "figlet" || c.n === "albasay"),
  };
}

/** `roll d20 N` / `roll 20 N`: the loaded face, or 0. */
export function loadedRoll(arg: string): number {
  const n = Number((/^d?20 (\d+)$/.exec(arg) ?? [])[1]);
  return n >= 1 && n <= 20 ? n : 0;
}

/** `hackkaze N` (1–20) forces the stealth roll; otherwise 0. */
export function forcedHack(arg: string): number {
  const n = Number(arg);
  return n > 0 && n < 21 ? n | 0 : 0;
}

/** `walk [percent]`: the end point, 0…1 (default `fallback`). */
export function walkTarget(arg: string, fallback: number): number {
  const n = parseFloat(arg);
  return arg === "" || isNaN(n) ? fallback : Math.max(0, Math.min(1, n / 100));
}
