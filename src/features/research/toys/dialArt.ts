/** The pictures of the dial toy: a heavy knob, its two posts, a coin tube. */
import { ctx2d, makeCanvas } from "@/engine/canvas";
import { bayer } from "@/engine/math";
import { block, type Inks, type Sprite } from "./pen";
import type { Point } from "./types";

/** The part of the knob that looks the same however it is turned. */
export function knobArt(ink: Inks, r: number): Sprite {
  const n = r;
  const art = makeCanvas(n, n);
  const g = ctx2d(art);
  const mid = n / 2;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = x + 0.5 - mid;
      const dy = y + 0.5 - mid;
      const d = Math.hypot(dx, dy) / mid;
      if (d > 1) continue;
      // Light from the top left.
      const light = -(dx + dy) / (mid * 1.42) + (bayer(x, y) - 0.5) * 0.3;
      let c = ink.night;
      if (d < 0.6) {
        c = light > 0.34 ? ink.rose : light < -0.3 ? ink.line : ink.coral;
        if (light < -0.3 && d < 0.5) c = ink.coral;
      } else if (d > 0.68 && d < 1 - 1.6 / mid)
        c = light > 0.35 ? ink.ink : light < -0.35 ? ink.line : ink.dim;
      g.fillStyle = c;
      g.fillRect(x, y, 1, 1);
    }
  return { art, w: r * 2, h: r * 2 };
}

export interface Knob extends Point {
  r: number;
  /** The lug and the posts. */
  size: number;
}

const snap2 = (v: number) => Math.round(v / 2) * 2;

/** The ridges, the pointer and the lug: what turns. `way` is its angle. */
export function drawTurning(
  g: CanvasRenderingContext2D,
  ink: Inks,
  k: Knob,
  way: number,
  notch: number,
) {
  const dot = (a: number, d: number, s: number, c: string) =>
    block(
      g,
      snap2(k.x + Math.cos(a) * d) - s / 2,
      snap2(k.y + Math.sin(a) * d) - s / 2,
      s,
      s,
      c,
    );
  const ridges = Math.round((Math.PI * 2) / notch);
  for (let i = 1; i < ridges; i++)
    for (let d = k.r * 0.8; d < k.r; d += 2)
      dot(way + i * notch, d, 2, ink.night);
  const end = k.r + k.size - 1;
  for (let d = k.r * 0.74; d <= end; d += 2) dot(way, d, k.size + 4, ink.night);
  for (let d = k.r * 0.74; d < end; d += 2) dot(way, d, k.size, ink.amber);
  for (let d = k.r * 0.12; d < k.r * 0.54; d += 2) dot(way, d, 4, ink.night);
}

/** A post beside the knob; `hot`: it is being pushed against. */
export function drawPost(
  g: CanvasRenderingContext2D,
  ink: Inks,
  p: Point,
  size: number,
  fill: string,
  hot: boolean,
) {
  const s = size + 4;
  block(g, p.x - s / 2, p.y - s / 2, s, s, ink.night);
  block(g, p.x - size / 2, p.y - size / 2, size, size, hot ? ink.ink : fill);
  block(g, p.x - size / 2, p.y - size / 2, 2, 2, ink.ink);
}

/** A tube along x (lying) or up (standing), from its foot at (x, y). */
export interface Tube extends Point {
  up: boolean;
  len: number;
  /** Half its width, glass included. */
  half: number;
  thick: number;
}

/** A block in the tube's own measures: along it from the foot, and across. */
export function inTube(
  g: CanvasRenderingContext2D,
  t: Tube,
  along: number,
  across: number,
  long: number,
  wide: number,
  ink: string,
) {
  if (t.up) block(g, t.x + across, t.y - along - long, wide, long, ink);
  else block(g, t.x + along, t.y + across, long, wide, ink);
}

export function drawCoin(
  g: CanvasRenderingContext2D,
  ink: Inks,
  t: Tube,
  s: number,
  off: number,
) {
  const w = t.half * 2 - 8;
  const a = -w / 2 + off;
  const l = t.thick - 2;
  inTube(g, t, s, a, t.thick, w, ink.night);
  inTube(g, t, s, a, l, w, ink.amber);
  inTube(g, t, s, a, l, 4, ink.ink);
  inTube(g, t, s, a + w - 4, l, 4, ink.coral);
  // the milled edge
  if (l > 5) inTube(g, t, s + l / 2 - 1, a + 6, 2, w - 12, ink.coral);
}

export function drawTube(
  g: CanvasRenderingContext2D,
  ink: Inks,
  t: Tube,
  limit: number,
  hot: boolean,
  coins: () => void,
) {
  const { half, len } = t;
  inTube(g, t, 0, -half, len, half * 2, ink.night);
  inTube(g, t, 0, -half + 2, len, half * 2 - 4, ink.raised);
  coins();
  // the glass: an edge, and one long shine
  inTube(g, t, 0, -half, len, 2, ink.dim);
  inTube(g, t, 0, half - 2, len, 2, ink.line);
  g.globalAlpha = 0.45;
  inTube(g, t, 8, -half + 6, len - 16, 2, ink.ink);
  g.globalAlpha = 1;
  // the limit, in the colour of the post that holds the knob
  for (const side of [-half - 2, half - 4]) {
    inTube(g, t, limit - 1, side - 1, 8, 8, ink.night);
    inTube(g, t, limit + 1, side + 1, 4, 4, hot ? ink.ink : ink.coral);
  }
  for (const at of [-8, len - 2]) {
    inTube(g, t, at, -half - 2, 10, half * 2 + 4, ink.night);
    inTube(g, t, at + 2, -half, 6, half * 2, ink["tile-c"]);
    inTube(g, t, at + 2, -half, 6, 4, ink.dim);
  }
}
