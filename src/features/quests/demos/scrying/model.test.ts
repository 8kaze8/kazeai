import { describe, expect, it } from "vitest";
import { PIX } from "@/features/os/ui/pixels";

const PIXEL = PIX.scrying;
import {
  AD_H,
  AD_W,
  addRipple,
  adSpot,
  BAND_ROWS,
  bandRows,
  COLS,
  formatCount,
  H,
  nextAd,
  OUT_AD_H,
  OUT_BAND,
  OUT_H,
  OUT_W,
  PERSON,
  RIPPLE_LIFE,
  RIPPLE_MAX,
  riseAt,
  ROWS,
  SHADES,
  shadeAt,
  W,
  wrap,
} from "./model";

describe("Scrying Pool model", () => {
  it("tiles the pool exactly and keeps the frames' ratios", () => {
    expect(Number.isInteger(COLS) && Number.isInteger(ROWS)).toBe(true);
    expect(AD_W / AD_H).toBeCloseTo(4 / 5);
    expect(OUT_W / OUT_H).toBeCloseTo(9 / 16);
    expect(OUT_W / OUT_AD_H).toBeCloseTo(4 / 5);
    expect(OUT_BAND * 2 + OUT_AD_H).toBe(OUT_H);
  });

  it("shades every cell within the palette", () => {
    const r = addRipple([], W / 2, H / 2, 0);
    for (let cy = 0; cy < ROWS; cy += 3) {
      for (let cx = 0; cx < COLS; cx += 3) {
        for (const t of [0, 0.4, 1.7]) {
          const s = shadeAt(cx, cy, t, r);
          expect(s).toBeGreaterThanOrEqual(0);
          expect(s).toBeLessThan(SHADES.length);
        }
      }
    }
  });

  it("draws a crest on the ripple's ring and none after it fades", () => {
    const r = addRipple([], 120, 120, 0);
    // after 0.5 s the ring is 8 cells out from cell (20, 20)
    expect(shadeAt(28, 20, 0.5, r)).toBe(SHADES.length - 1);
    expect(shadeAt(28, 20, RIPPLE_LIFE + 0.1, r)).toBeLessThan(
      SHADES.length - 1,
    );
  });

  it("drops expired ripples and keeps at most RIPPLE_MAX", () => {
    let r = addRipple([], 0, 0, 0);
    r = addRipple(r, 0, 0, RIPPLE_LIFE + 1);
    expect(r).toHaveLength(1);
    for (let i = 0; i < 10; i++) r = addRipple(r, i, i, 10);
    expect(r).toHaveLength(RIPPLE_MAX);
  });

  it("keeps the surfacing ad inside the pool", () => {
    for (const [x, y] of [
      [0, 0],
      [W, H],
      [W / 2, H / 2],
      [-50, 999],
    ] as const) {
      const s = adSpot(x, y);
      expect(s.x - AD_W / 2).toBeGreaterThanOrEqual(0);
      expect(s.x + AD_W / 2).toBeLessThanOrEqual(W);
      expect(s.y - AD_H / 2).toBeGreaterThanOrEqual(0);
      expect(s.y + AD_H / 2).toBeLessThanOrEqual(H);
    }
  });

  it("cycles through the toy ads", () => {
    expect(nextAd(-1, 3)).toBe(0);
    expect(nextAd(0, 3)).toBe(1);
    expect(nextAd(2, 3)).toBe(0);
    expect(nextAd(-1, 0)).toBe(0);
  });

  it("rises from below, wobbling, to rest", () => {
    expect(riseAt(0)).toEqual({ dy: 36, wobble: 10, alpha: 0 });
    expect(riseAt(1)).toEqual({ dy: 0, wobble: 0, alpha: 1 });
    expect(riseAt(2)).toEqual(riseAt(1));
    expect(riseAt(0.5).dy).toBeLessThan(18);
  });

  it("wraps text at spaces within the width", () => {
    const m = (s: string) => s.length * 10;
    expect(wrap("Still drinking cold coffee?", 140, m)).toEqual([
      "Still drinking",
      "cold coffee?",
    ]);
    expect(wrap("Supercalifragilistic yes", 50, m)).toEqual([
      "Supercalifragilistic",
      "yes",
    ]);
    expect(wrap("  ", 50, m)).toEqual([]);
  });

  it("fills the outpaint bands with progress", () => {
    expect(bandRows(0)).toBe(0);
    expect(bandRows(0.5)).toBe(BAND_ROWS / 2);
    expect(bandRows(1)).toBe(BAND_ROWS);
    expect(bandRows(3)).toBe(BAND_ROWS);
  });

  it("formats the totals per locale", () => {
    expect(formatCount(108838, "en")).toBe("108,838");
    expect(formatCount(108838, "tr")).toBe("108.838");
  });

  it("has a 12 × 12 room icon and an 8 × 8 person", () => {
    expect(PIXEL).toHaveLength(12);
    for (const row of PIXEL) expect(row).toMatch(/^[#+.]{12}$/);
    expect(PERSON).toHaveLength(8);
    for (const row of PERSON) expect(row).toMatch(/^[#+.]{8}$/);
  });
});
