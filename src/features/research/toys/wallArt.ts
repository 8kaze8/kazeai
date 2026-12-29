/** The pictures of the wall toy: commit cards, dangerous ones, two pipes. */
import { block, sprite, type Inks, type Sprite } from "./pen";

const GOOD = [
  ["...g...", "...g...", "...g...", "ggggggg", "...g...", "...g...", "...g..."],
  [".gg.gg.", ".g...g.", ".g...g.", "g.....g", ".g...g.", ".g...g.", ".gg.gg."],
  [".......", "......g", ".....gg", "g...gg.", "gg.gg..", ".ggg...", "..g...."],
  ["..ggg..", ".g...g.", "g..g..g", "g.ggg.g", "g..g..g", ".g...g.", "..ggg.."],
] as const;
const BAD = [
  ["..g..", "..g..", "..g..", ".....", "..g.."],
  [".ggg.", "g.g.g", "ggggg", ".ggg.", ".g.g."],
  ["g.g..", ".g.g.", "..g.g", ".g.g.", "g.g.."],
] as const;

/** A dark line around everything that is filled. */
function outline(rows: readonly string[]): string[] {
  const w = rows[0]?.length ?? 0;
  const at = (x: number, y: number) => rows[y]?.[x] ?? ".";
  return Array.from({ length: rows.length + 2 }, (_, y) =>
    Array.from({ length: w + 2 }, (_, x) => {
      const c = at(x - 1, y - 1);
      if (c !== ".") return c;
      const near =
        at(x - 2, y - 1) + at(x, y - 1) + at(x - 1, y - 2) + at(x - 1, y);
      return near === "...." ? "." : "n";
    }).join(""),
  );
}

function card(glyph: readonly string[]): string[] {
  return outline(
    Array.from({ length: 11 }, (_, y) =>
      Array.from({ length: 11 }, (_, x) => {
        const corner = (x === 0 || x === 10) && (y === 0 || y === 10);
        if (corner) return ".";
        if (glyph[y - 2]?.[x - 2] === "g") return "n";
        if (y === 0 || x === 0) return "h";
        return y === 10 || x === 10 ? "s" : "c";
      }).join(""),
    ),
  );
}

function spiky(glyph: readonly string[]): string[] {
  const tooth = (a: number, b: number) =>
    (b === 0 && (a === 3 || a === 9)) ||
    (b === 1 && a !== 1 && a !== 6 && a !== 11 && a > 1 && a < 11);
  return outline(
    Array.from({ length: 13 }, (_, y) =>
      Array.from({ length: 13 }, (_, x) => {
        const body = x > 1 && x < 11 && y > 1 && y < 11;
        if (glyph[y - 4]?.[x - 4] === "g") return "n";
        if (body) {
          if (y === 2 || x === 2) return "h";
          return y === 10 || x === 10 ? "s" : "c";
        }
        if (tooth(x, y) || tooth(y, x)) return "h";
        return tooth(x, 12 - y) || tooth(y, 12 - x) ? "s" : ".";
      }).join(""),
    ),
  );
}

export interface WallArt {
  good: Sprite[];
  bad: Sprite[];
}

export function wallArt(ink: Inks): WallArt {
  const tone = [ink.mint, ink.sky, ink.lime, ink.lilac];
  const dark = [ink["tile-c"], ink.line, ink["tile-c"], ink.line];
  return {
    good: GOOD.map((glyph, i) =>
      sprite(
        card(glyph),
        {
          n: ink.night,
          h: ink.ink,
          c: tone[i] ?? ink.mint,
          s: dark[i] ?? ink.line,
        },
        2,
      ),
    ),
    bad: BAD.map((glyph) =>
      sprite(
        spiky(glyph),
        { n: ink.night, h: ink.amber, c: ink.coral, s: ink.coral },
        2,
      ),
    ),
  };
}

export const THICK = 28;
const ROW = 8;

export interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  shade: number;
  /** Pushed in by a hit, px, and how fast it swings. */
  in: number;
  v: number;
}

export interface Dust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds it still has. */
  left: number;
  size: number;
}

export function blow(dust: Dust[], floor: number, h: number): Dust[] {
  for (const d of dust) {
    d.left -= h;
    d.vy += 260 * h;
    d.vx -= d.vx * 3 * h;
    d.x += d.vx * h;
    d.y = Math.min(floor, d.y + d.vy * h);
  }
  return dust.some((d) => d.left <= 0) ? dust.filter((d) => d.left > 0) : dust;
}

export function drawDust(
  g: CanvasRenderingContext2D,
  ink: Inks,
  dust: readonly Dust[],
) {
  for (const d of dust) {
    g.globalAlpha = Math.min(0.9, Math.max(0, d.left * 3));
    block(g, d.x, d.y, d.size, d.size, d.size > 2 ? ink.amber : ink.dim);
  }
  g.globalAlpha = 1;
}

/** The rows are counted from the slot (a to b), so its edges are clean. */
export function layBricks(
  rnd: () => number,
  x0: number,
  a: number,
  b: number,
  { top, bottom }: { top: number; bottom: number },
): Brick[] {
  const out: Brick[] = [];
  const row = (y: number, h: number, odd: boolean) => {
    const cuts = odd ? [0, 7, 21, THICK] : [0, 14, THICK];
    for (let i = 1; i < cuts.length; i++) {
      const from = cuts[i - 1] ?? 0;
      const w = (cuts[i] ?? THICK) - from;
      const shade = Math.floor(rnd() * 3);
      out.push({ x: x0 + from, y, w, h, shade, in: 0, v: 0 });
    }
  };
  for (let y = a, i = 0; y > top + 1; y -= ROW, i++) {
    const h = Math.min(ROW, y - top);
    row(y - h, h, i % 2 === 0);
  }
  for (let y = b, i = 0; y < bottom - 1; y += ROW, i++)
    row(y, Math.min(ROW, bottom - y), i % 2 === 1);
  return out;
}

/** The slot's frame and the shutter that comes down in it, 0 to 1. */
export function gate(
  g: CanvasRenderingContext2D,
  ink: Inks,
  x0: number,
  y0: number,
  tall: number,
  shut: number,
  push: number,
) {
  const tone = shut > 0.3 ? ink.coral : ink.mint;
  for (const y of [y0 - 1, y0 + tall - 3]) {
    block(g, x0 - 3, y - 1, THICK + 6, 6, ink.night);
    block(g, x0 - 1, y + 1, THICK + 2, 2, tone);
  }
  if (shut <= 0) return;
  const h = (tall - 8) * shut;
  const x = x0 + 3 + push;
  block(g, x - 1, y0 + 4, 14, h, ink.night);
  block(g, x + 1, y0 + 4, 10, h, ink.dim);
  block(g, x + 1, y0 + 4, 3, h, ink.ink);
  for (let y = h - 4; y > 0; y -= 6)
    block(g, x + 1, y0 + 4 + y, 10, 2, ink["tile-c"]);
}

/** One brick. */
export function brick(
  g: CanvasRenderingContext2D,
  ink: Inks,
  x: number,
  y: number,
  w: number,
  h: number,
  shade: number,
) {
  g.globalAlpha = 1;
  block(g, x, y, w, h, ink.night);
  g.globalAlpha = 0.5 + shade * 0.12;
  block(g, x + 1, y + 1, w - 2, h - 2, ink.coral);
  g.globalAlpha = 0.45;
  block(g, x + 1, y + 1, w - 2, 2, ink.amber);
  g.globalAlpha = 0.4;
  if (h > 5) block(g, x + 1, y + h - 3, w - 2, 2, ink.night);
  g.globalAlpha = 1;
}

/**
 * A pipe whose mouth looks along (dx, dy): its lip is `wide` across, and the
 * pipe itself goes back `deep` px from the mouth at (x, y).
 */
export function pipe(
  g: CanvasRenderingContext2D,
  ink: Inks,
  x: number,
  y: number,
  dx: number,
  dy: number,
  wide: number,
  deep: number,
  swell: number,
) {
  const LIP = 8;
  const part = (from: number, len: number, w: number) => {
    const a = [
      [0, w, ink.night],
      [2, w - 4, ink["tile-c"]],
      [4, 4, ink.mint],
      [w - 8, 6, ink.line],
    ] as const;
    for (const [off, across, tone] of a) {
      const edge = tone === ink.night ? 0 : 2;
      const l = len - edge * 2;
      const s = -w / 2 + off;
      if (dx)
        block(
          g,
          dx > 0 ? x - from - len + edge : x + from + edge,
          y + s,
          l,
          across,
          tone,
        );
      else
        block(
          g,
          x + s,
          dy > 0 ? y - from - len + edge : y + from + edge,
          across,
          l,
          tone,
        );
    }
  };
  if (deep > LIP) part(LIP - 2, deep - LIP + 4, wide - 8);
  part(0, LIP, wide + swell);
}
