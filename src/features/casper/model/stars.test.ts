import { describe, expect, it } from "vitest";
import { gazeSpot, LINES, linesPath, STARS, VIEW } from "./stars";

describe("Casper's constellation (P-DEC-14)", () => {
  it("a handful of stars, all inside the drawing", () => {
    expect(STARS.length).toBeGreaterThanOrEqual(10);
    expect(STARS.length).toBeLessThanOrEqual(16);
    for (const s of STARS) {
      expect(s.x, s.id).toBeGreaterThanOrEqual(2);
      expect(s.x, s.id).toBeLessThanOrEqual(VIEW.w - 2);
      expect(s.y, s.id).toBeGreaterThanOrEqual(2);
      expect(s.y, s.id).toBeLessThanOrEqual(VIEW.h - 2);
    }
    expect(new Set(STARS.map((s) => s.id)).size).toBe(STARS.length);
  });

  it("two eyes: blue on the viewer's left, amber on the right", () => {
    const blue = STARS.filter((s) => s.kind === "eyeBlue");
    const amber = STARS.filter((s) => s.kind === "eyeAmber");
    expect(blue).toHaveLength(1);
    expect(amber).toHaveLength(1);
    expect(blue[0]?.x ?? 0).toBeLessThan(amber[0]?.x ?? 0);
    expect(blue[0]?.y).toBe(amber[0]?.y);
  });

  it("tall ears: the two highest stars are the ear tips, above the eyes", () => {
    const top = [...STARS].sort((a, b) => a.y - b.y).slice(0, 2);
    expect(top.map((s) => s.id).sort()).toEqual(["earL", "earR"]);
    const eye = STARS.find((s) => s.kind === "eyeBlue");
    for (const t of top) expect((eye?.y ?? 0) - t.y).toBeGreaterThan(25);
  });

  it("lines join known stars, never the eyes; one path draws them all", () => {
    const ids = new Set(STARS.map((s) => s.id));
    for (const [a, b] of LINES) {
      expect(ids.has(a), a).toBe(true);
      expect(ids.has(b), b).toBe(true);
      expect(a.startsWith("eye") || b.startsWith("eye")).toBe(false);
    }
    expect(linesPath().match(/M/g)).toHaveLength(LINES.length);
  });

  it("Alba sits near the stars: not in front of the wall, not under low stars", () => {
    // desktop 1440 × 900: she sits ~200 px tall (U 2.5)
    const cat = { x: 900, y: 776, U: 2.5 };
    const stars = { left: 288, right: 412, bottom: 604 };
    const wall = { left: 480, right: 680 };
    // desktop: the right side is the wall's, under the stars her head
    // would reach them → the left side
    const x = gazeSpot(stars, cat, 1440, wall);
    expect(x).toBe(288 - 115);
    expect(x + 85 <= wall.left || x - 85 >= wall.right).toBe(true);
    // no wall: the side nearest the stars, then nearest her
    expect(gazeSpot(stars, cat, 1440, null)).toBe(412 + 115);
    expect(gazeSpot(stars, { ...cat, x: 0 }, 1440, null)).toBe(288 - 115);
  });

  it("stars high above her: under them is fine; never off the page", () => {
    // a phone: stars at the top left, the wall on the roof below them
    const cat = { x: 250, y: 648, U: 1.5 };
    const stars = { left: 12, right: 72, bottom: 363 };
    const wall = { left: 16, right: 190 };
    const x = gazeSpot(stars, cat, 390, wall);
    expect(x - 51 >= wall.right || x + 51 <= wall.left).toBe(true);
    expect(x).toBe(190 + 60);
    // no wall: right under the stars, kept on the page
    expect(gazeSpot(stars, cat, 390, null)).toBe(51);
    for (const vw of [360, 390, 1440])
      for (const cx of [0, 200, 400]) {
        const s = gazeSpot(stars, { ...cat, x: cx }, vw, wall);
        expect(s).toBeGreaterThanOrEqual(51);
        expect(s).toBeLessThanOrEqual(vw - 51);
      }
  });
});
