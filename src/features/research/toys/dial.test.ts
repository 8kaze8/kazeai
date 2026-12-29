import { describe, expect, it } from "vitest";
import { toy as mod } from "./dial";
import type { Inks } from "./pen";
import type { Box, Toy } from "./types";

const H = 1 / 240;
const strip = { side: false, low: false, top: 2, bottom: 66 };
const side = { side: true, low: false, left: 6, top: 48, bottom: 300 };
const BOXES: Box[] = [
  { ...strip, left: 92, right: 386 },
  { ...strip, low: true, left: 92, right: 316, bottom: 44 },
  { ...strip, left: 296, right: 756 },
  { ...side, right: 144 },
  { ...side, right: 250 },
  { ...side, right: 334 },
];
const make = () =>
  mod.make({ ink: {} as Inks, calm: () => false, wake: () => undefined });
const settle = (toy: Toy) => {
  let t = 0;
  for (; t < 8 && toy.busy(); t += H) toy.step(H);
  return t;
};
/** Drags a finger `turns` times round the knob, then flicks it. */
const wind = (toy: Toy, turns: number, flick: number) => {
  const s = toy.spot("knob");
  if (!s) throw new Error("no knob");
  const at = (a: number) => ({
    x: s.x + Math.cos(a) * 20,
    y: s.y + Math.sin(a) * 20,
  });
  toy.grab("knob", at(0), false);
  const n = 120;
  for (let i = 1; i <= n; i++) {
    toy.move(at((turns * Math.PI * 2 * i) / n));
    toy.step(H);
    toy.step(H);
  }
  toy.drop({ vx: 0, vy: flick });
};

describe.each(BOXES)("dial at x $left to $right, y $top to $bottom", (box) => {
  it("fits its box", () => {
    const toy = make();
    toy.resize(box);
    expect(toy.busy()).toBe(false);
    for (const { id } of mod.handles) {
      const s = toy.spot(id);
      if (!s) throw new Error(id);
      expect(s.x - (s.w ?? 0) / 2).toBeGreaterThanOrEqual(box.left);
      expect(s.x + (s.w ?? 0) / 2).toBeLessThanOrEqual(box.right);
      expect(s.y).toBeGreaterThan(box.top);
      expect(s.y).toBeLessThan(box.bottom);
    }
  });

  it("settles after any force, and reset puts it back", () => {
    const toy = make();
    toy.resize(box);
    for (const [turns, flick] of [
      [3, 900],
      [-4, -900],
      [0.3, 700],
      [0.2, -300],
    ] as const) {
      wind(toy, turns, flick);
      expect(settle(toy)).toBeLessThan(4.5);
    }
    for (let i = 0; i < 8; i++) {
      toy.tap("knob");
      toy.tap("tube");
      expect(settle(toy)).toBeLessThan(4.5);
    }
    toy.arrow?.("knob", 1, 0);
    settle(toy);
    toy.reset();
    expect(settle(toy)).toBeLessThan(4.5);
    expect(toy.dirty()).toBe(false);
  });
});
