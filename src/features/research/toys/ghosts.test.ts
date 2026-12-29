import { describe, expect, it } from "vitest";
import { createRng } from "@/engine/rng";
import { toy } from "./ghosts";
import { boxOf, STEP } from "./kit";
import type { Inks } from "./pen";

const SIZES = [
  [390, 66, false],
  [320, 44, false],
  [960, 66, false],
  [256, 300, true],
  [340, 300, true],
  [150, 300, true],
] as const;
const GHOSTS = ["ghost1", "ghost2", "ghost3", "ghost4"];
const make = (calm = false) =>
  toy.make({ ink: {} as Inks, calm: () => calm, wake: () => {} });
type Made = ReturnType<typeof make>;
const run = (t: Made, s: number) => {
  let n = 0;
  for (; n < s && t.busy(); n += STEP) t.step(STEP);
  return n;
};
const out = (t: Made) => GHOSTS.filter((id) => t.spot(id));

describe("ghosts", () => {
  it.each(SIZES)("come out apart and go home alone, %ix%i", (w, h, side) => {
    const t = make();
    t.resize(boxOf(w, h, side));
    expect(t.busy() || t.dirty()).toBe(false);
    expect(out(t)).toEqual([]);
    t.tap("ledger");
    t.tap("ledger");
    run(t, 3.2);
    const spots = out(t).map((id) => t.spot(id) ?? { x: 0, y: 0 });
    expect(spots).toHaveLength(side ? 4 : 3);
    // Far enough apart that each can be caught.
    spots.forEach((a, i) =>
      spots.slice(i + 1).forEach((b) => {
        const far = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
        expect(far).toBeGreaterThan(30);
      }),
    );
    expect(run(t, 12)).toBeLessThan(4.8);
    expect(out(t)).toEqual([]);
    expect(t.dirty()).toBe(false);
  });

  it("burst when tapped, flung or squeezed, and can be shaken out again", () => {
    const t = make();
    t.resize(boxOf(390, 66, false));
    t.tap("ledger");
    t.arrow?.("ledger", 1, 0);
    run(t, 2);
    t.tap("ghost1");
    expect(t.spot("ghost1")).toBeNull();
    t.grab("ghost2", t.spot("ghost2") ?? { x: 0, y: 0 }, false);
    t.drop({ vx: 900, vy: 0 });
    t.press?.("ghost3", true);
    run(t, 1);
    expect(out(t)).toEqual([]);
    run(t, 9);
    expect(t.dirty()).toBe(true);
    t.tap("ledger");
    run(t, 1);
    expect(out(t)).toHaveLength(2);
  });

  it("hang still with less motion, until they are touched", () => {
    const t = make(true);
    t.resize(boxOf(390, 66, false));
    t.tap("ledger");
    expect(run(t, 12)).toBeLessThan(8);
    expect(out(t)).toHaveLength(2);
    t.tap("ghost1");
    expect(out(t)).toHaveLength(1);
  });

  it.each(SIZES)("stay inside and settle, %ix%i", (w, h, side) => {
    const t = make();
    const rng = createRng(w);
    let box = boxOf(w, h, side);
    t.resize(box);
    for (let i = 0; i < 120; i++) {
      const ids = ["ledger", ...out(t)];
      const id = ids[Math.floor(rng() * ids.length)] ?? "ledger";
      t.press?.(id, true);
      if (rng() < 0.3) t.tap(id);
      else {
        t.grab(id, t.spot(id) ?? { x: 0, y: 0 }, false);
        for (let k = 0; k < 10; k++) {
          t.move({ x: rng() * w * 1.4 - 30, y: rng() * h * 1.6 - 60 });
          for (let q = 0; q < 8; q++) t.step(STEP);
        }
        t.press?.(id, false);
        t.drop({ vx: (rng() - 0.5) * 1500, vy: (rng() - 0.5) * 1500 });
      }
      t.press?.(id, false);
      if (i === 60) t.resize((box = boxOf(320, 44, false)));
      if (i === 70) t.resize((box = boxOf(w, h, side)));
      run(t, rng());
      for (const g of ["ledger", ...out(t)]) {
        const s = t.spot(g);
        expect(s && s.x > box.left && s.x < box.right).toBe(true);
        expect(s && s.y > box.top && s.y < box.bottom).toBe(true);
      }
    }
    expect(run(t, 12)).toBeLessThan(8);
    t.reset();
    expect(run(t, 10)).toBeLessThan(4);
    expect(t.dirty()).toBe(false);
  });
});
