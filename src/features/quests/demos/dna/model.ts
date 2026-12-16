/**
 * Creative DNA toy logic (quests2.js `V.dna.mount`): the evidence box, the
 * heat map's squares and the cost of tagging a library.
 */
import type { Box } from "@/features/ad-forge/engine/ad";

/** Columns and square size of the heat map (`cols=47, S=10`). */
export const HEAT_COLS = 47;
export const HEAT_SIZE = 10;
/** Pointer reach, in squares. */
export const HEAT_REACH = 2.6;
/** Heat left after one frame. */
export const HEAT_DECAY = 0.92;
/** Below this a square is cold (the loop stops). */
export const HEAT_COLD = 0.02;

export const HEAT_PALETTE = [
  "#25f4f4",
  "#1c8f8c",
  "#2f5a57",
  "#bda0ff",
  "#ffc061",
] as const;

/** A square's resting colour (`pal[(i*7+(i*i%11))%5]`). */
export const heatColor = (i: number): string =>
  HEAT_PALETTE[(i * 7 + ((i * i) % 11)) % 5] ?? HEAT_PALETTE[0];

export const heatRows = (n: number) => Math.ceil(n / HEAT_COLS);

/** Warms the squares near (X, y), given in square units. */
export function warm(heat: Float32Array, X: number, y: number): void {
  for (let i = 0; i < heat.length; i++) {
    const d = Math.hypot(
      (i % HEAT_COLS) + 0.5 - X,
      ((i / HEAT_COLS) | 0) + 0.5 - y,
    );
    if (d < HEAT_REACH) heat[i] = Math.max(heat[i] ?? 0, 1 - d / HEAT_REACH);
  }
}

/** One frame of cooling. Returns whether any square was still warm. */
export function cool(heat: Float32Array): boolean {
  let any = false;
  for (let i = 0; i < heat.length; i++) {
    const h = heat[i] ?? 0;
    if (h > HEAT_COLD) {
      heat[i] = h * HEAT_DECAY;
      any = true;
    }
  }
  return any;
}

/** The evidence frame over the ad, in percent of the ad (`show()`). */
export function evidence(
  b: Box,
  ad: { w: number; h: number },
): { left: number; top: number; width: number; height: number } {
  const left = Math.max(0, (b.x / ad.w) * 100 - 1);
  const top = Math.max(0, (b.y / ad.h) * 100 - 1);
  return {
    left,
    top,
    width: Math.min(100 - left, (b.w / ad.w) * 100 + 2),
    height: Math.min(100 - top, (b.h / ad.h) * 100 + 2),
  };
}

/**
 * Group digits the way the page's language does: "10,000" in English (the
 * prototype's en-US), "10.000" in Turkish.
 */
export const formatCount = (n: number, locale: string) =>
  n.toLocaleString(locale === "tr" ? "tr-TR" : "en-US");

/** Dollars to tag `videos` at `perVideo` each, rounded. */
export const tagCost = (videos: number, perVideo: number) =>
  Math.round(videos * perVideo);
