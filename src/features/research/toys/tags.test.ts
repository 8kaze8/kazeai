import { describe, expect, it } from "vitest";
import type { Inks } from "./pen";
import { toy as mod } from "./tags";
import { reach } from "./tagsBody";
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
const ids = mod.handles.map((h) => h.id);

const inside = (toy: Toy, box: Box) => {
  for (const id of ids) {
    const s = toy.spot(id);
    const turn = s && "turn" in s ? Number(s.turn) : NaN;
    const r = reach(turn);
    expect(s?.x).toBeGreaterThan(box.left + r.x - 1.5);
    expect(s?.x).toBeLessThan(box.right - r.x + 1.5);
    expect(s?.y).toBeGreaterThan(box.top + r.y - 1.5);
    expect(s?.y).toBeLessThan(box.bottom - r.y + 1.5);
  }
};
const settle = (toy: Toy, box: Box) => {
  let t = 0;
  for (; t < 6 && toy.busy(); t += H) {
    toy.step(H);
    inside(toy, box);
  }
  return t;
};

describe.each(BOXES)("tags at x $left to $right, y $top to $bottom", (box) => {
  it("swings hard, stays whole in the box and settles", () => {
    const toy = make();
    toy.resize(box);
    settle(toy, box);
    for (const [vx, vy] of [
      [1100, -800],
      [-1100, -800],
      [900, 800],
    ] as const)
      for (const id of ids) {
        const s = toy.spot(id);
        if (!s) continue;
        toy.grab(id, s, false);
        toy.move({ x: s.x + vx / 40, y: s.y + vy / 40 });
        for (let i = 0; i < 12; i++) toy.step(H);
        toy.drop({ vx, vy });
        expect(settle(toy, box)).toBeLessThan(4.5);
      }
  });

  it("sticks and peels by tapping, and reset clears it", () => {
    const toy = make();
    toy.resize(box);
    expect(toy.dirty()).toBe(false);
    for (const id of ids) {
      toy.tap(id);
      expect(settle(toy, box)).toBeLessThan(4.5);
    }
    expect(toy.dirty()).toBe(true);
    toy.reset();
    expect(settle(toy, box)).toBeLessThan(4.5);
    expect(toy.dirty()).toBe(false);
  });
});
