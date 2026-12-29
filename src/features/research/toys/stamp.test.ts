import { describe, expect, it } from "vitest";
import { createRng } from "@/engine/rng";
import { boxOf, STEP } from "./kit";
import type { Inks } from "./pen";
import { toy } from "./stamp";

const SIZES = [
  [390, 66, false],
  [320, 44, false],
  [960, 66, false],
  [256, 300, true],
  [340, 300, true],
  [150, 300, true],
] as const;
const make = () =>
  toy.make({ ink: {} as Inks, calm: () => false, wake: () => {} });
const run = (t: ReturnType<typeof make>, s: number) => {
  let n = 0;
  for (; n < s && t.busy(); n += STEP) t.step(STEP);
  return n;
};

describe("stamp", () => {
  it.each(SIZES)("stops an unstamped sheet at the bar, %ix%i", (w, h, side) => {
    const t = make();
    t.resize(boxOf(w, h, side));
    expect(t.busy() || t.dirty()).toBe(false);
    const from = t.spot("sheet") ?? { x: 0, y: 0 };
    t.grab("sheet", from, false);
    t.move({ x: from.x + 400, y: from.y });
    for (let i = 0; i < 480; i++) t.step(STEP);
    const at = t.spot("sheet")?.x ?? 0;
    expect(at - from.x).toBeLessThan(w * 0.2);
    t.drop({ vx: 4000, vy: 0 });
    expect(run(t, 8)).toBeLessThan(4);
  });

  it.each(SIZES)("stays inside and settles, %ix%i", (w, h, side) => {
    const t = make();
    const rng = createRng(w + h);
    const box = boxOf(w, h, side);
    t.resize(box);
    for (let i = 0; i < 100; i++) {
      const id = rng() < 0.6 ? "stamp" : "sheet";
      if (rng() < 0.4) t.tap(id);
      else {
        t.grab(id, t.spot(id) ?? { x: 0, y: 0 }, false);
        for (let k = 0; k < 10; k++) {
          t.move({ x: rng() * w * 1.4 - 30, y: rng() * h * 1.6 - 60 });
          for (let q = 0; q < 8; q++) t.step(STEP);
        }
        t.drop({ vx: (rng() - 0.5) * 5000, vy: (rng() - 0.5) * 5000 });
      }
      if (i === 50) t.resize(boxOf(320, 44, false));
      if (i === 60) t.resize(box);
      run(t, rng());
    }
    expect(run(t, 10)).toBeLessThan(5);
    for (const id of ["stamp", "sheet"]) {
      const s = t.spot(id);
      expect(s && s.x > box.left && s.x < box.right).toBe(true);
      expect(s && s.y > box.top && s.y < box.bottom).toBe(true);
    }
    t.reset();
    run(t, 5);
    expect(t.busy() || t.dirty()).toBe(false);
  });
});
