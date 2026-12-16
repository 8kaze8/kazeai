import { describe, expect, it } from "vitest";
import { createRng } from "@/engine/rng";
import { dotAt, jobCenter, scatter } from "./model";

describe("Watchtower night shift (P-QW-02)", () => {
  it("scatters 218 incidents over 16 jobs, 8 to a row", () => {
    const d = scatter(218, 16, createRng(1));
    expect(d).toHaveLength(218);
    expect(new Set(d.map((q) => q.j)).size).toBe(16);
    expect(jobCenter(0)).toEqual([70, 80]);
    expect(jobCenter(7)).toEqual([770, 80]);
    expect(jobCenter(8)).toEqual([70, 220]);
    for (const q of d) {
      expect(q.x).toBeGreaterThanOrEqual(20);
      expect(q.x).toBeLessThan(820);
      expect(q.y).toBeGreaterThanOrEqual(16);
      expect(q.y).toBeLessThan(284);
      expect(q.d).toBeLessThan(0.35);
    }
  });

  it("starts where it was and ends 32 px from its job's centre", () => {
    const [q] = scatter(1, 16, createRng(7));
    if (!q) throw new Error("no dot");
    expect(dotAt(q, 0)).toEqual({ x: q.x, y: q.y, on: false });
    const end = dotAt(q, 1);
    expect(end.on).toBe(true);
    expect(Math.hypot(end.x - q.tx, end.y - q.ty)).toBeCloseTo(32);
  });

  it("waits for its own delay before moving", () => {
    const q = { x: 0, y: 0, tx: 100, ty: 100, j: 0, d: 0.3, a: 0 };
    expect(dotAt(q, 0.3).on).toBe(false);
    expect(dotAt(q, 0.31).on).toBe(true);
  });
});
