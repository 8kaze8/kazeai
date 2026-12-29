import { describe, expect, it } from "vitest";
import { toy as mod } from "./cables";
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
const ids = mod.handles.map((h) => h.id);
const settle = (toy: Toy, box: Box) => {
  let t = 0;
  for (; t < 8 && toy.busy(); t += H) {
    toy.step(H);
    for (const id of ids) {
      const s = toy.spot(id);
      expect(s?.x).toBeGreaterThan(box.left);
      expect(s?.x).toBeLessThan(box.right);
      expect(s?.y).toBeGreaterThan(box.top);
      expect(s?.y).toBeLessThan(box.bottom);
    }
  }
  return t;
};

describe.each(BOXES)(
  "cables at x $left to $right, y $top to $bottom",
  (box) => {
    it("rests at the start, settles after throws, resets", () => {
      const toy = make();
      toy.resize(box);
      expect(toy.busy()).toBe(false);
      expect(toy.dirty()).toBe(false);
      for (const id of ids) {
        const s = toy.spot(id);
        if (!s) continue;
        toy.grab(id, s, false);
        for (let i = 1; i <= 30; i++) {
          toy.move({ x: s.x + i, y: s.y + i * 1.2 });
          toy.step(H);
        }
        toy.drop({ vx: 900, vy: -700 });
        expect(settle(toy, box)).toBeLessThan(4.5);
      }
      toy.reset();
      expect(toy.dirty()).toBe(false);
      expect(settle(toy, box)).toBeLessThan(4.5);
    });

    it("goes to a free socket by tapping, and back in after a pull", () => {
      const toy = make();
      toy.resize(box);
      for (const id of ids) {
        toy.tap(id);
        expect(settle(toy, box)).toBeLessThan(4.5);
      }
      expect(toy.dirty()).toBe(true);
      const seated = toy.spot("plug1");
      expect(toy.arrow?.("plug1", 0, 1)).toBe(true);
      expect(settle(toy, box)).toBeLessThan(4.5);
      expect(toy.spot("plug1")?.y).toBeGreaterThan(seated?.y ?? 0);
      expect(toy.arrow?.("plug1", 0, -1)).toBe(true);
      expect(settle(toy, box)).toBeLessThan(4.5);
      expect(toy.arrow?.("plug1", 0, -1)).toBe(false);
    });
  },
);
