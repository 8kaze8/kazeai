/**
 * Alba's rig, framework-free and pure: two-bone IK, the pose springs, the
 * 10-segment tail chain and the landing squash (alba.js `animate`/`render`).
 */
import { clamp, DEG, lerp } from "@/engine/math";
import { POSE_KEYS, type PoseParams } from "./poses";

export type Pt = readonly [number, number];

export const mix = (a: Pt, b: Pt, t: number): [number, number] => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];

/**
 * Two-bone IK: the joint between `a` and `b` for bone lengths l1, l2,
 * bending to side `dir` (±1). Out of reach → the straight-line point.
 */
export function ik(
  a: Pt,
  b: Pt,
  l1: number,
  l2: number,
  dir: number,
): [number, number] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.max(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.1);
  const ux = dx / d;
  const uy = dy / d;
  if (d >= l1 + l2) return mix(a, b, l1 / (l1 + l2));
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
  return [a[0] + ux * k - uy * h * dir, a[1] + uy * k + ux * h * dir];
}

/** Spring stiffness/damping for a pose key (`K`, `C` in alba.js). */
export function springFor(
  key: keyof PoseParams,
  soft: boolean,
): { K: number; C: number } {
  const K =
    key === "eye"
      ? 900
      : key === "pitch" || key === "pup" || key === "ear"
        ? 260
        : soft
          ? 90
          : 230;
  const C = key === "eye" ? 60 : soft ? 15 : 22;
  return { K, C };
}

/** One explicit-Euler substep of every pose spring toward target T. */
export function stepPose(
  p: PoseParams,
  v: PoseParams,
  T: Readonly<PoseParams>,
  h: number,
  soft: boolean,
): void {
  for (const k of POSE_KEYS) {
    const { K, C } = springFor(k, soft);
    v[k] += ((T[k] - p[k]) * K - v[k] * C) * h;
    p[k] += v[k] * h;
  }
}

export interface Squash {
  sq: number;
  sqv: number;
}

/** Landing squash spring substep. */
export function stepSquash(s: Squash, h: number): void {
  s.sqv += (-s.sq * 320 - s.sqv * 20) * h;
  s.sq += s.sqv * h;
}

export const TAIL_SEGMENTS = 10;

/**
 * One substep of the tail chain: each segment's angle springs toward the
 * pose curve t0→t1→t2, plus a travelling wave and a fall/jump lag.
 * `vyU` is vertical speed in cat units (vy / U).
 */
export function stepTail(
  tail: number[],
  tv: number[],
  p: Readonly<PoseParams>,
  time: number,
  sleeping: boolean,
  vyU: number,
  h: number,
): void {
  for (let i = 0; i < TAIL_SEGMENTS; i++) {
    const u = i / 9;
    let a =
      (u < 0.5 ? lerp(p.t0, p.t1, u * 2) : lerp(p.t1, p.t2, u * 2 - 1)) * DEG;
    a +=
      Math.sin(time * (sleeping ? 0.9 : 2.2) - u * 2.4) * 0.1 * u -
      clamp(vyU * 0.0009, -0.5, 0.6) * u;
    const k = lerp(170, 55, u);
    const c = lerp(17, 8.5, u);
    const ti = tail[i] ?? 0;
    const vi = (tv[i] ?? 0) + ((a - ti) * k - (tv[i] ?? 0) * c) * h;
    tv[i] = vi;
    tail[i] = ti + vi * h;
  }
}

/** The tail at rest for a pose (used by still renders). */
export function restTail(p: Readonly<PoseParams>): number[] {
  return Array.from({ length: TAIL_SEGMENTS }, (_, i) => {
    const u = i / 9;
    return (
      (u < 0.5 ? lerp(p.t0, p.t1, u * 2) : lerp(p.t1, p.t2, u * 2 - 1)) * DEG
    );
  });
}
