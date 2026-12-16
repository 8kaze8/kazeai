import { describe, expect, it } from "vitest";
import { mordorParts, mordorPlain, mordorQuip, mordorText } from "./text";
import {
  BIG_DOOM,
  CAMP,
  DOOM,
  EAGLE,
  SHIRE,
  toArt,
  WALKER,
} from "../engine/art";

describe("Mordor text variant", () => {
  it("quips by threshold (P-MDR-14)", () => {
    expect(mordorQuip(0)).toMatch(/^Leaving the Shire/);
    expect(mordorQuip(0.159)).toMatch(/^Leaving the Shire/);
    expect(mordorQuip(0.16)).toMatch(/^Second breakfast/);
    expect(mordorQuip(0.5)).toMatch(/^Avoiding the mines/);
    expect(mordorQuip(0.56)).toMatch(/^One does not simply/);
    expect(mordorQuip(0.99)).toMatch(/^99%/);
    expect(mordorQuip(1)).toMatch(/^Delivered/);
  });
  it("draws ‣ done and · to go in n cells", () => {
    expect(mordorText(0.5, 18)).toEqual({
      on: "‣".repeat(9),
      off: "·".repeat(9),
      pct: "50%",
    });
    expect(mordorText(2, 10).on).toHaveLength(10);
    expect(mordorPlain(0.62)).toBe(
      `[🧙${"‣".repeat(11)}${"·".repeat(7)}🌋] 62%`,
    );
    expect(mordorParts(1)).toMatchObject({ hot: true, pctPadded: "100%" });
    expect(mordorParts(0.05).pctPadded).toBe("  5%");
  });
  it("puts the percent sign where the page's language does (A-10)", () => {
    expect(mordorText(0.5, 18, "tr").pct).toBe("%50");
    expect(mordorPlain(0.62, 18, "tr")).toMatch(/🌋\] %62$/);
    expect(mordorParts(0.05, 18, "tr").pctPadded).toBe("  %5");
  });
});

describe("Mordor pixel art", () => {
  it("has the prototype dimensions", () => {
    expect(WALKER).toHaveLength(3);
    WALKER.forEach((w) => expect([w.w, w.h]).toEqual([11, 13]));
    expect([SHIRE.w, SHIRE.h]).toEqual([16, 9]);
    expect([DOOM.w, DOOM.h]).toEqual([23, 14]);
    expect([BIG_DOOM.w, BIG_DOOM.h]).toEqual([34, 21]);
    expect([CAMP.w, CAMP.h]).toEqual([5, 4]);
    expect(EAGLE).toHaveLength(2);
  });
  it("run-length encodes per colour", () => {
    const a = toArt(["cc.d", "..dd"]);
    expect(a.layers).toEqual([
      { ch: "c", fill: "#25f4f4", d: "M0 0h2v1h-2z" },
      { ch: "d", fill: "#178f93", d: "M3 0h1v1h-1zM2 1h2v1h-2z" },
    ]);
    // the small volcano's `S` pixels are drawn as `s`
    expect(DOOM.layers.some((l) => l.ch === "S")).toBe(false);
  });
});
