/**
 * A rope of beads for the toys that hang on one: position is what it knows,
 * speed is the way since the last step. A bead with `give` 0 is held in
 * place by something else.
 */
import { clamp } from "@/engine/math";
import type { Box, Point } from "./types";

export interface Bead extends Point {
  /** Where it was one step ago. */
  px: number;
  py: number;
  /** How easily it is moved: 0 pinned, 1 string, less is heavier. */
  give: number;
}

export interface Pull {
  /** The length of every link, and of the first and last if they are others. */
  gap: number;
  first?: number;
  last?: number;
  gravity: number;
  /** Air, per second. */
  drag: number;
  rounds: number;
}

/** Faster than this and a bead could jump over things. */
const FASTEST = 1500;

export const makeCord = (n: number): Bead[] =>
  Array.from({ length: n }, () => ({ x: 0, y: 0, px: 0, py: 0, give: 1 }));

/** Puts a bead somewhere without giving it any speed. */
export function put(b: Bead, x: number, y: number) {
  b.x = b.px = x;
  b.y = b.py = y;
}

/** Moves a held bead, so that it keeps the speed when it is let go. */
export function carry(b: Bead, x: number, y: number) {
  b.px = b.x;
  b.py = b.y;
  b.x = x;
  b.y = y;
}

export function kick(b: Bead, vx: number, vy: number, h: number) {
  b.px -= clamp(vx, -FASTEST, FASTEST) * h;
  b.py -= clamp(vy, -FASTEST, FASTEST) * h;
}

/** Lays the cord in a straight line. */
export function lay(beads: readonly Bead[], a: Point, b: Point) {
  beads.forEach((q, i) => {
    const t = i / Math.max(1, beads.length - 1);
    put(q, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
  });
}

export function keepIn(b: Bead, box: Box, pad: number) {
  const x = clamp(b.x, box.left + pad, box.right - pad);
  const y = clamp(b.y, box.top, box.bottom - pad);
  if (x !== b.x) b.px = b.x = x;
  if (y !== b.y) {
    b.y = b.py = y;
    // The floor is rough.
    b.px += (b.x - b.px) * 0.12;
  }
}

/** One step of the whole cord. */
export function swing(
  beads: readonly Bead[],
  h: number,
  o: Pull,
  box: Box,
  pad = 1,
) {
  for (const b of beads) {
    if (!b.give) continue;
    let dx = b.x - b.px;
    let dy = b.y - b.py;
    const v = Math.hypot(dx, dy) / h;
    // Slow things stick a little more, so that a sway comes to an end.
    const k = Math.max(0, 1 - (o.drag + 5 * Math.max(0, 1 - v / 24)) * h);
    const cap = v > FASTEST ? FASTEST / v : 1;
    dx *= k * cap;
    dy *= k * cap;
    b.px = b.x;
    b.py = b.y;
    b.x += dx;
    b.y += dy + o.gravity * h * h;
  }
  for (let r = 0; r < o.rounds; r++)
    for (let i = 1; i < beads.length; i++) {
      const a = beads[i - 1];
      const b = beads[i];
      if (!a || !b) continue;
      const sum = a.give + b.give;
      if (!sum) continue;
      const stiff =
        i === 1 ? o.first : i === beads.length - 1 ? o.last : undefined;
      const rigid = stiff !== undefined;
      const want = stiff ?? o.gap;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const far = Math.hypot(dx, dy) || 0.001;
      // String can be slack, never too long.
      if (!rigid && far < want) continue;
      const f = (far - want) / far / sum;
      a.x += dx * f * a.give;
      a.y += dy * f * a.give;
      b.x -= dx * f * b.give;
      b.y -= dy * f * b.give;
    }
  for (const b of beads) if (b.give) keepIn(b, box, pad);
}

/** The speed of its fastest bead, px/s. */
export const fastest = (beads: readonly Bead[], h: number) =>
  beads.reduce((m, b) => Math.max(m, Math.hypot(b.x - b.px, b.y - b.py)), 0) /
  h;

/** A number on a spring: a jolt, a tilt, a squash. */
export interface Bounce {
  at: number;
  v: number;
}

export function bounce(b: Bounce, to: number, k: number, c: number, h: number) {
  b.v += ((to - b.at) * k - b.v * c) * h;
  b.at += b.v * h;
}

export const calmed = (b: Bounce, to = 0, eps = 0.05) =>
  Math.abs(b.at - to) < eps && Math.abs(b.v) < eps * 30;
