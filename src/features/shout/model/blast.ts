/**
 * The shout's text blast, as numbers (P-DEC-11): when the pixel wave
 * reaches a piece of the Roof's sign (a letter of the heading, a word of
 * the lead, a button) it is pushed away from Alba's mouth and bursts away
 * from the sign's middle, slowed by air and pulled down a little,
 * spinning (mostly on screen: the sign sits near an edge, and a blast
 * nobody sees is no blast); after ~2 s every piece drifts back
 * and lands exactly where it was. Pure: the engine (`engine/blast.ts`)
 * measures the pieces once and writes `pose()` into their transforms.
 */
import { clamp } from "@/engine/math";

/** When things happen, ms after the shout. */
export const BLAST_TIMING = {
  /** The first pieces start home. */
  back: 2100,
  /** The last piece hit starts home this much later. */
  backStagger: 360,
  /** How long the drift home takes. */
  home: 820,
  /** A random extra wait before a piece is hit. */
  jitter: 40,
} as const;

/** The air (per second), the pull (px/s²) and the kick. */
export const BLAST_PHYSICS = {
  drag: 2.6,
  gravity: 420,
  /** The push away from her mouth, px/s. */
  push: [260, 440],
  /** The burst away from the sign's middle, px/s. */
  burst: [160, 420],
  /** Spin range, degrees per second (either way). */
  spin: [200, 520],
  /** How far the burst may stray from straight out, rad. */
  spread: 0.6,
  /** An extra upward kick, px/s. */
  lift: 120,
} as const;

export interface PieceBox {
  /** Centre, page px. */
  x: number;
  y: number;
}

export interface Kick {
  /** Hit (starts flying), ms after the shout. */
  delay: number;
  /** Starts home, ms after the shout. */
  back: number;
  /** Kick velocity, px/s. */
  vx: number;
  vy: number;
  /** Spin, degrees per second. */
  spin: number;
}

export interface Pose {
  x: number;
  y: number;
  /** Degrees. */
  r: number;
}

const HOME: Pose = { x: 0, y: 0, r: 0 };

/**
 * When the wave's front ring (radius `easeOutCubic(t / waveMs) · reach`)
 * gets `d` px from the mouth, ms. Past its reach: when it ends.
 */
export function waveArrival(d: number, reach: number, waveMs: number): number {
  const k = clamp(d / Math.max(1, reach), 0, 1);
  return (1 - Math.cbrt(1 - k)) * waveMs;
}

/** One kick per piece, away from `origin`, timed to the wave. */
export function planBlast(
  pieces: readonly PieceBox[],
  origin: { x: number; y: number },
  wave: { reach: number; ms: number },
  rnd: () => number = Math.random,
): Kick[] {
  const P = BLAST_PHYSICS;
  const T = BLAST_TIMING;
  const between = (r: readonly [number, number]) =>
    r[0] + (r[1] - r[0]) * rnd();
  const n = Math.max(1, pieces.length);
  const cx = pieces.reduce((s, p) => s + p.x, 0) / n;
  const cy = pieces.reduce((s, p) => s + p.y, 0) / n;
  const hits = pieces.map((p) => {
    const dx = p.x - origin.x;
    const dy = p.y - origin.y;
    return {
      a: Math.atan2(dy, dx),
      // out from the middle (the middle piece: any way)
      out:
        p.x === cx && p.y === cy
          ? rnd() * 2 * Math.PI
          : Math.atan2(p.y - cy, p.x - cx),
      at: waveArrival(Math.hypot(dx, dy), wave.reach, wave.ms),
    };
  });
  const first = Math.min(...hits.map((h) => h.at));
  const last = Math.max(...hits.map((h) => h.at));
  const span = Math.max(1, last - first);
  return hits.map(({ a, out, at }) => {
    const push = between(P.push);
    const q = out + (rnd() * 2 - 1) * P.spread;
    const burst = between(P.burst);
    return {
      delay: at + rnd() * T.jitter,
      // first hit, first home
      back: T.back + ((at - first) / span) * T.backStagger,
      vx: Math.cos(a) * push + Math.cos(q) * burst,
      vy: Math.sin(a) * push + Math.sin(q) * burst - P.lift,
      spin: between(P.spin) * (rnd() < 0.5 ? -1 : 1),
    };
  });
}

/**
 * Free flight `tau` s after the hit: velocity decays with the air
 * (`dv/dt = g − k·v`), the spin with it.
 */
export function flight(k: Kick, tau: number): Pose {
  const { drag: D, gravity: G } = BLAST_PHYSICS;
  if (tau <= 0) return HOME;
  const e = (1 - Math.exp(-D * tau)) / D;
  return {
    x: k.vx * e,
    y: (G / D) * tau + (k.vy - G / D) * e,
    r: k.spin * e,
  };
}

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/**
 * Where a piece is (offset from home) `t` ms after the shout. The flight
 * keeps going while it is drawn home, so it does not stop dead first; at
 * `back + home` it is exactly home.
 */
export function pose(k: Kick, t: number): Pose {
  if (t <= k.delay) return HOME;
  const home = clamp((t - k.back) / BLAST_TIMING.home, 0, 1);
  if (home >= 1) return HOME;
  const f = flight(k, (t - k.delay) / 1000);
  const s = 1 - easeInOutCubic(home);
  return { x: f.x * s, y: f.y * s, r: f.r * s };
}

/** When the last piece is home, ms after the shout. */
export function blastLength(kicks: readonly Kick[]): number {
  return kicks.reduce(
    (m, k) => Math.max(m, Math.max(k.back, k.delay) + BLAST_TIMING.home),
    0,
  );
}
