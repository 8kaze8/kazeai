import { describe, expect, it } from "vitest";
import {
  BLAST_TIMING,
  blastLength,
  flight,
  planBlast,
  pose,
  waveArrival,
  type Kick,
} from "./blast";

const WAVE = { reach: 1600, ms: 1100 };
const ORIGIN = { x: 800, y: 700 };
/** Pieces up and to the left of her mouth, near to far. */
const PIECES = [
  { x: 600, y: 500 },
  { x: 400, y: 300 },
  { x: 100, y: 150 },
];
const fixed = (v: number) => () => v;

describe("the shout's text blast (P-DEC-11)", () => {
  it("the wave reaches a piece when its front ring does", () => {
    expect(waveArrival(0, 1000, 1100)).toBe(0);
    expect(waveArrival(1000, 1000, 1100)).toBeCloseTo(1100);
    expect(waveArrival(5000, 1000, 1100)).toBeCloseTo(1100);
    // easeOutCubic: half the reach in well under half the time
    expect(waveArrival(500, 1000, 1100)).toBeLessThan(300);
    expect(waveArrival(300, 1000, 1100)).toBeLessThan(
      waveArrival(600, 1000, 1100),
    );
  });

  it("near pieces are hit first and go home first; away from her, apart", () => {
    const kicks = planBlast(PIECES, ORIGIN, WAVE, fixed(0.5));
    const [a, b, c] = kicks as [Kick, Kick, Kick];
    expect(a.delay).toBeLessThan(b.delay);
    expect(b.delay).toBeLessThan(c.delay);
    expect(a.back).toBe(BLAST_TIMING.back);
    expect(c.back).toBeCloseTo(BLAST_TIMING.back + BLAST_TIMING.backStagger);
    for (const k of kicks) expect(k.delay).toBeLessThan(k.back);
    // on the whole, away from her mouth (up and left of it)...
    expect(a.vx + b.vx + c.vx).toBeLessThan(0);
    expect(a.vy + b.vy + c.vy).toBeLessThan(0);
    // ...and the sign bursts apart: the outer pieces part ways
    expect(c.vx).toBeLessThan(a.vx);
    expect(c.vy).toBeLessThan(a.vy);
  });

  it("flies with the air slowing it and a slight pull down", () => {
    const k: Kick = { delay: 0, back: 2100, vx: -900, vy: -500, spin: 400 };
    expect(flight(k, 0)).toEqual({ x: 0, y: 0, r: 0 });
    const p1 = flight(k, 0.5);
    const p2 = flight(k, 1);
    const p3 = flight(k, 2);
    // still going left, ever slower
    expect(p2.x).toBeLessThan(p1.x);
    expect(p1.x - p2.x).toBeGreaterThan(p2.x - p3.x);
    // up first, then the pull wins
    expect(p1.y).toBeLessThan(0);
    expect(p3.y).toBeGreaterThan(p2.y);
    // not to the moon: a few hundred px, a turn at most
    expect(Math.abs(p3.x)).toBeLessThan(400);
    expect(Math.abs(p3.r)).toBeLessThan(360);
  });

  it("stays home until hit, settles back exactly, without jumps", () => {
    const kicks = planBlast(PIECES, ORIGIN, WAVE, fixed(0.9));
    const end = blastLength(kicks);
    expect(end).toBeGreaterThan(2500);
    expect(end).toBeLessThan(3600);
    for (const k of kicks) {
      expect(pose(k, k.delay - 1)).toEqual({ x: 0, y: 0, r: 0 });
      expect(pose(k, k.back + BLAST_TIMING.home)).toEqual({
        x: 0,
        y: 0,
        r: 0,
      });
      expect(pose(k, end + 500)).toEqual({ x: 0, y: 0, r: 0 });
      // the turn home starts where the flight is, then gets there smoothly
      const at = flight(k, (k.back - k.delay) / 1000);
      const p = pose(k, k.back);
      expect(p.x).toBeCloseTo(at.x);
      expect(p.y).toBeCloseTo(at.y);
      let prev = pose(k, 0);
      let far = 0;
      for (let t = 0; t <= end; t += 16) {
        const q = pose(k, t);
        far = Math.max(far, Math.hypot(q.x, q.y));
        // never more than a frame's worth of a fast kick
        expect(Math.hypot(q.x - prev.x, q.y - prev.y)).toBeLessThan(24);
        prev = q;
      }
      expect(far).toBeGreaterThan(80);
    }
  });

  it("is back about 2–2.5 s after the shout, the whole thing in ~3 s", () => {
    const kicks = planBlast(PIECES, ORIGIN, WAVE, Math.random);
    for (const k of kicks) {
      expect(k.back).toBeGreaterThanOrEqual(2000);
      expect(k.back).toBeLessThanOrEqual(2500);
    }
    expect(blastLength(kicks)).toBeLessThanOrEqual(
      BLAST_TIMING.back + BLAST_TIMING.backStagger + BLAST_TIMING.home,
    );
    expect(blastLength([])).toBe(0);
  });
});
