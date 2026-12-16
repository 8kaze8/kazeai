/**
 * The Scrying Pool's pure logic: a pixel pool of W × H logical px in
 * CELL-sized squares, ripples that spread from where it was touched, a 4:5
 * toy ad that rises out of the water, and the 9:16 frame it is outpainted
 * into.
 */

export const W = 420;
export const H = 300;
export const CELL = 6;
export const COLS = W / CELL;
export const ROWS = H / CELL;

/** The toy ad, 4:5. */
export const AD_W = 160;
export const AD_H = 200;

/** The 9:16 outpaint frame and the 4:5 ad inside it (same width). */
export const OUT_W = 144;
export const OUT_H = 256;
export const OUT_AD_H = (OUT_W * 5) / 4;
export const OUT_BAND = (OUT_H - OUT_AD_H) / 2;

/** Water from deep to crest (the quest's sky accent on top). */
export const SHADES = [
  "#081212",
  "#0b1d22",
  "#11303d",
  "#1c4a62",
  "#8fc1ff",
] as const;

/** Per toy ad (cycled): background, photo, ink, accent, ink on accent. */
export const PALETTES = [
  ["#f3e6cf", "#c98b5a", "#2a1a10", "#e0563b", "#fff4e8"],
  ["#1d1b33", "#5f4bb6", "#f4f1ff", "#cdf463", "#1d1b33"],
  ["#e9f6ef", "#7ee6a1", "#0f2a1c", "#0f6b4b", "#e9f6ef"],
] as const;
export type Palette = (typeof PALETTES)[number];

export const paletteOf = (i: number): Palette =>
  PALETTES[i % PALETTES.length] ?? PALETTES[0];

/** A 8 × 8 head-and-shoulders for the ad's photo ("#" skin, "+" shirt). */
export const PERSON = [
  "..####..",
  ".######.",
  ".##..##.",
  ".######.",
  "..####..",
  "...##...",
  ".++++++.",
  "++++++++",
] as const;

export interface Ripple {
  /** Centre in cells. */
  x: number;
  y: number;
  /** Start time, seconds. */
  t0: number;
}

/** Ripples live this long, and at most this many at once. */
export const RIPPLE_LIFE = 2.6;
export const RIPPLE_MAX = 6;
/** Ring speed, cells per second. */
const RING_SPEED = 16;

/** Adds a ripple at logical (x, y), dropping expired and excess ones. */
export function addRipple(
  list: readonly Ripple[],
  x: number,
  y: number,
  t: number,
): Ripple[] {
  const live = list.filter((r) => t - r.t0 < RIPPLE_LIFE);
  live.push({ x: x / CELL, y: y / CELL, t0: t });
  return live.slice(-RIPPLE_MAX);
}

/**
 * The shade (index into SHADES) of cell (cx, cy) at time t: three slow
 * waves for the ambient surface plus a bright ring per ripple.
 */
export function shadeAt(
  cx: number,
  cy: number,
  t: number,
  ripples: readonly Ripple[],
): number {
  let v =
    Math.sin(cx * 0.35 + t * 1.1) +
    Math.sin(cy * 0.5 - t * 0.8) +
    Math.sin((cx + cy) * 0.21 + t * 0.6);
  // v is in [-3, 3]; most cells stay dark
  let ring = 0;
  for (const r of ripples) {
    const age = t - r.t0;
    if (age < 0 || age >= RIPPLE_LIFE) continue;
    const d = Math.hypot(cx - r.x, cy - r.y) - age * RING_SPEED;
    const fade = 1 - age / RIPPLE_LIFE;
    ring = Math.max(ring, Math.exp(-d * d * 0.35) * fade);
  }
  if (ring > 0.55) return 4;
  v += ring * 4;
  if (v > 2.2) return 3;
  if (v > 0.9) return 2;
  if (v > -0.8) return 1;
  return 0;
}

/** The ad's centre for a touch at (x, y), kept fully inside the pool. */
export function adSpot(x: number, y: number): { x: number; y: number } {
  const m = 10;
  const clamp = (v: number, lo: number, hi: number) =>
    Math.max(lo, Math.min(hi, v));
  return {
    x: Math.round(clamp(x, AD_W / 2 + m, W - AD_W / 2 - m)),
    y: Math.round(clamp(y, AD_H / 2 + m, H - AD_H / 2 - m)),
  };
}

/** The next toy ad after `i` (-1: none yet), cycling through `n`. */
export const nextAd = (i: number, n: number) => (n > 0 ? (i + 1) % n : 0);

/**
 * The ad rising at progress p (0 → 1): how far below its spot it still is,
 * how much its rows wobble, and its opacity.
 */
export function riseAt(p: number): {
  dy: number;
  wobble: number;
  alpha: number;
} {
  const q = Math.max(0, Math.min(1, p));
  const e = 1 - (1 - q) ** 3;
  return {
    dy: (1 - e) * 36,
    wobble: (1 - e) * 10,
    alpha: Math.min(1, q * 1.6),
  };
}

/**
 * Lines of `text` no wider than `max` by `measure`, breaking at spaces
 * (a single word wider than `max` keeps its own line).
 */
export function wrap(
  text: string,
  max: number,
  measure: (s: string) => number,
): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next) > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Rows (of `BAND_ROWS` per band) generated at outpaint progress p. Both
 * bands fill from the ad's edge outward.
 */
export const BAND_ROWS = 8;
export const bandRows = (p: number) =>
  Math.round(Math.max(0, Math.min(1, p)) * BAND_ROWS);

/** Totals in the locale's digits: 108,838 / 108.838. */
export const formatCount = (n: number, locale: string) =>
  n.toLocaleString(locale === "tr" ? "tr-TR" : "en-US");
