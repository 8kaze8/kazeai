// @vitest-environment happy-dom
/**
 * The moon's shout spin (P-DEC-11): whole turns that ease out onto the
 * idle pose; it is not a roll, and a roll cuts it short.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { installCanvasStub } from "@/test/dom";
import { createDie, SPIN, spinAngle } from "./die";

type Raf = (t: number) => void;
let queue = new Map<number, Raf>();
let id = 0;
let now = 1000;
const run = (ms: number) => {
  for (let t = 0; t < ms; t += 16) {
    now += 16;
    const q = [...queue.values()];
    queue = new Map();
    q.forEach((f) => f(now));
  }
};

beforeAll(() => {
  installCanvasStub();
  vi.stubGlobal("requestAnimationFrame", (f: Raf) => {
    queue.set(++id, f);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (n: number) => queue.delete(n));
});
afterAll(() => vi.unstubAllGlobals());

const die = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 172;
  return createDie(c, { rnd: () => 0.3 });
};

describe("the moon's spin", () => {
  it("is fast first, then eases onto whole turns", () => {
    expect(spinAngle(0)).toBe(0);
    expect(spinAngle(1) / (2 * Math.PI)).toBeCloseTo(SPIN.turns);
    expect(spinAngle(1.5)).toBe(spinAngle(1));
    const early = spinAngle(0.1) - spinAngle(0);
    const late = spinAngle(1) - spinAngle(0.9);
    expect(early).toBeGreaterThan(late * 20);
  });

  it("spins without rolling, paints each frame, then settles", async () => {
    const d = die();
    const after = vi.fn();
    let settled = false;
    void d.spin({ dir: -1, after }).then(() => (settled = true));
    expect(d.spinning).toBe(true);
    expect(d.busy).toBe(false);
    run(SPIN.ms / 2);
    expect(after).toHaveBeenCalled();
    expect(d.spinning).toBe(true);
    run(SPIN.ms / 2 + 50);
    expect(d.spinning).toBe(false);
    await Promise.resolve();
    expect(settled).toBe(true);
    expect(queue.size).toBe(0);
    d.destroy();
  });

  it("a roll cuts it short; no spin while rolling; destroy stops it", async () => {
    const d = die();
    void d.spin();
    const rolled = d.roll(7);
    expect(d.spinning).toBe(false);
    await d.spin();
    expect(d.spinning).toBe(false);
    run(1000);
    await expect(rolled).resolves.toBe(7);
    void d.spin();
    expect(d.spinning).toBe(true);
    d.destroy();
    expect(d.spinning).toBe(false);
    expect(queue.size).toBe(0);
  });
});
