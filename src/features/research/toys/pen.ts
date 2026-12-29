/** Pixel drawing for the edge toys: hard edges, the site's own inks. */
import { ctx2d, makeCanvas } from "@/engine/canvas";

const INKS = [
  "bg",
  "deep",
  "surface",
  "raised",
  "line",
  "cyan",
  "ink",
  "dim",
  "amber",
  "coral",
  "lilac",
  "mint",
  "rose",
  "sky",
  "lime",
  "night",
  "tile-c",
] as const;
export type InkName = (typeof INKS)[number];
export type Inks = Readonly<Record<InkName, string>>;

export function readInks(el: Element): Inks {
  const css = getComputedStyle(el);
  return Object.fromEntries(
    INKS.map((n) => [n, css.getPropertyValue(`--${n}`).trim()]),
  ) as Record<InkName, string>;
}

/** One picture, drawn once: `cell` css px per character of `rows`. */
export interface Sprite {
  art: HTMLCanvasElement;
  w: number;
  h: number;
}

/** `inks` maps a character to a colour; any other character is empty. */
export function sprite(
  rows: readonly string[],
  inks: Readonly<Record<string, string>>,
  cell: number,
): Sprite {
  const w = Math.max(...rows.map((r) => r.length));
  const art = makeCanvas(w, rows.length);
  const g = ctx2d(art);
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      const ink = inks[c];
      if (!ink) return;
      g.fillStyle = ink;
      g.fillRect(x, y, 1, 1);
    }),
  );
  return { art, w: w * cell, h: rows.length * cell };
}

const snap = (g: CanvasRenderingContext2D, v: number) => {
  const k = g.getTransform().a || 1;
  return Math.round(v * k) / k;
};

/** The picture with its middle at (x, y). */
export function stamp(
  g: CanvasRenderingContext2D,
  s: Sprite,
  x: number,
  y: number,
  o: { turn?: number; sx?: number; sy?: number; alpha?: number } = {},
) {
  const { turn = 0, sx = 1, sy = 1, alpha = 1 } = o;
  g.save();
  g.globalAlpha *= alpha;
  if (!turn && sx === 1 && sy === 1) {
    g.drawImage(s.art, snap(g, x - s.w / 2), snap(g, y - s.h / 2), s.w, s.h);
  } else {
    g.translate(x, y);
    g.rotate(turn);
    g.scale(sx, sy);
    g.drawImage(s.art, -s.w / 2, -s.h / 2, s.w, s.h);
  }
  g.restore();
}

/** A filled block with whole-pixel edges. */
export function block(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  ink: string,
) {
  const a = snap(g, x);
  const b = snap(g, y);
  g.fillStyle = ink;
  g.fillRect(a, b, snap(g, x + w) - a, snap(g, y + h) - b);
}

/**
 * The dark nook a toy stands in on the desk, `high` px up from the box's
 * bottom, so that it stands out from the orange shelf and the brown desk.
 * Its inner walls are the box's sides.
 */
export function nook(
  g: CanvasRenderingContext2D,
  box: { left: number; right: number; bottom: number },
  high: number,
  ink: Inks,
) {
  const w = box.right - box.left;
  const y = box.bottom - high;
  block(g, box.left - 6, y, w + 12, high, ink.night);
  block(g, box.left - 4, y + 2, w + 8, high - 2, ink["tile-c"]);
  block(g, box.left - 2, y + 4, w + 4, high - 4, ink.night);
  block(g, box.left, y + 6, w, high - 6, ink.line);
  // the shade under its top
  block(g, box.left, y + 6, w, 4, ink.raised);
}

/** A line of square pixels through the points: string, cable, spring. */
export function rope(
  g: CanvasRenderingContext2D,
  points: readonly { x: number; y: number }[],
  ink: string,
  thick = 2,
) {
  g.fillStyle = ink;
  let last = "";
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (!a || !b) continue;
    const n = Math.max(
      1,
      Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) / 2),
    );
    for (let k = 0; k <= n; k++) {
      const x = Math.round((a.x + ((b.x - a.x) * k) / n) / 2) * 2;
      const y = Math.round((a.y + ((b.y - a.y) * k) / n) / 2) * 2;
      const key = `${x} ${y}`;
      if (key === last) continue;
      last = key;
      g.fillRect(x - thick / 2, y - thick / 2, thick, thick);
    }
  }
}
