import { describe, expect, it } from "vitest";
import {
  FILTER_OPTS,
  LIB,
  dotGrid,
  fatigue,
  fatigue0,
  fatigueBar,
  fatigueState,
  matches,
  moreLike,
  toggleFilter,
} from "./model";

const lib = (i: number) => {
  const s = LIB[i];
  if (!s) throw new Error(`no ad ${i}`);
  return s;
};

describe("the library (P-QF-10/11)", () => {
  it("has the twelve prototype specs with their seeds", () => {
    expect(LIB).toHaveLength(12);
    expect(LIB.map((s) => s.seed)).toEqual(
      Array.from({ length: 12 }, (_, i) => i * 77 + 5),
    );
    expect(LIB[0]).toMatchObject({
      product: "laser",
      hook: "question",
      pal: 1,
      layout: "loud",
      bg: "rays",
      pose: "stalk",
    });
    expect(LIB[10]).toMatchObject({ product: "bowl", layout: "star" });
  });
  it("offers nine chips in order", () => {
    expect(FILTER_OPTS.map((o) => o.join(":"))).toEqual([
      "hook:question",
      "hook:proof",
      "hook:offer",
      "layout:star",
      "layout:loud",
      "pose:loaf",
      "pose:air",
      "product:laser",
      "product:box",
    ]);
  });
  it("toggles one value per dimension", () => {
    let fs = toggleFilter({}, "hook", "proof");
    expect(fs).toEqual({ hook: "proof" });
    fs = toggleFilter(fs, "hook", "offer");
    expect(fs).toEqual({ hook: "offer" });
    fs = toggleFilter(fs, "hook", "offer");
    expect(fs).toEqual({});
  });
  it("filters by every active dimension", () => {
    expect(matches(LIB, {}).every(Boolean)).toBe(true);
    expect(matches(LIB, { hook: "question" }).filter(Boolean)).toHaveLength(3);
    const none = matches(LIB, { hook: "proof", product: "box", pose: "loaf" });
    expect(none.some(Boolean)).toBe(false);
  });
  it("an ad finds more like it through its first filterable attribute", () => {
    expect(moreLike(lib(0))).toEqual({ hook: "question" });
    // secret is not a chip, so the layout decides
    expect(moreLike(lib(3))).toEqual({ layout: "loud" });
  });
});

describe("fatigue (P-QF-13)", () => {
  it("rises, then decays after a week", () => {
    expect(fatigue0(1)).toBeCloseTo(0.51);
    expect(fatigue0(5)).toBe(1);
    expect(fatigue0(20)).toBeCloseTo(Math.exp(-13 * 0.085));
  });
  it("a swap restarts the curve from that day", () => {
    expect(fatigue(12, 12)).toBe(fatigue0(1));
    expect(fatigue(10, 12)).toBe(fatigue0(10));
  });
  it("says fresh, past its best, then tired", () => {
    expect(fatigueState(1, 0)).toBe("fresh");
    expect(fatigueState(10, 0)).toBe("past");
    expect(fatigueState(25, 0)).toBe("tired");
    expect(fatigueState(25, 20)).toBe("fresh");
  });
  it("colours bars like the prototype", () => {
    expect(fatigueBar(5, 3, 0).color).toBe("#173232");
    expect(fatigueBar(3, 3, 0).color).toBe("#ffc061");
    expect(fatigueBar(25, 30, 0).color).toBe("#ff7566");
    expect(fatigueBar(22, 30, 20).color).toBe("#25f4f4");
  });
});

describe("before/after dot grids (P-QF-12)", () => {
  it("1,000 runs: 57 coral before, 18 amber after", () => {
    const b = dotGrid(1000, 57, 18, false);
    expect(b).toHaveLength(1000);
    expect(b.filter((d) => d.color === "#ff7566")).toHaveLength(57);
    const a = dotGrid(1000, 57, 18, true);
    expect(a.filter((d) => d.color === "#ffc061")).toHaveLength(18);
  });
  it("218 incidents, then 16 jobs", () => {
    expect(dotGrid(218, 218, 16, false)).toHaveLength(218);
    const a = dotGrid(218, 218, 16, true);
    expect(a).toHaveLength(16);
    expect(a[0]).toEqual({ x: 0, y: 0, w: 9, h: 5, color: "#25f4f4" });
  });
});
