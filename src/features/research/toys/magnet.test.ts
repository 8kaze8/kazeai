import { describe, expect, it } from "vitest";
import { createRng } from "@/engine/rng";
import { boxOf, STEP } from "./kit";
import type { Inks } from "./pen";
import { toy } from "./magnet";

const SIZES = [
  [390, 66, false],
  [320, 44, false],
  [960, 66, false],
  [256, 300, true],
  [340, 300, true],
  [150, 300, true],
  [168, 300, true],
] as const;
const ids = toy.handles.map((q) => q.id);
const make = () =>
  toy.make({ ink: {} as Inks, calm: () => false, wake: () => undefined });
type Made = ReturnType<typeof make>;

function rest(t: Made) {
  let s = 0;
  for (; s < 8 && t.busy(); s += STEP) t.step(STEP);
  return s;
}

describe("the magnet toy", () => {
  it.each(SIZES)("keeps still, in and usable at %i x %i", (w, h, side) => {
    const box = boxOf(w, h, side);
    const t = make();
    t.resize(box);
    expect(t.busy()).toBe(false);
    expect(t.dirty()).toBe(false);
    const rnd = createRng(7);
    const inside = () => {
      for (const id of ids) {
        const s = t.spot(id);
        if (!s) continue;
        expect(Number.isFinite(s.x + s.y)).toBe(true);
        expect(s.x).toBeGreaterThanOrEqual(box.left - 1);
        expect(s.x).toBeLessThanOrEqual(box.right + 1);
        expect(s.y).toBeGreaterThanOrEqual(box.top - 1);
        expect(s.y).toBeLessThanOrEqual(box.bottom + 1);
      }
    };
    for (let n = 0; n < 60; n++) {
      const id = ids[Math.floor(rnd() * ids.length)] ?? "";
      const s = t.spot(id);
      if (s && rnd() < 0.6) {
        t.grab(id, s, false);
        for (let i = 0; i < 20; i++) {
          t.move({ x: s.x + (rnd() - 0.5) * w, y: s.y + (rnd() - 0.5) * h });
          for (let k = 0; k < 4; k++) t.step(STEP);
        }
        t.drop({ vx: (rnd() - 0.5) * 6000, vy: (rnd() - 0.5) * 6000 });
      } else if (s) t.tap(id);
      for (let k = rnd() * 200; k > 0; k--) t.step(STEP);
      inside();
    }
    expect(rest(t)).toBeLessThan(4.5);
    inside();
    expect(ids.some((id) => t.spot(id))).toBe(true);
    t.resize(boxOf(side ? 170 : 330, side ? 300 : 44, side));
    rest(t);
    t.reset();
    expect(rest(t)).toBeLessThan(4.5);
    expect(t.dirty()).toBe(false);
  });
});
