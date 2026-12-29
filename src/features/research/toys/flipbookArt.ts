/**
 * The flipbook's little ad, drawn by code on 32 x 19 cells: a box shakes,
 * its lid flies off, a can jumps out, lands in the sun and gets a straw,
 * then hops back in and the lid drops on. The last page leads to the first.
 */
import { ctx2d, makeCanvas } from "@/engine/canvas";
import { clamp, lerp } from "@/engine/math";
import type { Inks } from "./pen";

export const PAGES = 24;
export const COLS = 32;
export const ROWS = 19;
const FLOOR = 16;
/** Where the box stands, and where the can lands. */
const BOX = 8;
const STAGE = 22;

/** 0 before page a, 1 after page b, a straight line between. */
const part = (p: number, a: number, b: number) =>
  clamp((p - a) / (b - a), 0, 1);
/** How squashed the box is on each page; negative is stretched. */
const SQUASH: Readonly<Record<number, number>> = {
  1: 1,
  2: -1,
  3: 1,
  4: 2,
  5: -1,
  21: 1,
  22: 2,
  23: -1,
};

function page(ink: Inks, p: number): HTMLCanvasElement {
  const art = makeCanvas(COLS, ROWS);
  const g = ctx2d(art);
  const put = (x: number, y: number, w: number, h: number, tone: string) => {
    g.fillStyle = tone;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  put(0, 0, COLS, ROWS, ink.sky);

  // the sun comes up behind the can and goes down again
  const sun = Math.min(part(p, 8, 12), 1 - part(p, 17, 21));
  if (sun > 0) {
    const y = lerp(FLOOR + 7, 8, sun);
    for (let r = -6; r <= 6; r++) {
      const half = Math.round(Math.sqrt(42 - r * r));
      put(STAGE - half, y + r, half * 2, 1, ink.amber);
    }
    if (sun === 1) {
      const far = p % 2 ? 9 : 8;
      for (const [dx, dy] of [
        [-1, 0],
        [1, 0],
        [-0.75, -0.75],
        [0.75, -0.75],
      ] as const)
        put(STAGE - 1 + dx * far, 7 + dy * far, 2, 2, ink.amber);
    }
  }
  // a cloud drifts once round the book
  const cloud = ((p / PAGES) * (COLS + 10) + 14) % (COLS + 10);
  put(cloud - 9, 3, 8, 2, ink.ink);
  put(cloud - 7, 2, 4, 1, ink.ink);

  put(0, FLOOR, COLS, ROWS - FLOOR, ink["tile-c"]);
  put(0, FLOOR, COLS, 1, ink.night);

  // the can: out of the box, over, on its stage, and back
  const out = part(p, 5, 10);
  const back = part(p, 17, 21);
  const seen = p >= 5 && p < 21;
  const front = p >= 7 && p < 20;
  const can = () => {
    const way = out < 1 ? out : 1 - back;
    const x = lerp(BOX, STAGE, way);
    const hop = Math.sin(way * Math.PI) * 9;
    const foot = lerp(FLOOR - 1, FLOOR + 1, way) - hop;
    const land = p === 10 || p === 17 ? 2 : p === 11 ? -1 : 0;
    const turning = way > 0.1 && way < 0.9;
    const thin = turning && p % 2 === 0 ? 2 : 0;
    const w = 8 - thin + (land > 0 ? 2 : 0);
    const h = 10 - land;
    const l = Math.round(x - w / 2);
    const t = Math.round(foot - h);
    // the straw drops in from above
    if (p >= 12 && p < 18) {
      const s = lerp(-7, t - 4, part(p, 11, 13));
      put(l + 4, s, 2, 5, ink.night);
      put(l + 5, s, 3, 2, ink.night);
      put(l + 5, s + 1, 1, 4, ink.ink);
    }
    put(l, t, w, h, ink.night);
    put(l + 1, t + 1, w - 2, 1, ink.ink);
    put(l + 1, t + 2, w - 2, h - 3, ink.coral);
    put(l + 1, t + 2, 1, h - 3, ink.rose);
    if (thin) return;
    // its face; it blinks once
    const eye = p === 14 ? 1 : 2;
    put(l + 3, t + 6 - eye, 1, eye, ink.night);
    put(l + w - 3, t + 6 - eye, 1, eye, ink.night);
    if (p >= 12 && p < 17) put(l + 3, t + 7, w - 5, 1, ink.ink);
    // bubbles
    if (p >= 13 && p < 17) {
      put(l - 3, 13 - (p - 13) * 2, 2, 2, ink.ink);
      put(l + w + 1, 11 - (p - 13) * 2, 2, 2, ink.ink);
    }
  };
  if (seen && !front) can();

  // the box, and its lid up in the air
  const q = SQUASH[p] ?? 0;
  const bw = 12 + (q > 0 ? q : 0);
  const bh = 8 - q;
  const lean = p === 1 || p === 3 ? (p === 1 ? -1 : 1) : 0;
  const bx = BOX - bw / 2 + lean;
  const by = FLOOR + 1 - bh;
  put(bx, by, bw, bh, ink.night);
  put(bx + 1, by + 1, bw - 2, bh - 2, ink.lime);
  put(bx + 1, by + bh - 3, bw - 2, 2, ink.mint);
  put(bx + bw / 2 - 1, by + 1, 2, bh - 2, ink.lilac);
  const open = p >= 5 && p < 22;
  if (open) put(bx + 1, by, bw - 2, 1, ink.deep);
  const up = Math.min(part(p, 4, 7), 1 - part(p, 19, 22));
  const ly = lerp(by - 2, -5, up);
  const lx = bx - 1 + (up > 0 && p % 2 ? 1 : 0);
  put(lx, ly, bw + 2, 4, ink.night);
  put(lx + 1, ly + 1, bw, 2, ink.lime);
  put(lx + bw / 2, ly + 1, 2, 2, ink.lilac);
  if (seen && front) can();

  // a landing kicks up two puffs
  if (p === 10 || p === 11) {
    const far = p === 10 ? 6 : 8;
    put(STAGE - far - 1, FLOOR - 1, 2, 2, ink.ink);
    put(STAGE + far - 1, FLOOR - 1, 2, 2, ink.ink);
  }
  return art;
}

export const pages = (ink: Inks): HTMLCanvasElement[] =>
  Array.from({ length: PAGES }, (_, p) => page(ink, p));
