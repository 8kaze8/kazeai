import { describe, expect, it } from "vitest";
import { bookHeight, lineWidth, pageAt, pageLook, scanFrames } from "./model";

describe("Mimario shelf (P-QMI-02)", () => {
  it("lays forty pages out ten to a row on a 420 × 170 canvas", () => {
    expect(pageAt(0)).toEqual({ x: 6, y: 5 });
    expect(pageAt(9)).toEqual({ x: 375, y: 5 });
    expect(pageAt(39)).toEqual({ x: 375, y: 128 });
    expect(bookHeight(40)).toBe(170);
  });
  it("writes the same fake lines as the prototype", () => {
    expect(lineWidth(0, 0)).toBe(12);
    expect(lineWidth(3, 2)).toBe(12 + ((39 + 14) % 15));
  });
  it("pick beats hit beats scan", () => {
    expect(pageLook(5, 5, [5], 5)).toBe("pick");
    expect(pageLook(5, 5, [5], -1)).toBe("hit");
    expect(pageLook(5, 5, [], -1)).toBe("scan");
    expect(pageLook(4, 5, [], -1)).toBe("plain");
  });
  it("collects hits as the scan passes them", () => {
    const f = scanFrames(40, [6, 17, 28]);
    expect(f).toHaveLength(40);
    expect(f[5]?.found).toEqual([]);
    expect(f[6]?.found).toEqual([6]);
    expect(f[39]?.found).toEqual([6, 17, 28]);
  });
});
