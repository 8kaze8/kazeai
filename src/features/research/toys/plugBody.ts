/** The moving parts of the plug toy: its stiff cable and what devices do. */
import { clamp } from "@/engine/math";
import { bounce, type Bead } from "./cord";
import { block, type Inks } from "./pen";
import { BLUR, type Device } from "./plugArt";
import type { Point } from "./types";

/** The cable, then the plug's neck, then its tip. */
export const BEADS = 12;

export interface Hand {
  at: Point;
  from: Point;
  /** Where it took hold, from the plug's middle; it fades. */
  grip: Point;
  vx: number;
  vy: number;
  tilt: number;
  /** The socket it just left: not caught again until it is away. */
  left: number | null;
  /** A tap: the device it goes to by itself, or only "out". */
  auto: number | "out" | null;
  age: number;
}

/** A device that the hand rocks. */
export interface Shake {
  i: number;
  from: Point;
  at: Point;
}

/** One step of a device; `pull`: how its plug is strained. */
export const live = (
  d: Device,
  h: number,
  held: Shake | null,
  pull: Point | null,
) => {
  d.t = Math.min(99, d.t + h);
  d.power = clamp(d.power + (d.on ? 5 : -1.1) * h, 0, 1);
  if (d.on) d.spin += (24 - d.spin) * 2.4 * h;
  else d.spin = Math.max(0, d.spin - (d.spin * 1.3 + 2.4) * h);
  // Once it is a blur there is nothing left to turn.
  if (!d.on || d.t < BLUR) d.turn = (d.turn + d.spin * h) % (Math.PI * 2);
  const out = d.on ? (d.t > 0.25 ? 1 : 0) : d.power > 0.55 ? 1 : 0;
  bounce(d.open, out, 330, d.on ? 11 : 26, h);
  const soft = (v: number, most: number) => most * Math.tanh(v / most / 3);
  const tx = held ? soft(held.at.x - held.from.x, 6) : 0;
  const ty = held ? soft(held.at.y - held.from.y, 3) : 0;
  // It is lifted a little by a plug that does not want to come out.
  bounce(d.dx, tx + (pull ? pull.x * 0.5 : 0), 1000, 24, h);
  bounce(d.dy, ty + (pull ? pull.y * 0.45 : 0), 1300, 30, h);
  d.dx.at = clamp(d.dx.at, -6, 6);
  d.dy.at = clamp(d.dy.at, -5, 2);
};

/** Thick cable does not fold: beads two apart keep away. */
export const stiffen = (beads: readonly Bead[], len: number) => {
  const want = (len / (BEADS - 2)) * 1.8;
  for (let i = 0; i < BEADS - 3; i++) {
    const a = beads[i];
    const b = beads[i + 2];
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const far = Math.hypot(dx, dy) || 0.01;
    const sum = a.give + b.give;
    if (far >= want || !sum) continue;
    const f = ((want - far) / far / sum) * 0.12;
    a.x -= dx * f * a.give;
    a.y -= dy * f * a.give;
    b.x += dx * f * b.give;
    b.y += dy * f * b.give;
  }
};

export function drawSpark(
  g: CanvasRenderingContext2D,
  ink: Inks,
  tip: Point,
  spark: number,
  cell: number,
) {
  const r = (0.2 - spark) * 100 + 5 * cell;
  for (const [x, y] of [
    [-1, -0.2],
    [-0.8, -0.7],
    [0.8, -0.7],
    [1, -0.2],
  ] as const)
    block(
      g,
      tip.x + x * r - cell,
      tip.y + y * r - cell,
      cell * 2,
      cell * 2,
      ink.lime,
    );
}

export const newHand = (at: Point, p: Point, auto: Hand["auto"]): Hand => ({
  at,
  from: at,
  grip: { x: at.x - p.x, y: at.y - p.y },
  vx: 0,
  vy: 0,
  tilt: 0,
  left: null,
  auto,
  age: 0,
});

/** The nearest socket within `far` px, but not this one. */
export function closest(
  seats: readonly Point[],
  p: Point,
  far: number,
  not: number | null,
): number | null {
  let best: number | null = null;
  for (const [i, q] of seats.entries()) {
    if (i === not) continue;
    const s = Math.hypot(q.x - p.x, q.y - p.y);
    if (s >= far) continue;
    far = s;
    best = i;
  }
  return best;
}
