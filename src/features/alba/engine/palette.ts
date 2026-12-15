/**
 * Pixel-art finish (alba.js `recoat` + the end of `render`): snap every
 * opaque pixel to the nearest palette colour (15-bit LUT cache), then ink a
 * 1-px outline around the silhouette and a 1-px rim (8-neighbour) around the
 * outline, and draw the whiskers in rim colour over non-body pixels.
 */
import { hexToRgb, packRgba, type RGB } from "@/engine/math";
import { COAT_KEYS, EYE, type Coat } from "./coats";

export interface Palette {
  rgb: RGB[];
  /** 15-bit colour → palette index, -1 = not computed yet. */
  lut: Int32Array;
  /** Packed RGBA per palette index. */
  packed: Uint32Array;
}

/** Coat colours, then the eye colours, then white and near-black. */
export function createPalette(coat: Coat): Palette {
  const rgb = [
    ...COAT_KEYS.map((k) => coat[k]),
    EYE.calm,
    EYE.hunt,
    EYE.angry,
    "#ffffff",
    "#05090a",
  ].map(hexToRgb);
  return {
    rgb,
    lut: new Int32Array(32768).fill(-1),
    packed: Uint32Array.from(rgb.map(packRgba)),
  };
}

/** Nearest palette index for an RGB colour (squared distance), cached. */
export function snapIndex(
  pal: Palette,
  r: number,
  g: number,
  b: number,
): number {
  const k = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
  let n = pal.lut[k] ?? -1;
  if (n < 0) {
    let m = 1e9;
    for (let j = 0; j < pal.rgb.length; j++) {
      const e = pal.rgb[j];
      if (!e) continue;
      const d = (e[0] - r) ** 2 + (e[1] - g) ** 2 + (e[2] - b) ** 2;
      if (d < m) {
        m = d;
        n = j;
      }
    }
    pal.lut[k] = n;
  }
  return n;
}

/** Whisker segment in canvas pixels. */
export type Whisker = readonly [number, number, number, number];

/**
 * In-place finish of a W×H RGBA buffer (as Uint32 little-endian pixels).
 * `mask` is scratch of W×H: 1 body, 2 ink, 3 rim, 0 empty.
 */
export function finishPixels(
  px: Uint32Array,
  mask: Uint8Array,
  W: number,
  H: number,
  pal: Palette,
  ink: number,
  rim: number,
  whiskers: readonly Whisker[],
): void {
  for (let i = 0; i < px.length; i++) {
    const v = px[i] ?? 0;
    if (v >>> 24 > 120) {
      const n = snapIndex(pal, v & 255, (v >> 8) & 255, (v >> 16) & 255);
      px[i] = pal.packed[n] ?? 0;
      mask[i] = 1;
    } else {
      px[i] = 0;
      mask[i] = 0;
    }
  }
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (
        !mask[i] &&
        (mask[i - 1] === 1 ||
          mask[i + 1] === 1 ||
          mask[i - W] === 1 ||
          mask[i + W] === 1)
      ) {
        mask[i] = 2;
        px[i] = ink;
      }
    }
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (
        !mask[i] &&
        (mask[i - 1] === 2 ||
          mask[i + 1] === 2 ||
          mask[i - W] === 2 ||
          mask[i + W] === 2 ||
          mask[i - W - 1] === 2 ||
          mask[i - W + 1] === 2 ||
          mask[i + W - 1] === 2 ||
          mask[i + W + 1] === 2)
      ) {
        mask[i] = 3;
        px[i] = rim;
      }
    }
  for (const [x0, y0, x1, y1] of whiskers) {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
    for (let j = 0; j <= n; j++) {
      const x = Math.round(x0 + (x1 - x0) * (j / (n || 1)));
      const y = Math.round(y0 + (y1 - y0) * (j / (n || 1)));
      if (x > 0 && y > 0 && x < W && y < H) {
        const i = y * W + x;
        if (mask[i] !== 1) px[i] = rim;
      }
    }
  }
}
