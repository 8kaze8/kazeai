import { describe, expect, it } from "vitest";
import {
  hopOut,
  inBin,
  newPage,
  PAGES,
  release,
  resting,
  settle,
  toss,
  type Page,
  type World,
} from "./paperToss";

const w: World = {
  left: 0,
  right: 264,
  floor: 300,
  r: 15,
  g: 1900,
  bin: { x: 224, top: 224, bottom: 296, rim: 36, foot: 28 },
};
const page = (id = 0): Page => ({ ...newPage(id, w), x: 44, y: 60 });

describe("the paper pile", () => {
  it("a true throw lands in the bin, a wild one on the floor", () => {
    const good = page();
    toss(good, w, 0);
    settle([good], w);
    expect(inBin(good, w)).toBe(true);

    const short = page();
    release(short, w, 60, 0);
    settle([short], w);
    expect(inBin(short, w)).toBe(false);
    expect(short.y).toBeCloseTo(w.floor - w.r, 0);
  });

  it("a page can come out of the bin and be thrown in again", () => {
    const p = page();
    toss(p, w, 0);
    settle([p], w);
    hopOut(p, w, -1);
    settle([p], w);
    expect(inBin(p, w)).toBe(false);
    toss(p, w, 0);
    settle([p], w);
    expect(inBin(p, w)).toBe(true);
  });

  it("all the pages come to rest, inside the walls", () => {
    const pages = Array.from({ length: PAGES }, (_, i) => page(i));
    pages.forEach((p, i) => {
      toss(p, w, ((i * 7) % 11) / 5 - 1);
      settle(pages, w);
    });
    expect(resting(pages)).toBe(true);
    for (const p of pages) {
      expect(p.x).toBeGreaterThanOrEqual(w.left);
      expect(p.x).toBeLessThanOrEqual(w.right);
      expect(p.y).toBeLessThanOrEqual(w.floor);
    }
  });

  it("the hardest throw does not pass through a wall", () => {
    const p = page();
    release(p, w, 1e6, 0);
    settle([p], w);
    expect(p.x).toBeLessThanOrEqual(w.right - w.r * 0.5);
    expect(p.asleep).toBe(true);
  });
});
