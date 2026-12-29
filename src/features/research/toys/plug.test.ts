import { describe, expect, it } from "vitest";
import type { Inks } from "./pen";
import { toy as mod } from "./plug";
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
const settle = (toy: Toy, box: Box) => {
  let t = 0;
  for (; t < 8 && toy.busy(); t += H) {
    toy.step(H);
    const s = toy.spot("plug");
    expect(s?.x).toBeGreaterThan(box.left + 8);
    expect(s?.x).toBeLessThan(box.right - 8);
    expect(s?.y).toBeGreaterThan(box.top + 4);
    expect(s?.y).toBeLessThan(box.bottom - 4);
  }
  return t;
};

describe.each(BOXES)("plug at x $left to $right, y $top to $bottom", (box) => {
  const ids = mod.handles.map((h) => h.id);

  it("rests at the start and settles after throws", () => {
    const toy = make();
    toy.resize(box);
    expect(toy.busy()).toBe(false);
    expect(toy.dirty()).toBe(false);
    for (const [vx, vy] of [
      [900, -700],
      [-900, 300],
      [500, 700],
      [0, 0],
    ] as const) {
      const s = toy.spot("plug");
      if (!s) throw new Error("no plug");
      toy.grab("plug", s, false);
      for (let i = 1; i <= 40; i++) {
        toy.move({ x: s.x + (Math.sign(vx) || 1) * i, y: s.y - i });
        toy.step(H);
      }
      toy.drop({ vx, vy });
      expect(settle(toy, box)).toBeLessThan(4.5);
    }
  });

  it("wakes every device by tapping, keeps it on resize, resets", () => {
    const toy = make();
    toy.resize(box);
    for (const id of ids) {
      if (id === "plug" || !toy.spot(id)) continue;
      toy.tap(id);
      expect(settle(toy, box)).toBeLessThan(4.5);
      expect(toy.dirty()).toBe(true);
      expect(toy.spot("plug")?.x).toBeCloseTo(toy.spot(id)?.x ?? 0, 0);
    }
    toy.tap("device1");
    settle(toy, box);
    for (const b of BOXES) {
      toy.resize(b);
      expect(toy.busy()).toBe(false);
      expect(toy.dirty()).toBe(true);
    }
    toy.reset();
    expect(settle(toy, BOXES[5] ?? box)).toBeLessThan(4.5);
    expect(toy.dirty()).toBe(false);
  });
});
