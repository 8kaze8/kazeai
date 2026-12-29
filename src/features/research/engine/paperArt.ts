/**
 * The pile's pixel art: a page from flat to crumpled (one strip of frames),
 * the pile and the bin. Drawn once per size; the engine only moves it.
 */
import { ctx2d } from "@/engine/canvas";
import { lerp } from "@/engine/math";
import { createRng } from "@/engine/rng";

export const FRAMES = 7;

export interface Inks {
  paper: string;
  shade: string;
  fold: string;
  edge: string;
  dark: string;
  rim: string;
}

export function readInks(el: Element): Inks {
  const css = getComputedStyle(el);
  const v = (n: string) => css.getPropertyValue(n).trim();
  return {
    paper: v("--ink"),
    shade: v("--dim"),
    fold: v("--tile-c"),
    edge: v("--night"),
    dark: v("--deep"),
    rim: v("--cyan"),
  };
}

/** Css size of one page frame, for a ball of radius `r`. */
export const cellOf = (r: number) => Math.ceil(r * 1.4) * 2;

function size(c: HTMLCanvasElement, w: number, h: number, px: number) {
  c.width = Math.round(w / px);
  c.height = Math.round(h / px);
  c.style.width = `${w}px`;
  c.style.height = `${h}px`;
  const g = ctx2d(c);
  g.clearRect(0, 0, c.width, c.height);
  return g;
}

/** All frames of one page, side by side; `seed` gives it its own creases. */
export function drawPage(
  c: HTMLCanvasElement,
  r: number,
  px: number,
  seed: number,
  ink: Inks,
) {
  const cell = cellOf(r);
  const g = size(c, cell * FRAMES, cell, px);
  const n = Math.round(cell / px);
  const rnd = createRng(seed * 977 + 5);
  // Facets of the ball: the nearest of these decides a pixel's tone.
  const facets = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 + rnd();
    const d = 0.25 + rnd() * 0.65;
    const x = Math.cos(a) * d;
    const y = Math.sin(a) * d;
    // Light from the upper left, plus chance.
    return { x, y, lit: -x * 0.5 - y * 0.8 + rnd() * 0.7 };
  });
  const wave = [rnd() * 6, rnd() * 6, rnd() * 6] as const;
  const hw = (r * 0.92) / px;
  const hh = (r * 1.2) / px;
  const ball = (r * 1.04) / px;

  for (let f = 0; f < FRAMES; f++) {
    const t = f / (FRAMES - 1);
    const reach = (x: number, y: number) => {
      const a = Math.atan2(y, x);
      const flat = Math.min(
        hw / Math.max(1e-3, Math.abs(Math.cos(a))),
        hh / Math.max(1e-3, Math.abs(Math.sin(a))),
      );
      const bumps =
        Math.sin(a * 3 + wave[0]) * 0.07 +
        Math.sin(a * 5 + wave[1]) * 0.06 +
        Math.sin(a * 9 + wave[2]) * 0.04;
      const crush = 1 + bumps * Math.sin(Math.min(1, t * 1.5) * 1.57) * 1.5;
      return lerp(flat, ball, t ** 0.8) * crush;
    };
    const inside = (i: number, j: number) => {
      const x = i - n / 2 + 0.5;
      const y = j - n / 2 + 0.5;
      return Math.hypot(x, y) <= reach(x, y) - 0.4;
    };
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        if (!inside(i, j)) {
          const near =
            inside(i - 1, j) ||
            inside(i + 1, j) ||
            inside(i, j - 1) ||
            inside(i, j + 1);
          if (!near) continue;
          g.fillStyle = ink.edge;
          g.fillRect(f * n + i, j, 1, 1);
          continue;
        }
        const x = i - n / 2 + 0.5;
        const y = j - n / 2 + 0.5;
        const u = x / ball;
        const v = y / ball;
        const near = facets
          .map((q) => ({ d: Math.hypot(u - q.x, v - q.y), lit: q.lit }))
          .sort((a, b) => a.d - b.d);
        const gap = (near[1]?.d ?? 1) - (near[0]?.d ?? 0);
        const lit = near[0]?.lit ?? 1;
        let tone = ink.paper;
        if (t > 0.15 && lit < lerp(-1, 0.12, t)) tone = ink.shade;
        if (t > 0.6 && lit < -0.38) tone = ink.fold;
        if (t > 0.1 && gap < (0.09 * px) / 2 + 0.03 * t && lit < 0.75)
          tone = tone === ink.paper ? ink.shade : ink.fold;
        // The slop itself: lines of text, lost as the page folds.
        const row = Math.round(y + hh);
        const every = px > 1 ? 3 : 4;
        const short = row % (every * 3) === 2 ? 0.1 : 0.62;
        if (row % every === 2 && Math.abs(y) < hh * 0.8 && t < 0.7)
          if (x > -hw * 0.68 && x < hw * short && gap > t * 0.3)
            tone = ink.fold;
        g.fillStyle = tone;
        g.fillRect(f * n + i, j, 1, 1);
      }
    }
  }
}

/** The pile from the side, `left` pages high, with the top sheet showing. */
export function drawPile(
  c: HTMLCanvasElement,
  w: number,
  h: number,
  row: number,
  left: number,
  ink: Inks,
) {
  const px = row >= 2 ? 2 : 1;
  const g = size(c, w, h, px);
  const W = c.width;
  const H = c.height;
  if (!left) {
    // An empty place: the corners of where the pile was.
    g.fillStyle = ink.rim;
    const len = Math.round(5 / px) + 1;
    for (const x of [1, W - 1 - len]) g.fillRect(x, H - 1, len, 1);
    for (const x of [1, W - 2]) g.fillRect(x, H - len, 1, len);
    return;
  }
  const rnd = createRng(16);
  const pad = Math.round(5 / px);
  const wide = W - pad * 2;
  const high = row / px;
  let y = H - 1;
  let shift = 0;
  for (let i = 0; i < left; i++) {
    shift = Math.round((rnd() - 0.5) * (6 / px));
    y = H - 1 - (i + 1) * high;
    g.fillStyle = ink.edge;
    g.fillRect(pad + shift - 1, y - 1, wide + 2, high + 2);
  }
  const again = createRng(16);
  for (let i = 0; i < left; i++) {
    shift = Math.round((again() - 0.5) * (6 / px));
    y = H - 1 - (i + 1) * high;
    g.fillStyle = i % 2 ? ink.paper : ink.shade;
    g.fillRect(pad + shift, y, wide, high);
  }
  // The top sheet, seen from a little above.
  const deep = Math.round(10 / px);
  for (let k = 0; k <= deep; k++) {
    const lean = Math.round(k * 0.5);
    const x = pad + shift + lean;
    const span = wide - lean * 2;
    g.fillStyle = ink.edge;
    g.fillRect(x - 1, y - k - 1, span + 2, 1);
    if (k === deep) break;
    g.fillRect(x - 1, y - k, 1, 1);
    g.fillRect(x + span, y - k, 1, 1);
    g.fillStyle = ink.paper;
    g.fillRect(x, y - k, span, 1);
    if (k % 2 && k < deep - 1) {
      g.fillStyle = ink.fold;
      g.fillRect(x + 2, y - k, span * (k % 4 === 1 ? 0.5 : 0.75), 1);
    }
  }
}

/** The bin: its dark inside (`back`) or the wires in front of the pages. */
export function drawBin(
  c: HTMLCanvasElement,
  part: "back" | "front",
  w: number,
  h: number,
  foot: number,
  px: number,
  ink: Inks,
) {
  const g = size(c, w, h, px);
  const W = c.width;
  const H = c.height;
  const inset = ((w / 2 - foot) / px) * 0.9;
  const rim = Math.max(2, Math.round(4 / px));
  const gap = px > 1 ? 5 : 7;
  for (let y = 0; y < H; y++) {
    const k = Math.round((inset * y) / H);
    const x1 = 1 + k;
    const x2 = W - 2 - k;
    for (let x = x1; x <= x2; x++) {
      const wall = x === x1 || x === x2 || y === H - 1;
      if (part === "back") g.fillStyle = y < rim ? ink.fold : ink.dark;
      else if (y < rim) g.fillStyle = y === rim - 1 ? ink.fold : ink.rim;
      else if (wall) g.fillStyle = ink.edge;
      else if (x === x1 + 1 || x === x2 - 1 || y >= H - 3)
        g.fillStyle = ink.rim;
      else if ((x + y) % gap === 0 || (x - y + 700) % gap === 0)
        g.fillStyle = ink.fold;
      else continue;
      g.fillRect(x, y, 1, 1);
    }
  }
}
