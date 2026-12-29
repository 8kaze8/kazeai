/** The pigeonhole toy's envelopes: their shape, pictures and knocks. */
import { clamp } from "@/engine/math";
import { sprite, type Inks, type Sprite } from "./pen";
import type { Box, Point } from "./types";

/** The fastest an envelope turns, rad/s. */
export const SPIN = 15;

/** An envelope from behind, `w` by `h` cells: flap, folds and a seal. */
function envelope(w: number, h: number): string[] {
  const mid = (w - 1) / 2;
  const point = Math.floor(h / 2);
  return Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => {
      const rim = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      if (rim) return "n";
      const in2 = Math.abs(x - mid);
      if (in2 <= 1.5 && Math.abs(y - point) <= 1) return y < point ? "l" : "c";
      const edge = Math.round(point * (1 - in2 / mid));
      if (y === edge) return "f";
      if (y === h - 2) return "d";
      return y < edge ? "p" : "h";
    }).join(""),
  );
}

/** One for each envelope, told apart by the seal. */
export function envelopes(
  ink: Inks,
  w: number,
  h: number,
  cell: number,
): Sprite[] {
  const rows = envelope(w, h);
  return [ink.coral, ink.mint, ink.amber, ink.lilac, ink.sky].map((seal) =>
    sprite(
      rows,
      {
        n: ink.night,
        h: ink.ink,
        p: ink.dim,
        d: ink.dim,
        f: ink["tile-c"],
        c: seal,
        l: ink.ink,
      },
      cell,
    ),
  );
}

/** The same picture in the dark, for the shadow of a held envelope. */
export const shadow = (ink: Inks, w: number, h: number, cell: number) =>
  sprite(
    Array.from({ length: h }, () => "n".repeat(w)),
    { n: ink.night },
    cell,
  );

export interface Letter extends Point {
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  /** The pigeonhole it is in, or -1. */
  hole: number;
  /** Behind the lip of its pigeonhole; before, it is in front of the rack. */
  behind: boolean;
  /** On its way out of the rack: it can't be caught before it is clear. */
  out: boolean;
  still: boolean;
  /** The pigeonhole a tap sends it to, or -1. */
  goal: number;
}
/**
 * A push at (px, py) along the normal. An envelope is two discs side by
 * side, so a knock off its middle also turns it.
 */
export function hit(
  l: Letter,
  half: Point,
  px: number,
  py: number,
  nx: number,
  ny: number,
) {
  const rx = px - l.x;
  const ry = py - l.y;
  const arm = rx * ny - ry * nx;
  const heft = (half.x ** 2 + half.y ** 2) / 3;
  const at = (l.vx - l.spin * ry) * nx + (l.vy + l.spin * rx) * ny;
  return {
    at,
    give: 1 + (arm * arm) / heft,
    take: (j: number) => {
      l.vx += nx * j;
      l.vy += ny * j;
      l.spin = clamp(l.spin + (arm * j) / heft, -SPIN, SPIN);
      if (Math.abs(j) > 1) l.still = false;
    },
  };
}

/** The middle of one of its two discs. */
export function disc(l: Letter, half: Point, i: number): Point {
  const d = (i ? 1 : -1) * (half.x - half.y);
  return { x: l.x + Math.cos(l.turn) * d, y: l.y + Math.sin(l.turn) * d };
}

/** An envelope in cells, and the px of one cell. */
export function sizeOf({ side, low }: Box) {
  if (side) return { w: 13, h: 9, cell: 3 };
  return low ? { w: 13, h: 9, cell: 2 } : { w: 15, h: 11, cell: 2 };
}
