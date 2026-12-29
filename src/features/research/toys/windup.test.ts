import { describe, expect, it } from "vitest";
import { createRng } from "@/engine/rng";
import { boxOf, STEP } from "./kit";
import type { Inks } from "./pen";
import { toy } from "./windup";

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
const run = (t: ReturnType<typeof make>, s: number) => {
  let n = 0;
  for (; n < s && t.busy(); n += STEP) t.step(STEP);
  return n;
};

describe("windup", () => {
  it("stands still until it is wound, then walks and runs down", () => {
    const t = make();
    t.resize(boxOf(390, 66, false));
    expect(t.busy()).toBe(false);
    expect(t.dirty()).toBe(false);
    const from = t.spot("robot")?.x ?? 0;
    t.tap("key");
    run(t, 1.5);
    expect((t.spot("robot")?.x ?? 0) - from).toBeGreaterThan(20);
    for (let i = 0; i < 4; i++) t.tap("key");
    expect(run(t, 20)).toBeLessThan(9.5);
  });

  it("stops for the brake and goes on without it", () => {
    const t = make();
    t.resize(boxOf(390, 66, false));
    for (let i = 0; i < 3; i++) t.tap("key");
    run(t, 1);
    t.tap("brake");
    expect(run(t, 6)).toBeLessThan(4);
    t.tap("brake");
    expect(t.busy()).toBe(true);
  });

  it.each(SIZES)("stays inside and settles at %ix%i", (w, h, side) => {
    const t = make();
    const rng = createRng(w);
    const box = boxOf(w, h, side);
    t.resize(box);
    for (let i = 0; i < 120; i++) {
      const id = toy.handles[Math.floor(rng() * 3)]?.id ?? "robot";
      if (rng() < 0.3) t.tap(id);
      else {
        t.grab(id, t.spot(id) ?? { x: 0, y: 0 }, false);
        for (let k = 0; k < 12; k++) {
          t.move({ x: rng() * w * 1.4 - 30, y: rng() * h * 1.6 - 60 });
          for (let q = 0; q < 6; q++) t.step(STEP);
        }
        t.drop({ vx: (rng() - 0.5) * 6000, vy: (rng() - 0.5) * 6000 });
      }
      if (i === 60) t.resize(boxOf(320, 44, false));
      if (i === 70) t.resize(box);
      run(t, rng() * 0.6);
    }
    expect(run(t, 20)).toBeLessThan(10);
    const s = t.spot("robot");
    expect(s && s.x > box.left && s.x < box.right).toBe(true);
    expect(s && s.y > box.top && s.y < box.bottom).toBe(true);
    t.reset();
    run(t, 4);
    expect(t.busy() || t.dirty()).toBe(false);
  });
});
