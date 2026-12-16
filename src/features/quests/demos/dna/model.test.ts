import { describe, expect, it } from "vitest";
import {
  cool,
  evidence,
  HEAT_COLD,
  HEAT_COLS,
  heatColor,
  heatRows,
  tagCost,
  formatCount,
  warm,
} from "./model";

describe("Creative DNA toy (P-QD-03…05)", () => {
  it("tags 10,000 videos for about $700, grouped per language", () => {
    expect(formatCount(10000, "en")).toBe("10,000");
    expect(formatCount(tagCost(10000, 0.07), "en")).toBe("700");
    expect(formatCount(tagCost(20000, 0.07), "en")).toBe("1,400");
    expect(formatCount(tagCost(50000, 0.07), "en")).toBe("3,500");
    expect(formatCount(10000, "tr")).toBe("10.000");
    expect(formatCount(tagCost(50000, 0.07), "tr")).toBe("3.500");
    expect(tagCost(500, 0.07)).toBe(35);
  });

  it("565 squares make 13 rows of 47", () => {
    expect(heatRows(565)).toBe(13);
    expect(HEAT_COLS).toBe(47);
  });

  it("uses the prototype's colour pattern pal[(i*7+(i*i%11))%5]", () => {
    expect(heatColor(0)).toBe("#25f4f4"); // 0
    expect(heatColor(1)).toBe("#bda0ff"); // 8 % 5 = 3
    expect(heatColor(3)).toBe("#25f4f4"); // (21 + 9) % 5 = 0
    expect(heatColor(4)).toBe("#bda0ff"); // (28 + 5) % 5 = 3
    expect(heatColor(7)).toBe("#ffc061"); // (49 + 5) % 5 = 4
    expect(heatColor(9)).toBe("#2f5a57"); // (63 + 4) % 5 = 2
  });

  it("warms squares within 2.6 of the pointer, hottest under it", () => {
    const h = new Float32Array(565);
    warm(h, 10.5, 2.5); // centre of square (10, 2)
    const at = 2 * HEAT_COLS + 10;
    expect(h[at]).toBeCloseTo(1);
    expect(h[at + 1]).toBeCloseTo(1 - 1 / 2.6);
    expect(h[at + 3]).toBe(0);
  });

  it("cools by 0.92 a frame and stops below .02", () => {
    const h = new Float32Array([1, 0.01]);
    expect(cool(h)).toBe(true);
    expect(h[0]).toBeCloseTo(0.92);
    expect(h[1]).toBeCloseTo(0.01);
    let frames = 0;
    while (cool(h)) frames++;
    expect(h[0]).toBeLessThanOrEqual(HEAT_COLD);
    expect(frames).toBeGreaterThan(40);
  });

  it("frames the evidence with a 1% margin, inside the ad", () => {
    const e = evidence({ x: 10, y: 20, w: 50, h: 30 }, { w: 100, h: 200 });
    expect(e.left).toBeCloseTo(9);
    expect(e.top).toBeCloseTo(9);
    expect(e.width).toBeCloseTo(52);
    expect(e.height).toBeCloseTo(17);
    const all = evidence({ x: 0, y: 0, w: 100, h: 200 }, { w: 100, h: 200 });
    expect(all).toEqual({ left: 0, top: 0, width: 100, height: 100 });
  });
});
