/**
 * Runs the frozen prototype (docs/v2/prototype) inside a `node:vm` sandbox
 * with just enough DOM to load its scripts, so the seed is built from the
 * prototype's real data structures instead of copied by hand.
 *
 * Three ways to read the prototype:
 *  - `kos`:     the global `KOS` object after every script has run
 *               (links, quests, loot, notes, fortunes, ad vocabulary, …);
 *  - `literal`: evaluates one literal from a script's source in the vm, for
 *               data the prototype keeps in closures (stage lists, quips, …);
 *  - `corpus`:  all prototype text, for proving curated strings verbatim.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";

export const ROOT = path.resolve(import.meta.dirname, "../..");
export const PROTO = path.join(ROOT, "docs/v2/prototype");

/** B's script order (v2-b-wild.html). */
const SCRIPTS = [
  "mordor.js",
  "content.js",
  "os.js",
  "sky.js",
  "alba.js",
  "wm.js",
  "play.js",
  "ad.js",
  "quests2.js",
  "posts.js",
  "lab.js",
  "ascii.js",
  "love.js",
  "terminal.js",
];

export const source = (file: string) =>
  readFileSync(
    path.join(PROTO, file.endsWith(".html") ? file : `kazeos/${file}`),
    "utf8",
  );

/**
 * An object that absorbs any DOM call: every property is another stub,
 * calling it returns a stub, and it converts to "" / 0.
 */
function stub(): unknown {
  const fn = function () {};
  const handler: ProxyHandler<typeof fn> = {
    get(_t, key) {
      if (key === Symbol.toPrimitive)
        return (hint: string) => (hint === "number" ? 0 : "");
      if (key === Symbol.iterator) return function* () {};
      if (key === "then") return undefined;
      if (key === "length") return 0;
      return proxy;
    },
    set: () => true,
    apply: () => proxy,
    construct: () => proxy as object,
    has: () => true,
  };
  const proxy: unknown = new Proxy(fn, handler);
  return proxy;
}

export type Kos = Record<string, unknown>;

export function loadPrototype(): Kos {
  const dom = stub();
  const context: Record<string, unknown> = {
    console,
    Math,
    JSON,
    Date,
    Promise,
    Set,
    Map,
    Symbol,
    Object,
    Array,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    Float32Array,
    Uint8Array,
    Uint8ClampedArray,
    Int16Array,
    Proxy,
    parseFloat,
    parseInt,
    isNaN,
    document: dom,
    location: {
      hash: "",
      href: "https://kazeai.dev/",
      pathname: "/",
      search: "",
    },
    history: dom,
    navigator: dom,
    performance: { now: () => 0 },
    matchMedia: () => ({
      matches: false,
      addEventListener() {},
      addListener() {},
    }),
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    setTimeout: () => 0,
    clearTimeout: () => {},
    setInterval: () => 0,
    clearInterval: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
    getComputedStyle: () => dom,
    innerWidth: 1440,
    innerHeight: 900,
    devicePixelRatio: 1,
    Image: function () {
      return dom;
    },
    Event: function () {
      return dom;
    },
    IntersectionObserver: function () {
      return dom;
    },
    ResizeObserver: function () {
      return dom;
    },
    Node: function () {},
  };
  context.window = context;
  context.self = context;
  context.globalThis = context;
  vm.createContext(context);
  for (const file of SCRIPTS) {
    vm.runInContext(source(file), context, { filename: file });
  }
  const kos = context.KOS;
  if (!kos || typeof kos !== "object")
    throw new Error("prototype did not define KOS");
  return kos as Kos;
}

/**
 * Evaluates the literal that follows `anchor` in `file` (an array, object,
 * string or template-free expression up to its balanced closing bracket).
 */
export function literal(
  file: string,
  anchor: string,
  occurrence = 0,
  globals: Record<string, unknown> = {},
): unknown {
  const src = source(file);
  let at = -1;
  for (let i = 0; i <= occurrence; i++) {
    at = src.indexOf(anchor, at + 1);
    if (at < 0) throw new Error(`${file}: anchor not found: ${anchor}`);
  }
  let i = at + anchor.length;
  while (/\s/.test(src[i] ?? "")) i++;
  const open = src[i];
  const close =
    open === "[" ? "]" : open === "{" ? "}" : open === "(" ? ")" : null;
  if (!close) throw new Error(`${file}: no literal after ${anchor}`);
  let depth = 0;
  let quote: string | null = null;
  let j = i;
  for (; j < src.length; j++) {
    const c = src[j];
    if (quote) {
      if (c === "\\") j++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"' || c === "`") quote = c;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) break;
  }
  const code = src.slice(i, j + 1);
  return vm.runInNewContext(`(${code})`, { ...globals });
}

/** Every string the prototype could show, normalised for comparison. */
export function corpus(extra: string[] = []): string {
  const files = [
    ...SCRIPTS.map((f) => source(f)),
    source("v2-b-wild.html"),
    readFileSync(
      path.join(PROTO, "content/blog/i-hired-an-ai-to-design-my-portfolio.md"),
      "utf8",
    ),
    ...extra,
  ];
  return normalise(files.join("\n"));
}

export const normalise = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\\n/g, "\n")
    .replace(/\\'/g, "'")
    .replace(/\\\\/g, "\\");

/** HTML → visible text, for rendered view templates. */
export const textOf = (html: string) =>
  normalise(
    html
      .replace(/<svg[\s\S]*?<\/svg>/g, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " "),
  );
