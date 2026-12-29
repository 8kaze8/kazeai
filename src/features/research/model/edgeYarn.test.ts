import { describe, expect, it } from "vitest";
import { finishedChapters, pickSpot, reactionFor } from "./edgeYarn";

describe("the yarn beside a post", () => {
  it("opens a new reaction with every finished chapter, Alba's last", () => {
    const all = Array.from({ length: 11 }, (_, n) =>
      JSON.stringify(reactionFor(n, 10)),
    );
    expect(new Set(all).size).toBe(11);
    expect(reactionFor(0, 10)).toEqual({ kind: "sway" });
    expect(reactionFor(10, 10)).toEqual({ kind: "caught" });
  });

  it("counts chapters read to their end, not skipped ones", () => {
    const ids = ["a", "b", "c"];
    expect(finishedChapters(ids, [], "", false)).toBe(0);
    expect(finishedChapters(ids, ["a"], "a", false)).toBe(0);
    expect(finishedChapters(ids, ["a", "b"], "b", false)).toBe(1);
    expect(finishedChapters(ids, ["a", "c"], "c", true)).toBe(2);
    expect(finishedChapters(ids, ids, "c", true)).toBe(3);
  });

  it("never moves the ball while it is in view", () => {
    const spots = [100, 500, 900, 1300].map((top) => ({
      top,
      bottom: top + 44,
    }));
    const at = (top: number) => ({ top, bottom: top + 600 });
    expect(pickSpot(spots, 0, at(0), true)).toBe(0);
    expect(pickSpot(spots, 0, at(200), true)).toBe(2);
    expect(pickSpot(spots, 0, at(1200), true)).toBe(3);
    expect(pickSpot(spots, 3, at(600), false)).toBe(1);
    expect(pickSpot(spots, 3, at(0), false)).toBe(0);
  });
});
