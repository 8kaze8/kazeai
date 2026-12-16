/**
 * The Ad Forge's generative ad engine (ad.js): pick a product, a hook and a
 * format, and code draws the creative. Everything is a canvas. Tags are read
 * back from the finished layout, so they are always true.
 *
 * Ported as-is: the seeded spec, the layout plan, the dithered backdrops,
 * the pixel products, Alba posing as talent (the real renderer), the
 * auto-sized headline, the contrast rule and the tag read-back. The words
 * (product names, headlines, tag labels) are injected as `AdVocab`, from
 * the `adforge.copy` content block.
 */
import { BAYER4, clamp, easeOutCubic, hexToRgb, lerp } from "@/engine/math";
import { createRng } from "@/engine/rng";
import type { Block } from "@/content/blocks";
import { fill } from "@/content/fill";
import { formatDecimal } from "@/lib/format";
import { renderAlbaStill } from "@/features/alba/engine/still";

/** The words an ad and its tags are made of (`adforge.copy`). */
export type AdVocab = Pick<
  Block<"adforge.copy">,
  | "products"
  | "hooks"
  | "palettes"
  | "layouts"
  | "backdrops"
  | "poses"
  | "tags"
  | "wordsValue"
  | "talentValue"
  | "contrastValue"
>;

export const PRODUCTS = ["laser", "yarn", "bowl", "box"] as const;
export type ProductKey = (typeof PRODUCTS)[number];
export const HOOKS = ["question", "secret", "proof", "offer"] as const;
export type HookKey = (typeof HOOKS)[number];
export const LAYOUTS = ["loud", "still", "star"] as const;
export type LayoutKey = (typeof LAYOUTS)[number];
export const BACKDROPS = ["rays", "checks", "moon", "stripes", "dots"] as const;
export type BackdropKey = (typeof BACKDROPS)[number];
export const AD_POSES = [
  "sit",
  "stand",
  "loaf",
  "stalk",
  "angry",
  "air",
] as const;
export type AdPose = (typeof AD_POSES)[number];

/** Palettes, in ad.js order (names come from the vocabulary). */
export const PALETTES = [
  { bg: "#8ff0e6", alt: "#5cd3cb", ink: "#06201f", pop: "#ff6a58" },
  { bg: "#12302f", alt: "#1c4947", ink: "#f1fffb", pop: "#ffc061" },
  { bg: "#ff7a66", alt: "#ff9c86", ink: "#260602", pop: "#fff3d6" },
  { bg: "#ffc95e", alt: "#ffdc8f", ink: "#241500", pop: "#12807a" },
  { bg: "#c3a8ff", alt: "#d9c8ff", ink: "#1a0b3c", pop: "#ff6a58" },
  { bg: "#8be8a8", alt: "#b4f4c5", ink: "#062411", pop: "#7a4be0" },
] as const;

/** Formats in art pixels (`F`). */
export const FORMATS = {
  "9:16": [135, 240],
  "4:5": [135, 169],
  "1:1": [135, 135],
  "16:9": [240, 135],
} as const satisfies Record<string, readonly [number, number]>;
export type AdFormat = keyof typeof FORMATS;

export interface AdSpec {
  seed: number;
  product: ProductKey;
  hook: HookKey;
  /** Index into PALETTES. */
  pal: number;
  layout: LayoutKey;
  bg: BackdropKey;
  pose: AdPose;
}

/**
 * A spec from a seed (`spec()`): every pick is drawn in ad.js order, even
 * the ones `o` overrides, so a seed always means the same ad.
 */
export function adSpec(
  o: Partial<AdSpec> = {},
  rnd: () => number = Math.random,
): AdSpec {
  const seed = o.seed ?? (rnd() * 1e9) | 0;
  const r = createRng(seed);
  const pk = <T>(a: readonly T[]): T => a[(r() * a.length) | 0] as T;
  const base: AdSpec = {
    seed,
    product: pk(PRODUCTS),
    hook: pk(HOOKS),
    pal: (r() * PALETTES.length) | 0,
    layout: pk(LAYOUTS),
    bg: pk(BACKDROPS),
    pose: pk(AD_POSES),
  };
  return { ...base, ...o, seed };
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AdPlan {
  w: number;
  h: number;
  head: Box;
  prod: { cx: number; cy: number; s: number };
  cat: { cx: number; by: number; k: number };
  cta: Box;
}

/** A tall (9:16) frame: TikTok and Reels cover its edges with their UI. */
const isTall = (w: number, h: number) => h / w > 1.7;

/**
 * Where the headline and the CTA may go (C-09): 6 px inside the edges, and
 * on a tall frame out of the platform UI (the top 14 %, the bottom 20 %
 * and the right 12 %, where captions and buttons sit).
 */
export function adZone(w: number, h: number): Box {
  if (!isTall(w, h)) return { x: 6, y: 6, w: w - 12, h: h - 12 };
  const y = Math.ceil(h * 0.14);
  return { x: 6, y, w: Math.floor(w * 0.88) - 6, h: Math.floor(h * 0.8) - y };
}

/** Layout in art pixels for any format: ad.js `plan`, then the tall frame
 *  pulls the headline and the CTA into its safe zone (C-09). */
export function adPlan(s: AdSpec, fmt: AdFormat): AdPlan {
  const p = basePlan(s, fmt);
  if (!isTall(p.w, p.h)) return p;
  const z = adZone(p.w, p.h);
  const y = Math.max(p.head.y, z.y);
  return {
    ...p,
    head: {
      ...p.head,
      y,
      w: Math.min(p.head.w, z.x + z.w - p.head.x),
      h: p.head.h - Math.max(0, y - p.head.y),
    },
    cta: { ...p.cta, y: z.y + z.h - p.cta.h - 2 },
  };
}

function basePlan(s: AdSpec, fmt: AdFormat): AdPlan {
  const [w, h] = FORMATS[fmt];
  const m = 10;
  const wide = w > h;
  const sq = w === h;
  if (wide)
    return {
      w,
      h,
      head: { x: m, y: 14, w: 108, h: 74 },
      prod: { cx: 148, cy: 46, s: s.layout === "still" ? 62 : 46 },
      cat: { cx: 188, by: h - 9, k: s.layout === "star" ? 0.95 : 0.8 },
      cta: { x: m, y: h - 30, w: 64, h: 18 },
    };
  const t = sq ? 0.36 : h < 200 ? 0.4 : 0.36;
  const H = h * t;
  const cta = { x: m, y: h - 27, w: 50, h: 17 };
  if (s.layout === "still")
    return {
      w,
      h,
      prod: {
        cx: w * 0.5,
        cy: h * (sq ? 0.27 : 0.25),
        s: sq ? 60 : h < 200 ? 76 : 96,
      },
      head: {
        x: m,
        y: h * (sq ? 0.5 : 0.49),
        w: sq ? 70 : w - m * 2,
        h: sq ? 40 : h * 0.2,
      },
      cat: { cx: w * 0.71, by: h - 8, k: sq ? 0.6 : h < 200 ? 0.62 : 0.85 },
      cta,
    };
  if (s.layout === "star")
    return {
      w,
      h,
      head: { x: m, y: m + 2, w: w - m * 2, h: h * (sq ? 0.3 : 0.25) },
      cat: { cx: w * 0.62, by: h - 8, k: sq ? 0.86 : h < 200 ? 1.05 : 1.3 },
      prod: { cx: w * 0.2, cy: h * (sq ? 0.6 : 0.56), s: sq ? 30 : 40 },
      cta,
    };
  return {
    w,
    h,
    head: { x: m, y: m + 4, w: w - m * 2, h: H },
    prod: {
      cx: w * 0.24,
      cy: h * (sq ? 0.63 : 0.62),
      s: sq ? 38 : h < 200 ? 50 : 60,
    },
    cat: { cx: w * 0.69, by: h - 8, k: sq ? 0.66 : h < 200 ? 0.76 : 1 },
    cta,
  };
}

/** WCAG relative luminance of `#rrggbb`. */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two colours. */
export function contrast(a: string, b: string): number {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** The contrast check passes at 4.5 : 1 (P-AD-10). */
export const CONTRAST_MIN = 4.5;

/** Word wrap by measured width (`wrap`). */
export function wrapText(
  measure: (s: string) => number,
  text: string,
  w: number,
): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (measure(next) > w && line) {
      out.push(line);
      line = word;
    } else line = next;
  }
  out.push(line);
  return out;
}

/** Two boxes overlap (touching edges do not). */
export function boxesHit(a: Box, b: Box): boolean {
  return (
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
  );
}

const inside = (b: Box, z: Box) =>
  b.x >= z.x && b.y >= z.y && b.x + b.w <= z.x + z.w && b.y + b.h <= z.y + z.h;

/**
 * The safe area check (P-AD-10, C-08/C-09): the headline and the CTA sit in
 * the zone (`adZone`), and nothing covers the headline: not the brand line,
 * not the CTA, not the cat.
 */
export function safeArea(
  info: Pick<AdInfo, "w" | "h" | "head" | "cta" | "brand" | "cat">,
): boolean {
  const z = adZone(info.w, info.h);
  if (!inside(info.head, z) || !inside(info.cta, z)) return false;
  const over = [info.brand, info.cta, info.cat];
  return !over.some((b) => b && boxesHit(info.head, b));
}

/** The smallest headline size worth printing, in art px. */
export const HEAD_MIN_FS = 10;
/** Line height of the headline, in font sizes. */
const LEADING = 0.76;

export interface HeadFit {
  fs: number;
  lines: string[];
  box: Box;
  /** It fits its box and the zone and touches nothing in `avoid`. */
  ok: boolean;
}

/**
 * The headline's largest size that fits (`draw`'s fit loop, C-08): it wraps
 * to the plan's box, or to the room left of whatever stands in its way, and
 * shrinks until it is inside the zone and clear of every box in `avoid`.
 */
export function fitHeadline(o: {
  txt: string;
  head: Box;
  zone: Box;
  avoid: ReadonlyArray<Box | null>;
  measure: (t: string, fs: number) => number;
}): HeadFit {
  const { head, zone } = o;
  const avoid = o.avoid.filter((b): b is Box => !!b);
  const full = Math.min(head.w, zone.x + zone.w - head.x);
  // Narrower columns: up to the left edge of a box that stands in the way.
  const widths = [
    full,
    ...avoid
      .map((b) => b.x - 2 - head.x)
      .filter((v) => v >= 32 && v < full)
      .sort((a, b) => b - a),
  ];
  let last: HeadFit | null = null;
  for (let fs = 60; fs >= HEAD_MIN_FS; fs--) {
    const m = (t: string) => o.measure(t, fs);
    for (const W of widths) {
      const lines = wrapText(m, o.txt, W);
      const box: Box = {
        x: head.x,
        y: head.y,
        w: Math.max(...lines.map(m)),
        h: lines.length * fs * LEADING,
      };
      const ok =
        box.w <= W &&
        box.h <= head.h &&
        inside(box, zone) &&
        !avoid.some((b) => boxesHit(box, b));
      if (ok) return { fs, lines, box, ok };
      if (W === full) last = { fs, lines, box, ok };
    }
  }
  // Nothing fits: the smallest size, flagged (the caller re-picks).
  return last ?? { fs: HEAD_MIN_FS, lines: [o.txt], box: head, ok: false };
}

/* ── products, drawn as shapes on a 64 grid and hardened to pixels ── */

const prods = new Map<string, HTMLCanvasElement>();

/** A product's pixel art at `n` px (`prod`). Cached. */
export function productArt(id: ProductKey, size: number): HTMLCanvasElement {
  const n = Math.max(12, Math.round(size));
  const key = id + n;
  const hit = prods.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const x = c.getContext("2d");
  if (!x) throw new Error("2D canvas context unavailable");
  x.scale(n / 64, n / 64);
  x.lineJoin = "round";
  const e = (a: number, b: number, r: number, s: number, f: string, ro = 0) => {
    x.fillStyle = f;
    x.beginPath();
    x.ellipse(a, b, r, s, ro, 0, 7);
    x.fill();
  };
  const r = (a: number, b: number, w: number, h: number, f: string) => {
    x.fillStyle = f;
    x.fillRect(a, b, w, h);
  };
  const poly = (p: ReadonlyArray<readonly [number, number]>, f: string) => {
    x.fillStyle = f;
    x.beginPath();
    p.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])));
    x.closePath();
    x.fill();
    x.strokeStyle = "#05090a";
    x.lineWidth = 2.4;
    x.stroke();
  };
  if (id === "laser") {
    x.save();
    x.translate(40, 40);
    x.rotate(0.72);
    r(-26, -9, 44, 18, "#05090a");
    r(-24, -7, 40, 14, "#25a9a3");
    r(-24, -7, 40, 5, "#8ff6ec");
    r(6, -9, 5, 18, "#05090a");
    r(-32, -6, 8, 12, "#05090a");
    r(-30, -4, 6, 8, "#c8d6d4");
    e(-6, -1, 4, 4, "#ff6a58");
    x.restore();
    e(11, 12, 11, 11, "#ff6a5855");
    e(11, 12, 7, 7, "#ff5a4a");
    e(11, 12, 3, 3, "#ffffff");
  }
  if (id === "yarn") {
    e(32, 30, 25, 25, "#05090a");
    e(32, 30, 22.6, 22.6, "#bda0ff");
    x.save();
    x.beginPath();
    x.arc(32, 30, 22.6, 0, 7);
    x.clip();
    x.lineWidth = 3;
    x.strokeStyle = "#6f4fc0";
    for (let i = 0; i < 5; i++) {
      x.beginPath();
      x.arc(i * 10 - 14, 30, 36, -0.9, 0.9);
      x.stroke();
    }
    x.strokeStyle = "#eee5ff";
    for (let i = 0; i < 3; i++) {
      x.beginPath();
      x.arc(32, i * 12 + 32, 30, -2.4, -0.8);
      x.stroke();
    }
    x.restore();
    x.strokeStyle = "#bda0ff";
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(48, 47);
    x.bezierCurveTo(58, 58, 40, 62, 60, 61);
    x.stroke();
  }
  if (id === "bowl") {
    const kib: ReadonlyArray<readonly [number, number]> = [
      [20, 22],
      [30, 16],
      [40, 20],
      [26, 27],
      [36, 27],
      [46, 26],
      [16, 28],
    ];
    kib.forEach(([a, b], i) => {
      e(a, b, 6.6, 5.4, "#05090a");
      e(a, b, 5, 3.9, i % 2 ? "#a5682f" : "#d09a56");
    });
    poly(
      [
        [6, 32],
        [58, 32],
        [52, 54],
        [12, 54],
      ],
      "#25a9a3",
    );
    r(3, 29, 58, 7, "#05090a");
    r(5, 31, 54, 3, "#8ff6ec");
    e(32, 45, 5, 4, "#eafffb");
    (
      [
        [26, 39],
        [32, 37.6],
        [38, 39],
      ] as const
    ).forEach((q) => e(q[0], q[1], 2, 2, "#eafffb"));
  }
  if (id === "box") {
    poly(
      [
        [8, 26],
        [32, 32],
        [32, 60],
        [8, 52],
      ],
      "#b98749",
    );
    poly(
      [
        [56, 26],
        [32, 32],
        [32, 60],
        [56, 52],
      ],
      "#96682f",
    );
    poly(
      [
        [8, 26],
        [32, 20],
        [56, 26],
        [32, 32],
      ],
      "#2c1a0a",
    );
    poly(
      [
        [8, 26],
        [32, 20],
        [26, 9],
        [1, 16],
      ],
      "#dcae70",
    );
    poly(
      [
        [56, 26],
        [32, 20],
        [38, 9],
        [63, 16],
      ],
      "#cb9a5a",
    );
    e(44, 45, 3.4, 3, "#2c1a0a");
    e(40, 40, 1.6, 1.6, "#2c1a0a");
    e(44, 38.6, 1.6, 1.6, "#2c1a0a");
    e(48, 40, 1.6, 1.6, "#2c1a0a");
  }
  const im = x.getImageData(0, 0, n, n);
  for (let i = 3; i < im.data.length; i += 4) {
    const a = im.data[i] ?? 0;
    im.data[i] = a > 110 ? 255 : a > 40 ? 110 : 0;
  }
  x.putImageData(im, 0, 0);
  prods.set(key, c);
  return c;
}

/* ── the ad ── */

/** How much of each layer is there, 0 to 1 (the pipeline's steps). */
export interface AdSteps {
  bg: number;
  prod: number;
  cat: number;
  copy: number;
  cta: number;
}

export const FULL: Readonly<AdSteps> = {
  bg: 1,
  prod: 1,
  cat: 1,
  copy: 1,
  cta: 1,
};
export const EMPTY: Readonly<AdSteps> = {
  bg: 0,
  prod: 0,
  cat: 0,
  copy: 0,
  cta: 0,
};

/** What the finished layout says about itself (for tags and checks). */
export interface AdInfo {
  w: number;
  h: number;
  /** The layout that was drawn: the spec's, or another one when the
   *  headline could not stay clear in it (C-08). */
  layout: LayoutKey;
  /** The headline that was drawn. */
  txt: string;
  head: Box;
  prod: Box;
  cat: Box | null;
  cta: Box;
  /** The product name above the CTA. */
  brand: Box;
  /** Headline ink vs background. */
  contrast: number;
}

export const AD_FONT = '"Jersey 10",monospace';

/**
 * Makes sure the ad font (with the subsets these words need: Turkish lives
 * in latin-ext) is loaded before a canvas draws with it.
 */
export async function loadAdFont(texts: readonly string[] = []): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    await document.fonts.load(`20px ${AD_FONT}`, texts.join(" ") || "A");
  } catch {
    // Drawing with the fallback is better than not drawing.
  }
}

/** Where a cat of this size stands in a plan (`draw`'s placement). */
export function catBoxIn(
  s: AdSpec,
  p: AdPlan,
  c: { w: number; h: number },
): Box {
  let X = Math.round(p.cat.cx - c.w / 2);
  X = Math.max(X, 3);
  if (c.w > c.h * 1.1) X = p.w - c.w - 4;
  X = Math.min(X, p.w - c.w - 3);
  const y = Math.round(
    p.cat.by - c.h - (s.pose === "air" && s.layout === "star" ? 10 : 0),
  );
  return { x: X, y, w: c.w, h: c.h };
}

function placeCat(s: AdSpec, p: AdPlan) {
  const c = renderAlbaStill({ pose: s.pose, scale: p.cat.k });
  return { still: c, box: catBoxIn(s, p, c) };
}

/** An ad's geometry, decided before anything is drawn. */
export interface AdLayout {
  /** The spec, with the layout that was chosen. */
  s: AdSpec;
  p: AdPlan;
  cat: Box;
  cta: Box;
  brand: Box;
  fit: HeadFit;
}

/**
 * The layout an ad is drawn in (C-08): the spec's own when its headline
 * fits clear of the brand line, the CTA and the cat; otherwise the next
 * layout where it does. Pure: text widths and the cat's box are injected.
 */
export function layoutAd(
  s: AdSpec,
  fmt: AdFormat,
  vocab: AdVocab,
  measure: (t: string, fs: number) => number,
  catBox: (s: AdSpec, p: AdPlan) => Box,
): AdLayout {
  const pr = vocab.products[s.product];
  const txt = pr.copy[s.hook];
  let pick: AdLayout | null = null;
  for (const layout of [s.layout, ...LAYOUTS.filter((l) => l !== s.layout)]) {
    const sl: AdSpec = { ...s, layout };
    const p = adPlan(sl, fmt);
    const cat = catBox(sl, p);
    const cta = { ...p.cta, w: Math.ceil(measure(pr.cta, 13)) + 14 };
    // 9 px text on a baseline 4 px above the CTA, with its 2.4 px stroke
    const brand: Box = {
      x: cta.x - 1,
      y: cta.y - 13,
      w: Math.ceil(measure(pr.name, 9)) + 2,
      h: 11,
    };
    const fit = fitHeadline({
      txt,
      head: p.head,
      zone: adZone(p.w, p.h),
      avoid: [brand, cta, cat],
      measure,
    });
    const r: AdLayout = { s: sl, p, cat, cta, brand, fit };
    if (!pick || (fit.ok && !pick.fit.ok)) pick = r;
    if (fit.ok) break;
  }
  if (!pick) throw new Error("no ad layout");
  return pick;
}

type Resolved = AdLayout & { still: ReturnType<typeof placeCat>["still"] };
const resolved = new Map<string, Resolved>();

/** `layoutAd` with the real font and the real cat. Cached: the forge
 *  redraws the same ad every frame. */
function resolveLayout(
  s: AdSpec,
  fmt: AdFormat,
  vocab: AdVocab,
  x: CanvasRenderingContext2D,
): Resolved {
  const measure = (t: string, fs: number) => {
    x.font = `${fs}px ${AD_FONT}`;
    return x.measureText(t).width;
  };
  const pr = vocab.products[s.product];
  // The metrics are part of the key: the fallback font measures otherwise.
  const key = [
    JSON.stringify(s),
    fmt,
    pr.copy[s.hook],
    pr.cta,
    pr.name,
    measure("Ag 3?", 20),
  ].join("|");
  const hit = resolved.get(key);
  if (hit) return hit;
  const L = layoutAd(s, fmt, vocab, measure, (sl, p) => placeCat(sl, p).box);
  const r: Resolved = { ...L, still: placeCat(L.s, L.p).still };
  if (resolved.size > 64) resolved.clear();
  resolved.set(key, r);
  return r;
}

/** Draws an ad on `cv` at `S` screen px per art px (`draw`). */
export function drawAd(
  cv: HTMLCanvasElement,
  spec: AdSpec,
  fmt: AdFormat,
  S: number,
  vocab: AdVocab,
  st: Readonly<AdSteps> = FULL,
): AdInfo {
  const x = cv.getContext("2d");
  if (!x) throw new Error("2D canvas context unavailable");
  const L = resolveLayout(spec, fmt, vocab, x);
  const { s, p } = L;
  const { w, h } = p;
  const pal = PALETTES[s.pal] ?? PALETTES[0];
  const pr = vocab.products[s.product];
  const r = createRng(s.seed);
  if (cv.width !== w * S || cv.height !== h * S) {
    cv.width = w * S;
    cv.height = h * S;
  }
  const a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  const g = a.getContext("2d");
  if (!g) throw new Error("2D canvas context unavailable");
  g.fillStyle = "#0a1717";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#173232";
  for (let y = 0; y < h; y += 9)
    for (let X = 0; X < w; X += 9) g.fillRect(X, y, 1, 1);
  if (st.bg > 0) {
    const im = g.getImageData(0, 0, w, h);
    const d = im.data;
    const b0 = hexToRgb(pal.bg);
    const b1 = hexToRgb(pal.alt);
    const cx = p.cat.cx;
    const cy = h * 0.6;
    const n = 10 + ((r() * 8) | 0);
    const ph = r() * 6;
    for (let y = 0; y < h; y++)
      for (let X = 0; X < w; X++) {
        const b = BAYER4[(y & 3) * 4 + (X & 3)] ?? 0;
        if (st.bg < 1 && st.bg * 1.4 - (1 - y / h) * 0.4 < b) continue;
        let v = 0;
        const dx = X - cx;
        const dy = y - cy;
        const rr = Math.hypot(dx, dy);
        if (s.bg === "rays")
          v =
            (((Math.atan2(dy, dx) + ph + 9) / (Math.PI * 2)) * n) % 1 < 0.5
              ? clamp(rr / (h * 0.5) + 0.15, 0, 1)
              : 0;
        if (s.bg === "checks")
          v =
            (((X / 15) | 0) + ((y / 15) | 0)) % 2
              ? clamp((y / h) * 1.1, 0, 1)
              : 0;
        if (s.bg === "moon") v = rr < h * 0.34 ? 0.95 : rr < h * 0.5 ? 0.4 : 0;
        if (s.bg === "stripes")
          v = (((X + y) / 11) | 0) % 2 ? clamp(1.1 - y / h, 0, 1) : 0;
        if (s.bg === "dots")
          v =
            Math.hypot((X % 13) - 6, (y % 13) - 6) < 1.5 + (y / h) * 4.5
              ? 1
              : 0;
        const q = v > b ? b1 : b0;
        const i = (y * w + X) * 4;
        d[i] = q[0];
        d[i + 1] = q[1];
        d[i + 2] = q[2];
      }
    g.putImageData(im, 0, 0);
  }
  if (st.prod > 0) {
    const i = productArt(s.product, p.prod.s);
    const e = easeOutCubic(st.prod);
    const sz = i.width;
    g.drawImage(
      i,
      Math.round(p.prod.cx - sz / 2),
      Math.round(lerp(-sz, p.prod.cy - sz / 2, e) - Math.sin(e * Math.PI) * 4),
    );
  }
  let cb: Box | null = null;
  if (st.cat > 0) {
    const c = L.still;
    const e = easeOutCubic(st.cat);
    const { x: X, y } = L.cat;
    cb = L.cat;
    g.save();
    g.translate(Math.round(lerp(w - X + 8, 0, e)), 0);
    // long poses face right, so only a tail ever hides behind the button
    if (c.w > c.h * 1.1)
      g.drawImage(c.canvas, c.x, c.y, c.w, c.h, X, y, c.w, c.h);
    else {
      g.translate(X + c.w, 0);
      g.scale(-1, 1);
      g.drawImage(c.canvas, c.x, c.y, c.w, c.h, 0, y, c.w, c.h);
    }
    g.restore();
  }
  x.imageSmoothingEnabled = false;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.drawImage(a, 0, 0, w * S, h * S);
  x.setTransform(S, 0, 0, S, 0, 0);
  // headline: the largest size that fits clear of everything (C-08)
  const txt = pr.copy[s.hook];
  const { fs, lines, box: hb } = L.fit;
  x.textBaseline = "alphabetic";
  x.font = `${fs}px ${AD_FONT}`;
  if (st.copy > 0) {
    let n = Math.ceil(txt.length * clamp(st.copy, 0, 1));
    lines.forEach((l, i) => {
      const k = l.slice(0, Math.max(0, n));
      n -= l.length + 1;
      if (!k) return;
      const X = p.head.x;
      const y = p.head.y + fs * 0.62 + i * fs * LEADING;
      x.lineWidth = Math.max(2, fs * 0.14);
      x.lineJoin = "round";
      x.strokeStyle = pal.bg;
      x.strokeText(k, X, y);
      x.fillStyle = pal.ink;
      x.fillText(k, X, y);
    });
  }
  const c = { ...L.cta };
  if (st.cta > 0) {
    const e = easeOutCubic(st.cta);
    x.save();
    x.translate(lerp(-c.w - 20, 0, e), 0);
    x.font = `13px ${AD_FONT}`;
    x.fillStyle = pal.ink;
    x.fillRect(c.x, c.y, c.w, c.h);
    x.fillStyle = pal.pop;
    x.fillRect(c.x + 1, c.y + 1, c.w - 2, c.h - 4);
    x.fillStyle = contrast(pal.pop, "#0a0f10") > 6 ? "#0a0f10" : "#ffffff";
    x.textBaseline = "middle";
    x.fillText(pr.cta, c.x + 7, c.y + c.h / 2 - 1);
    x.restore();
    x.font = `9px ${AD_FONT}`;
    x.textBaseline = "alphabetic";
    const ny = c.y - 4;
    x.lineWidth = 2.4;
    x.strokeStyle = pal.bg;
    x.strokeText(pr.name, c.x, ny);
    x.fillStyle = pal.ink;
    x.fillText(pr.name, c.x, ny);
  }
  x.setTransform(1, 0, 0, 1, 0, 0);
  return {
    w,
    h,
    layout: s.layout,
    txt,
    head: hb,
    prod: {
      x: p.prod.cx - p.prod.s / 2,
      y: p.prod.cy - p.prod.s / 2,
      w: p.prod.s,
      h: p.prod.s,
    },
    cat: cb,
    cta: c,
    brand: L.brand,
    contrast: contrast(pal.ink, pal.bg),
  };
}

export interface AdTag {
  /** Tag kind label ("Hook"). */
  k: string;
  /** Its value ("Question"). */
  v: string;
  /** The evidence on the ad, in art px. */
  box: Box | null;
}

/** Creative DNA, read from the finished layout (`tags`). */
export function adTags(
  s: AdSpec,
  info: AdInfo,
  vocab: AdVocab,
  locale = "en",
): AdTag[] {
  const T = vocab.tags;
  const all: Box = { x: 0, y: 0, w: info.w, h: info.h };
  const layoutBox =
    info.layout === "still"
      ? info.prod
      : info.layout === "star"
        ? info.cat
        : info.head;
  return [
    { k: T.hook, v: vocab.hooks[s.hook], box: info.head },
    {
      k: T.words,
      v: fill(vocab.wordsValue, { n: info.txt.split(" ").length }),
      box: info.head,
    },
    { k: T.layout, v: vocab.layouts[info.layout], box: layoutBox },
    { k: T.product, v: vocab.products[s.product].name, box: info.prod },
    { k: T.talent, v: vocab.talentValue, box: info.cat },
    { k: T.pose, v: vocab.poses[s.pose], box: info.cat },
    { k: T.palette, v: vocab.palettes[s.pal] ?? "", box: all },
    { k: T.backdrop, v: vocab.backdrops[s.bg], box: all },
    {
      k: T.contrast,
      v: fill(vocab.contrastValue, {
        ratio: formatDecimal(info.contrast, locale),
      }),
      box: info.head,
    },
    { k: T.button, v: vocab.products[s.product].cta, box: info.cta },
  ];
}

/** Every string an ad can draw (to load the font subsets first). */
export function adTexts(vocab: AdVocab): string[] {
  return Object.values(vocab.products).flatMap((p) => [
    p.name,
    p.cta,
    ...Object.values(p.copy),
  ]);
}
