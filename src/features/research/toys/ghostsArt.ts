/** The ledger's page, and the ghosts: their bodies, their looks, their end. */
import { ctx2d, makeCanvas } from "@/engine/canvas";
import { clamp } from "@/engine/math";
import type { Rng } from "@/engine/rng";
import { block, type InkName, type Inks, type Sprite } from "./pen";
import type { Point } from "./types";

/** The book in cells: its size, and how far apart the rows are. */
export interface Plan {
  wide: number;
  rows: number;
  pitch: number;
  /** Which rows are ghosts. */
  pale: readonly number[];
}
export const FIRST = 3;
export const tallOf = (p: Plan) => FIRST + p.rows * p.pitch + 1;
/** Where a row's coin starts. */
const COIN = 7;

const COINS = ["amber", "coral", "mint"] as const satisfies readonly InkName[];
const BARS = [8, 5, 10, 6, 9, 4, 7] as const;

function canvas(w: number, h: number, u: number) {
  const art = makeCanvas(w, h);
  const g = ctx2d(art);
  const box = (x: number, y: number, bw: number, bh: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(x, y, bw, bh);
  };
  return { s: { art, w: w * u, h: h * u } satisfies Sprite, box };
}

export function drawBook(ink: Inks, u: number, plan: Plan) {
  const w = plan.wide;
  const h = tallOf(plan);
  const { s: book, box } = canvas(w, h, u);
  box(1, 0, w - 1, h, ink.night);
  box(0, 1, w, h - 2, ink.night);
  // the back with its rings, then the page
  box(1, 1, 4, h - 2, ink.coral);
  box(1, 1, 1, h - 2, ink.rose);
  for (let y = 3; y < h - 2; y += 4) box(2, y, 3, 1, ink.night);
  box(5, 1, w - 6, h - 2, ink.ink);
  box(5, 1, w - 6, 1, ink.coral);
  box(5, h - 2, w - 6, 1, ink.dim);
  box(w - 2, 2, 1, h - 3, ink.dim);
  let real = 0;
  for (let i = 0; i < plan.rows; i++) {
    const y = FIRST + i * plan.pitch;
    if (plan.pale.includes(i)) {
      // What is left when the ghost is out: an empty line.
      for (let x = COIN; x < w - 4; x += 3) box(x, y + 2, 1, 1, ink.dim);
      continue;
    }
    box(COIN, y, 3, 3, ink.night);
    box(COIN, y, 2, 2, ink[COINS[real++ % COINS.length] ?? "amber"]);
    box(COIN + 5, y + 1, 9, 1, ink["tile-c"]);
    const long = BARS[i] ?? 6;
    box(w - 4 - long, y, long, 2, ink.night);
  }
  const n = w - COIN - 2;
  const row = canvas(n, 4, u);
  // A ghost asleep in its line: pale, eyes shut.
  row.box(0, 0, n - 1, 3, ink.lilac);
  row.box(1, 3, n - 3, 1, ink.lilac);
  row.box(n - 1, 1, 1, 2, ink.lilac);
  row.box(1, 1, 2, 2, ink.ink);
  row.box(5, 1, 9, 1, ink.ink);
  row.box(n - 8, 1, 2, 1, ink.night);
  row.box(n - 4, 1, 2, 1, ink.night);
  return { book, row: row.s };
}

export type Mood = "calm" | "caught" | "sleepy";

export interface Look {
  /** Head first. */
  spine: readonly Point[];
  /** The length it likes, in px. */
  rest: number;
  /** 0 to 1 while it comes or goes; above 1 when squeezed. */
  size: number;
  /** Turns with time, for the hem. */
  beat: number;
  /** The way it looks, -1 to 1. */
  face: number;
  mood: Mood;
}

/**
 * A row that got up: a round head, a sheet behind it with a hem below, and
 * the row's coin and amount still on it. It thins out as it is stretched.
 */
export function drawGhost(
  g: CanvasRenderingContext2D,
  ink: Inks,
  u: number,
  look: Look,
) {
  const { spine, beat, face, mood } = look;
  const head = spine[0];
  if (!head || look.size < 0.08) return;
  let long = 0;
  spine.forEach((p, i) => {
    const q = spine[i - 1];
    if (q) long += Math.hypot(p.x - q.x, p.y - q.y);
  });
  const thin = clamp((look.rest / Math.max(1, long)) ** 0.4, 0.6, 1.15);
  const n = clamp(Math.round(long / u), 6, 44);
  /** A place on the spine, in whole cells from the head. */
  const at = (t: number) => {
    const f = clamp(t, 0, 1) * (spine.length - 1);
    const i = Math.min(spine.length - 2, Math.floor(f));
    const a = spine[i] ?? head;
    const b = spine[i + 1] ?? a;
    return {
      x: Math.round((a.x + (b.x - a.x) * (f - i) - head.x) / u),
      y: Math.round((a.y + (b.y - a.y) * (f - i) - head.y) / u),
    };
  };
  const put = (x: number, y: number, w: number, h: number, c: string) =>
    block(g, head.x + x * u, head.y + y * u, w * u, h * u, c);
  const parts = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const r = Math.max(
      1,
      Math.round((t < 0.3 ? 4 : 4 - (t - 0.3) * 2.6) * thin * look.size),
    );
    const hem = i > 2 && (i + Math.floor(beat)) % 5 < 3 ? 2 : 0;
    // The very end comes apart into single pixels.
    return { ...at(t), r, hem, t, loose: t > 0.86 && i % 2 === 1 };
  });
  for (const p of parts) {
    if (p.loose) continue;
    put(p.x - p.r, p.y - p.r - 1, p.r * 2, p.r * 2 + 2, ink.night);
    put(p.x - p.r - 1, p.y - p.r, p.r * 2 + 2, p.r * 2, ink.night);
    if (p.hem) put(p.x - 1, p.y + p.r, 3, p.hem + 1, ink.night);
  }
  for (const p of parts) {
    if (p.loose) continue;
    const c = p.t > 0.72 ? ink.lilac : ink.ink;
    if (p.r > 1) put(p.x - p.r + 1, p.y - p.r, p.r * 2 - 2, p.r * 2, c);
    put(p.x - p.r, p.y - p.r + 1, p.r * 2, Math.max(1, p.r * 2 - 2), c);
    if (p.hem) put(p.x, p.y + p.r - 1, 1, p.hem + 1, ink.lilac);
  }
  if (look.size < 0.6) return;
  const coin = at(0.46);
  put(coin.x - 1, coin.y - 1, 3, 3, ink.night);
  put(coin.x - 1, coin.y - 1, 2, 2, ink.amber);
  for (let t = 0.6; t < 0.84; t += 1 / n) {
    const p = at(t);
    put(p.x, p.y, 1, 1, ink["tile-c"]);
  }
  // the face, a little to the side it looks
  const fx = Math.round(face);
  if (mood === "caught") {
    // Eyes pressed shut and a mouth that shakes.
    put(fx - 3, -2, 2, 1, ink.night);
    put(fx - 2, -1, 1, 1, ink.night);
    put(fx + 1, -2, 2, 1, ink.night);
    put(fx + 1, -1, 1, 1, ink.night);
    put(fx - 1, 1, 2, Math.floor(beat * 2) % 2 ? 2 : 1, ink.coral);
    return;
  }
  const shut = mood === "sleepy";
  put(fx - 2, shut ? -1 : -2, shut ? 2 : 1, shut ? 1 : 2, ink.night);
  put(fx + 1, shut ? -1 : -2, shut ? 2 : 1, shut ? 1 : 2, ink.night);
  if (!shut) put(fx - 1, 1, 2, 1, ink.night);
}

export const LOW: Plan = { wide: 38, rows: 4, pitch: 4, pale: [1, 3] };
export const STRIP: Plan = { wide: 42, rows: 5, pitch: 5, pale: [1, 3] };
export const SIDE: Plan = { wide: 42, rows: 7, pitch: 5, pale: [1, 3, 5] };

export const NODES = 6;
export interface Node extends Point {
  vx: number;
  vy: number;
}
/** `line`: in the ledger; `gone`: burst, its line is empty. */
export type Mode =
  "line" | "gone" | "out" | "held" | "flung" | "back" | "sink" | "hang";
export interface Ghost {
  id: string;
  n: number;
  mode: Mode;
  /** Seconds in this mode. */
  t: number;
  /** Its nodes leave the page one after the other. */
  peel: number;
  spine: Node[];
  size: number;
  /** How much of its line shows in the ledger. */
  ink: number;
  dir: 1 | -1;
  face: number;
  beat: number;
  /** Seconds under a still finger; -1: none. */
  squeeze: number;
}

export const newGhost = (n: number): Ghost => ({
  id: `ghost${n + 1}`,
  n,
  mode: "line",
  t: 0,
  peel: 0,
  spine: Array.from({ length: NODES }, () => ({ x: 0, y: 0, vx: 0, vy: 0 })),
  size: 0,
  ink: 1,
  dir: 1,
  face: 1,
  beat: 0,
  squeeze: -1,
});

/** Part `i` of a ghost goes after the one before it. */
export function trail(
  s: Ghost,
  i: number,
  gap: number,
  h: number,
  calm: boolean,
) {
  const p = s.spine[i];
  const q = s.spine[i - 1];
  if (!p || !q) return;
  const wild = s.mode === "held";
  const far = Math.hypot(p.x - q.x, p.y - q.y) || 1;
  // It wants to trail behind; in the hand it writhes instead.
  let wx = (p.x - q.x) / far - s.dir * (wild ? 0.25 : 0.5);
  let wy = (p.y - q.y) / far + (wild ? 0.2 : 0.06);
  if (wild) wy += Math.sin(s.beat * 1.1 - i * 1.3) * 0.9;
  else if (!calm) wy += Math.sin(s.beat * 0.7 - i * 0.9) * 0.16;
  const w = Math.hypot(wx, wy) || 1;
  wx = q.x + (wx / w) * gap;
  wy = q.y + (wy / w) * gap;
  const k = wild ? 420 : 130;
  const c = wild ? 17 : 11;
  p.vx += ((wx - p.x) * k - p.vx * c) * h;
  p.vy += ((wy - p.y) * k - p.vy * c) * h;
}

/** It stretches far, but not for ever. */
export function tether(p: Point, q: Point, most: number) {
  const far = Math.hypot(p.x - q.x, p.y - q.y);
  if (far <= most) return;
  p.x = q.x + ((p.x - q.x) * most) / far;
  p.y = q.y + ((p.y - q.y) * most) / far;
}

/** What is left of a burst ghost: pixels that rise and go out. */
export function makePuffs(rng: Rng) {
  let bits: (Node & { t: number; big: boolean; pale: boolean })[] = [];
  return {
    any: () => bits.length > 0,
    clear() {
      bits = [];
    },
    add(spine: readonly Node[], u: number) {
      const hx = clamp(spine[0]?.vx ?? 0, -300, 300) * 0.35;
      const hy = clamp(spine[0]?.vy ?? 0, -300, 300) * 0.35;
      for (const p of spine)
        for (let i = 0; i < 6; i++) {
          const a = rng() * Math.PI * 2;
          const v = 30 + rng() * 130;
          bits.push({
            x: p.x + (rng() - 0.5) * 6 * u,
            y: p.y + (rng() - 0.5) * 6 * u,
            vx: Math.cos(a) * v + hx,
            vy: Math.sin(a) * v + hy,
            t: 0.3 + rng() * 0.6,
            big: rng() < 0.4,
            pale: rng() < 0.6,
          });
        }
      bits = bits.slice(-140);
    },
    step(h: number) {
      for (const b of bits) {
        b.vx -= b.vx * 4 * h;
        b.vy -= (b.vy * 4 + 50) * h;
        b.x += b.vx * h;
        b.y += b.vy * h;
        b.t -= h;
      }
      if (bits.some((b) => b.t <= 0)) bits = bits.filter((b) => b.t > 0);
    },
    draw(g: CanvasRenderingContext2D, ink: Inks, u: number) {
      for (const b of bits) {
        const w = b.big && b.t > 0.25 ? u * 2 : u;
        block(g, b.x, b.y, w, w, b.pale ? ink.ink : ink.lilac);
      }
    },
  };
}
