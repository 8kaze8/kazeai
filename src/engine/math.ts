/** Small numeric helpers shared by every engine (ported from the prototype). */

export const clamp = (v: number, a: number, b: number): number =>
  v < a ? a : v > b ? b : v;

export const lerp = (a: number, b: number, t: number): number =>
  a + (b - a) * t;

/** One degree in radians (`D` in alba.js). */
export const DEG = Math.PI / 180;

/** Uniform random number in [a, b). `rnd` defaults to `Math.random`. */
export const rand = (a: number, b: number, rnd: () => number = Math.random) =>
  a + rnd() * (b - a);

/** Cubic ease-out, clamped to [0, 1] (`ease` in ad.js / die roll). */
export const easeOutCubic = (t: number): number =>
  1 - Math.pow(1 - clamp(t, 0, 1), 3);

/** 4×4 ordered (Bayer) dither thresholds, `(v + .5) / 16`. */
export const BAYER4: readonly number[] = [
  0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5,
].map((v) => (v + 0.5) / 16);

/** Threshold for pixel (x, y) in the 4×4 Bayer matrix. */
export const bayer = (x: number, y: number): number =>
  BAYER4[(y & 3) * 4 + (x & 3)] ?? 0;

export type RGB = readonly [number, number, number];

/** `#rrggbb` → `[r, g, b]` (`hexN` / `hex` in the prototype). */
export const hexToRgb = (h: string): RGB => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];

/** Packs an opaque colour as a little-endian RGBA uint32 (ImageData order). */
export const packRgba = (rgb: RGB): number =>
  ((255 << 24) | (rgb[2] << 16) | (rgb[1] << 8) | rgb[0]) >>> 0;
