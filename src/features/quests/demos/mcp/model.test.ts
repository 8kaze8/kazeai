import { describe, expect, it } from "vitest";
import { linkPath, serverPoint, starPath, wholeSteps } from "./model";

describe("Summoning Circle geometry (P-QM-02)", () => {
  it("puts the first server at the top, 142 from the centre", () => {
    const [x, y] = serverPoint(0);
    expect(x).toBeCloseTo(200);
    expect(y).toBeCloseTo(58);
    for (let i = 0; i < 5; i++) {
      const [a, b] = serverPoint(i);
      expect(Math.hypot(a - 200, b - 200)).toBeCloseTo(142);
    }
  });

  it("draws the star through 0, 2, 4, 1, 3", () => {
    const p = starPath();
    const parts = p.slice(1, -1).split("L");
    expect(parts).toEqual([0, 2, 4, 1, 3].map((i) => serverPoint(i).join(" ")));
    expect(p.endsWith("Z")).toBe(true);
    expect(linkPath(3)).toBe(`M200 200L${serverPoint(3).join(" ")}`);
  });

  it("walks one fifth per server in the whole-ad order (P-QM-04/06)", () => {
    expect(wholeSteps([4, 0, 3, 2, 1])).toEqual([
      { server: 4, progress: 0.2 },
      { server: 0, progress: 0.4 },
      { server: 3, progress: 0.6 },
      { server: 2, progress: 0.8 },
      { server: 1, progress: 1 },
    ]);
  });
});
