import { describe, expect, it } from "vitest";
import { createRng } from "@/engine/rng";
import { boxOf, STEP } from "./kit";
import type { Inks } from "./pen";
import { toy } from "./pigeon";

const SIZES = [
  [390, 66, false],
  [320, 44, false],
  [960, 66, false],
  [256, 300, true],
  [340, 300, true],
  [150, 300, true],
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

describe("the pigeon toy", () => {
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

  it.each(SIZES)(
    "takes a tap on one still coming out at %i x %i",
    (w, h, side) => {
      const t = make();
      t.resize(boxOf(w, h, side));
      t.tap("a");
      rest(t);
      for (const wait of [0, 5, 20, 60]) {
        t.tap("a");
        for (let k = 0; k < wait; k++) t.step(STEP);
        t.tap("a");
        expect(rest(t)).toBeLessThan(4.5);
      }
    },
  );

  it("files an envelope on a tap and gives it back on the next", () => {
    const t = make();
    t.resize(boxOf(390, 66, false));
    // The cabinet takes the last 100 px, from 286.
    t.tap("d");
    rest(t);
    expect(t.spot("d")?.x).toBeGreaterThan(310);
    t.tap("d");
    rest(t);
    expect(t.spot("d")?.x).toBeLessThan(300);
  });

  it("finds a free pigeonhole for each tap, past full ones", () => {
    const t = make();
    t.resize(boxOf(256, 300, true));
    for (const id of ["a", "d", "b", "e"]) {
      // An earlier one may have knocked it in already.
      if ((t.spot(id)?.y ?? 0) > 110) t.tap(id);
      rest(t);
      expect(t.spot(id)?.y).toBeLessThan(110);
    }
  });

  it("leaves each filed envelope a part of its own to hold", () => {
    const t = make();
    t.resize(boxOf(390, 66, false));
    for (const id of ["a", "b", "c", "d"]) {
      if ((t.spot(id)?.x ?? 0) < 286) t.tap(id);
      rest(t);
    }
    const at = ["a", "b", "c", "d"].map((id) => t.spot(id));
    for (const [i, s] of at.entries())
      for (const o of at.slice(i + 1)) {
        if (!s || !o) throw new Error("no handle");
        expect(s.x).toBeGreaterThan(286);
        expect(
          Math.max(Math.abs(s.x - o.x), Math.abs(s.y - o.y)),
        ).toBeGreaterThanOrEqual(20);
      }
  });
});
