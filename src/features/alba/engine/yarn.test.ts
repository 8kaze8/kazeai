import { describe, expect, it } from "vitest";
import { makeRope, ROPE_LINK, stepRope } from "./yarn";

describe("yarn rope (verlet)", () => {
  it("pins the first node under the ball and keeps ~10px links while hanging", () => {
    const rope = makeRope(200, 100, 30);
    for (let i = 0; i < 240; i++) stepRope(rope, 200, 100, 20, 1 / 60, 10000);
    expect(rope[0]).toMatchObject({ x: 200, y: 112 });
    const links = rope.slice(1).map((b, i) => {
      const a = rope[i] ?? b;
      return Math.hypot(b.x - a.x, b.y - a.y);
    });
    // 8 relaxation passes: a slightly elastic thread (prototype behaviour)
    const mean = links.reduce((s, l) => s + l, 0) / links.length;
    expect(mean).toBeGreaterThan(ROPE_LINK * 0.98);
    expect(mean).toBeLessThan(ROPE_LINK * 1.15);
    expect(Math.max(...links)).toBeLessThan(ROPE_LINK * 1.3);
    // it hangs: the tail is below the ball
    expect(rope.at(-1)?.y ?? 0).toBeGreaterThan(200);
  });
  it("lies on the floor instead of going through it", () => {
    const rope = makeRope(200, 100, 30);
    for (let i = 0; i < 240; i++) stepRope(rope, 200, 100, 20, 1 / 60, 160);
    for (const n of rope.slice(1)) expect(n.y).toBeLessThanOrEqual(158 + 1e-9);
  });
  it("drapes over letters (radius 30)", () => {
    const rope = makeRope(100, 0, 30);
    const drape = { cx: 100, cy: 80 };
    for (let i = 0; i < 240; i++)
      stepRope(rope, 100, 0, 20, 1 / 60, 1000, [drape]);
    for (const n of rope.slice(1))
      expect(Math.hypot(n.x - drape.cx, n.y - drape.cy)).toBeGreaterThanOrEqual(
        29.5,
      );
  });
});
