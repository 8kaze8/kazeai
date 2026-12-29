/**
 * The sorting cabinet of the pigeonhole toy, seen from the front: dark, deep
 * openings in a wooden frame, each with a lip that hides what stands in it.
 */
import { clamp } from "@/engine/math";
import { block, type Inks } from "./pen";
import type { Letter } from "./pigeonArt";
import type { Box, Point } from "./types";

export interface Cell extends Point {
  w: number;
  h: number;
}
/** One opening, inside its frame. */
export interface Hole extends Cell {
  /** Where an envelope comes to stand. */
  tuck: Point;
  /** How much higher it has to be to get over the lip. */
  lift: number;
  /** The height of the lip. */
  lip: number;
  /** The lip, knocked by something that came in, px, and its speed. */
  push: number;
  v: number;
}

/** The wood round the openings, its dark outline included, and between. */
const SIDE = 6;
const POST = 6;
const TOP = 5;
const SHELF = 4;

const grid = (box: Box) =>
  box.side
    ? {
        cols: clamp(Math.floor((box.right - box.left) / 58), 2, 5),
        rows: 1,
      }
    : { cols: 2, rows: box.low ? 1 : 2 };

/** The whole cabinet. */
export function cabinetOf(box: Box): Cell {
  if (!box.side) {
    const w = box.low ? 90 : 100;
    return { x: box.right - w, y: box.top, w, h: box.bottom - box.top };
  }
  const { cols } = grid(box);
  const wood = SIDE * 2 + POST * (cols - 1);
  const w = Math.floor((box.right - box.left - wood) / cols) * cols + wood;
  const x = Math.round((box.left + box.right - w) / 2);
  return { x, y: box.top, w, h: 58 };
}

/** Its openings, row by row; `half` is half an envelope. */
export function rackOf(box: Box, half: Point): Hole[] {
  const all = cabinetOf(box);
  const { cols, rows } = grid(box);
  const w = (all.w - SIDE * 2 - POST * (cols - 1)) / cols;
  const h = (all.h - TOP * 2 - SHELF * (rows - 1)) / rows;
  const lip = box.side ? 13 : box.low ? 10 : 8;
  const seen = Math.round(half.y * 1.2);
  return Array.from({ length: cols * rows }, (_, i) => {
    const x = all.x + SIDE + (i % cols) * (w + POST);
    const y = all.y + TOP + Math.floor(i / cols) * (h + SHELF);
    return {
      x,
      y,
      w,
      h,
      lip,
      tuck: { x: x + w / 2, y: y + h - lip - seen + half.y },
      lift: half.y * 2 - seen,
      push: 0,
      v: 0,
    };
  });
}

/** How far something is over the cabinet's edge; `ahead` is its half. */
export function depth(l: Point, box: Box, ahead: number): number {
  const all = cabinetOf(box);
  return box.side ? all.y + all.h - (l.y - ahead) : l.x + ahead - all.x;
}

/** The opening for an envelope that comes in here, or is let go over it. */
export function facing(
  l: Point & { vx: number },
  box: Box,
  holes: readonly Hole[],
  taken: (n: number) => boolean,
): number {
  const all = cabinetOf(box);
  if (box.side) {
    const n = Math.floor(((l.x - all.x) / all.w) * holes.length);
    return clamp(n, 0, holes.length - 1);
  }
  const row = holes.length > 2 && l.y > all.y + all.h / 2 ? 2 : 0;
  // A hard flick carries it on to the far one.
  const far = l.x > all.x ? l.x > all.x + all.w / 2 : l.vx > 480;
  const n = row + (far ? 1 : 0);
  const next = row + (far ? 0 : 1);
  return taken(n) && !taken(next) ? next : n;
}

/** Over the front to its opening, then down behind the lip; true at rest. */
export function tuck(l: Letter, hole: Hole, h: number): boolean {
  const { x, y } = hole.tuck;
  const dx = x - l.x;
  const dy = y - (l.behind ? 0 : hole.lift) - l.y;
  l.vx += (dx * 520 - l.vx * 24) * h;
  l.vy += (dy * 520 - l.vy * 24) * h;
  // The right way up, or it would flip as it comes to rest.
  const full = Math.PI * 2;
  const flat = Math.round(l.turn / full) * full;
  l.spin += ((flat - l.turn) * 620 - l.spin * 13) * h;
  l.x += l.vx * h;
  l.y += l.vy * h;
  l.turn += l.spin * h;
  if (!l.behind) {
    if (Math.abs(dx) > 5 || Math.abs(dy) > 4) return false;
    l.behind = true;
    l.spin += l.spin < 0 ? -5 : 5;
    hole.v += 70;
    return false;
  }
  const off = Math.hypot(dx, dy) + Math.hypot(l.vx, l.vy);
  if (off > 2 || Math.abs(flat - l.turn) + Math.abs(l.spin) > 0.06)
    return false;
  Object.assign(l, hole.tuck, { turn: 0 });
  return true;
}

/**
 * Where a finger takes hold. The rows are closer than 44 px, so their
 * handles move out to the edges and each keeps a part of its own.
 */
export function handleOf(q: Hole, box: Box): Point {
  if (box.side || box.low) return { x: q.tuck.x, y: q.tuck.y };
  const upper = q.y < (box.top + box.bottom) / 2 - 8;
  return { x: q.tuck.x, y: upper ? box.top + 20 : box.bottom - 22 };
}

/** The frame and the dark openings: all that is behind the envelopes. */
export function cabinet(
  g: CanvasRenderingContext2D,
  ink: Inks,
  { x, y, w, h }: Cell,
  holes: readonly Hole[],
) {
  block(g, x, y, w, h, ink.night);
  block(g, x + 2, y + 2, w - 4, h - 4, ink.amber);
  // light on the outer edge, shade on the far one
  block(g, x + 2, y + 2, w - 4, 1, ink.ink);
  block(g, x + 2, y + 2, 1, h - 4, ink.ink);
  block(g, x + w - 4, y + 3, 2, h - 5, ink.coral);
  block(g, x + 3, y + h - 3, w - 5, 1, ink.coral);
  for (const q of holes) {
    // The wood is thick: its edge is in the shade beside each opening.
    block(g, q.x - 2, q.y - 1, q.w + 2, q.h + 1, ink.coral);
    block(g, q.x, q.y, q.w, q.h, ink.night);
    block(g, q.x + 5, q.y + 5, q.w - 8, q.h - 5, ink.deep);
    // the inner wall that catches a little light, and the back's edge
    g.globalAlpha = 0.45;
    block(g, q.x + q.w - 3, q.y + 3, 3, q.h - 3, ink.coral);
    g.globalAlpha = 0.6;
    block(g, q.x + 5, q.y + 5, 1, q.h - 5, ink.line);
    block(g, q.x + 5, q.y + 5, q.w - 8, 1, ink.line);
    g.globalAlpha = 1;
  }
}

/** Draws what stands in an opening: only what it lets through is seen. */
export function within(g: CanvasRenderingContext2D, q: Cell, draw: () => void) {
  g.save();
  g.beginPath();
  g.rect(q.x, q.y, q.w, q.h);
  g.clip();
  draw();
  g.restore();
}

/** The board in front of the i-th opening, with its little name plate. */
export function lip(
  g: CanvasRenderingContext2D,
  ink: Inks,
  q: Hole,
  i: number,
) {
  const y = q.y + q.h - q.lip + clamp(q.push, -2, 2);
  const h = q.y + q.h - y;
  block(g, q.x, y - 1, q.w, h + 1, ink.night);
  block(g, q.x, y, q.w, h, ink.coral);
  block(g, q.x, y, q.w, 2, ink.amber);
  const tones = [ink.mint, ink.sky, ink.lime, ink.lilac, ink.rose];
  const mid = Math.round(q.x + q.w / 2);
  const top = y + Math.round((h - 2) / 2) - 1;
  block(g, mid - 8, top, 16, 5, ink.night);
  block(g, mid - 7, top + 1, 14, 3, tones[i % tones.length] ?? ink.mint);
}
