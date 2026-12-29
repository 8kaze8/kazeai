import { describe, expect, it } from "vitest";
import { createRng } from "@/engine/rng";
import { COUNT, makeRow, toy } from "./domino";
import { boxOf, STEP } from "./kit";
import type { Inks } from "./pen";

const SIZES = [
  [390, 66, false],
  [320, 44, false],
  [960, 66, false],
  [256, 300, true],
  [340, 300, true],
  [150, 300, true],
  [168, 300, true],
] as const;
const make = () =>
  toy.make({ ink: {} as Inks, calm: () => false, wake: () => {} });
const run = (t: { step(h: number): void; busy(): boolean }, s: number) => {
  let n = 0;
  for (; n < s && t.busy(); n += STEP) t.step(STEP);
  return n;
};

describe("domino", () => {
  it("stops at a held one, keeps the fallen, goes on from there", () => {
    const row = makeRow(() => {});
    row.all.forEach((d, i) => (d.x = 40 + i * 29));
    const t = { step: row.step, busy: () => row.awake };
    const down = () => row.all.filter((d) => Math.abs(d.a) > row.tip()).length;
    const [first, , , , stop] = row.all;
    if (!first || !stop) throw new Error("no row");
    first.v = 2.7;
    first.a = 0.01;
    row.held = stop;
    row.wake();
    for (let i = 0; i < 480; i++) row.step(STEP);
    row.held = null;
    row.wake();
    run(t, 5);
    expect(down()).toBe(4);
    stop.v = 2.7;
    stop.a = 0.01;
    row.wake();
    expect(run(t, 6)).toBeLessThan(4);
    expect(down()).toBe(COUNT);
  });

  it.each(SIZES)(
    "one tap fells all, the next stands them up, %ix%i",
    (...s) => {
      const t = make();
      t.resize(boxOf(...s));
      expect(t.busy() || t.dirty()).toBe(false);
      t.tap("row");
      expect(run(t, 8)).toBeLessThan(5);
      expect(t.dirty()).toBe(true);
      // Only a row with none left standing gets up at a tap.
      t.tap("row");
      expect(run(t, 8)).toBeLessThan(4);
      expect(t.dirty()).toBe(false);
    },
  );

  it.each(SIZES)("settles after rough hands, %ix%i", (w, h, side) => {
    const t = make();
    const rng = createRng(w);
    const box = boxOf(w, h, side);
    t.resize(box);
    for (let i = 0; i < 120; i++) {
      if (rng() < 0.3) t.tap("row");
      else {
        t.grab("row", { x: rng() * w, y: h - rng() * 50 }, false);
        for (let k = 0; k < 10; k++) {
          t.move({ x: rng() * w, y: h - rng() * 50 });
          for (let q = 0; q < 10; q++) t.step(STEP);
        }
        t.drop({ vx: (rng() - 0.5) * 5000, vy: 0 });
      }
      if (i === 60) t.resize(boxOf(320, 44, false));
      if (i === 70) t.resize(box);
      run(t, rng());
    }
    expect(run(t, 10)).toBeLessThan(5);
    t.reset();
    expect(run(t, 10)).toBeLessThan(4);
    expect(t.dirty()).toBe(false);
  });
});
