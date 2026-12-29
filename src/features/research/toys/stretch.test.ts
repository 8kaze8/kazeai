import { describe, expect, it } from "vitest";
import { boxOf, STEP } from "./kit";
import type { Inks } from "./pen";
import { toy } from "./stretch";

const SIZES = [
  [390, 66, false],
  [320, 44, false],
  [150, 300, true],
  [168, 300, true],
  [256, 300, true],
] as const;

/** Draws into nothing and hands back the words on the button. */
function words(t: ReturnType<typeof toy.make>) {
  const said: string[] = [];
  const g = new Proxy(
    {},
    {
      get: (_, k) =>
        k === "fillText"
          ? (s: string) => said.push(s)
          : k === "measureText"
            ? () => ({ width: 60 })
            : k === "getTransform"
              ? () => ({ a: 1 })
              : () => undefined,
      set: () => true,
    },
  );
  t.draw(g as CanvasRenderingContext2D);
  return said.join(" ");
}

describe("the rubber button", () => {
  it.each(SIZES)("pulls through every language, %ix%i", (w, h, side) => {
    for (const id of ["left", "right"]) {
      const t = toy.make({ ink: {} as Inks, calm: () => false, wake() {} });
      t.resize(boxOf(w, h, side));
      const seen = new Set([words(t)]);
      const from = t.spot(id);
      if (!from) throw new Error("no handle");
      t.grab(id, from, false);
      const dir = id === "left" ? -1 : 1;
      for (let i = 1; i <= 60; i++) {
        t.move({ x: from.x + dir * i, y: from.y });
        for (let k = 0; k < 8; k++) t.step(STEP);
        seen.add(words(t));
      }
      expect([...seen]).toEqual([
        "Buy",
        "Satın al",
        "Jetzt kaufen",
        "Comprar ahora",
      ]);
      t.drop({ vx: 0, vy: 0 });
      let s = 0;
      for (; s < 6 && t.busy(); s += STEP) t.step(STEP);
      expect(s).toBeLessThan(4);
      expect(words(t)).toBe("Comprar ahora");
      t.reset();
      expect(words(t)).toBe("Buy");
    }
  });
});
