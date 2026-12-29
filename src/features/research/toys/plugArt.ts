/** The pictures of the plug toy: the plug, its box, and four devices. */
import { clamp } from "@/engine/math";
import type { Bounce } from "./cord";
import { block, sprite, type Inks, type Sprite } from "./pen";

const PLUG = [
  "....NNN....",
  "...NhcsN...",
  "..NNNNNNN..",
  ".NhhhhhhhN.",
  "NhcccccccsN",
  "NhcNcNcNcsN",
  "NhcNcNcNcsN",
  "NhcccccccsN",
  "NNNNNNNNNNN",
  "..NiN.NiN..",
  "..NiN.NiN..",
  "..NNN.NNN..",
] as const;
/** For the low strip. */
const SHORT = [
  "...NNNNN...",
  ".NNhhhhhNN.",
  "NhcccccccsN",
  "NhcccccccsN",
  "NNNNNNNNNNN",
  "..NiN.NiN..",
  "..NiN.NiN..",
  "..NNN.NNN..",
] as const;

/** A device, in cells; they all have the same socket on top. */
export const WIDE = 19;
export const TALL = 17;
export const LOW = 11;
/** How many cells of the plug go into the socket. */
export const SINK = 3;

export const plugArt = (ink: Inks, low: boolean, cell: number): Sprite =>
  sprite(
    low ? SHORT : PLUG,
    { N: ink.night, h: ink.ink, c: ink.lilac, s: ink.sky, i: ink.dim },
    cell,
  );

export interface Device {
  x: number;
  on: boolean;
  /** Seconds since it got or lost its power. */
  t: number;
  /** What is left in it, 0 to 1. */
  power: number;
  /** The fan: where its blades are and how fast they go. */
  turn: number;
  spin: number;
  open: Bounce;
  dx: Bounce;
  dy: Bounce;
}

/** Draws a block given in cells from the device's top left. */
type Put = (x: number, y: number, w: number, h: number, c: string) => void;
type Draw = (put: Put, ink: Inks, d: Device, h: number) => void;

/** A box with an outline, a lit top and a shaded side. */
const casing = (put: Put, ink: Inks, h: number, fill: string) => {
  put(1, 3, WIDE - 2, h - 3, ink.night);
  put(0, 4, WIDE, h - 5, ink.night);
  put(1, 4, WIDE - 2, h - 5, fill);
  put(1, 4, WIDE - 2, 1, ink.ink);
};

/** The light comes in jerks, and goes in one breath. */
const flicker = (d: Device) => {
  if (!d.on) return d.power;
  if (d.t < 0.09 || (d.t > 0.2 && d.t < 0.36)) return 1;
  return d.t < 0.5 ? 0.15 : 1;
};

const lantern: Draw = (put, ink, d, h) => {
  casing(put, ink, h, ink["tile-c"]);
  const tall = h - 7;
  put(2, 5, WIDE - 4, tall, ink.night);
  put(3, 5, WIDE - 6, tall, ink.raised);
  const mid = 5 + Math.floor(tall / 2);
  const light = flicker(d);
  if (light > 0.05) {
    const near = light > 0.6 ? WIDE - 6 : light > 0.3 ? 9 : 5;
    put(9.5 - near / 2, 5, near, tall, light > 0.3 ? ink.amber : ink.coral);
    if (light > 0.6) put(5, 6, WIDE - 10, tall - 2, ink.ink);
  }
  const bulb = light > 0.3 ? ink.amber : ink.dim;
  put(8, mid - 2, 3, 4, bulb);
  put(7, mid - 1, 5, 2, bulb);
  put(8, 5, 3, 1, ink.night);
  // the bars of the lantern
  put(6, 5, 1, tall, ink.night);
  put(12, 5, 1, tall, ink.night);
};

/** After this long the blades are too fast to be seen: a still blur. */
export const BLUR = 1.7;
const fan: Draw = (put, ink, d, h) => {
  casing(put, ink, h, ink.sky);
  const r = (h - 5) / 2;
  const cy = 4 + r;
  const blur = d.on && d.t > BLUR;
  for (let y = Math.floor(cy - r); y < cy + r; y++)
    for (let x = Math.floor(9.5 - r); x < 9.5 + r; x++) {
      const dx = x + 0.5 - 9.5;
      const dy = y + 0.5 - cy;
      const far = Math.hypot(dx, dy);
      if (far > r) continue;
      const part = (Math.atan2(dy, dx) - d.turn) / (Math.PI / 2);
      const blade = part - Math.floor(part) < 0.5;
      let c = blade ? ink.ink : ink.night;
      if (blur) c = Math.round(far) % 2 ? ink.dim : ink.ink;
      if (far > r - 0.8) c = ink.night;
      if (far < 1.3) c = ink.coral;
      put(x, y, 1, 1, c);
    }
};

const screen: Draw = (put, ink, d, h) => {
  casing(put, ink, h, ink.rose);
  const tall = h - 7;
  put(2, 5, WIDE - 4, tall, ink.night);
  const mid = 5 + tall / 2;
  // Like an old tube: a line that opens, or falls together again.
  const wide = d.on ? clamp(d.t / 0.16, 0, 1) : clamp(d.power * 3, 0, 1);
  const up = d.on
    ? clamp((d.t - 0.16) / 0.2, 0, 1)
    : clamp((d.power - 0.6) * 3, 0, 1);
  const lit = d.on || d.power > 0;
  if (lit) {
    const w = Math.round((wide * (WIDE - 6)) / 2) * 2 + 1;
    const o = Math.max(1, Math.round(up * tall));
    put(9.5 - w / 2, Math.round(mid - o / 2), w, o, up ? ink.mint : ink.ink);
  }
  const awake = d.on && d.t > 0.65 && !(d.t > 1.5 && d.t < 1.62);
  const face = up === 1 ? ink.night : lit ? null : ink.line;
  if (!face) return;
  const eye = Math.floor(5 + tall * 0.25);
  const size = tall > 6 ? 3 : 2;
  for (const x of [6, 11])
    if (awake) put(x, eye, 2, size, face);
    else put(x - 0.5, eye + size - 1, 3, 1, face);
  if (!d.on || d.t < 1) return;
  const lip = 5 + tall - (tall > 6 ? 3 : 1);
  put(7, lip, 5, 1, face);
  if (tall > 6) {
    put(6, lip - 1, 1, 1, face);
    put(12, lip - 1, 1, 1, face);
  }
};

const drawer: Draw = (put, ink, d, h) => {
  casing(put, ink, h, ink.coral);
  const out = clamp(Math.round(d.open.at * 3), 0, 4);
  put(2, 9, WIDE - 4, h - 10, ink.night);
  const up = Math.round(clamp(d.open.at, 0, 1.4) * 5);
  if (up > 0) {
    // A flower was folded up in there.
    put(9, 10 - up, 1, up + out, ink.lime);
    put(7, 11 - Math.ceil(up / 2), 2, 1, ink.lime);
    if (up > 1) {
      put(7, 7 - up, 5, 5, ink.night);
      put(8, 7 - up, 3, 5, ink.ink);
      put(7, 8 - up, 5, 3, ink.ink);
      put(8, 8 - up, 3, 3, ink.amber);
    }
  }
  const y = 9 + out;
  put(1, y, WIDE - 2, 5, ink.night);
  put(2, y, WIDE - 4, 4, ink.amber);
  put(2, y, WIDE - 4, 1, ink.ink);
  put(7, y + 2, 5, 1, ink.night);
};

const DRAWS: readonly Draw[] = [lantern, fan, screen, drawer];

export function drawDevice(
  g: CanvasRenderingContext2D,
  ink: Inks,
  d: Device,
  kind: number,
  bottom: number,
  h: number,
  cell: number,
) {
  const left = d.x - (WIDE * cell) / 2 + d.dx.at;
  const top = bottom - h * cell + d.dy.at;
  const put: Put = (x, y, w, tall, c) =>
    block(g, left + x * cell, top + y * cell, w * cell, tall * cell, c);
  if (!kind) {
    const light = flicker(d);
    g.globalAlpha = 0.16 * light;
    put(-4, 5, WIDE + 8, h - 7, ink.amber);
    put(-2, 3, WIDE + 4, h - 3, ink.amber);
    g.globalAlpha = 1;
  }
  DRAWS[kind]?.(put, ink, d, h);
  // the socket, the same on every one of them
  put(3, 0, 13, 4, ink.night);
  put(4, 1, 11, 2, ink.dim);
  put(4, 0, 2, 1, ink.ink);
  put(9, 0, 1, 1, ink.ink);
  put(13, 0, 2, 1, ink.ink);
  if (kind) put(WIDE - 3, h - 2, 2, 1, d.power > 0.5 ? ink.lime : ink.night);
}

/** The box the cable comes from, hanging from the top edge. */
export function drawBox(
  g: CanvasRenderingContext2D,
  ink: Inks,
  x: number,
  y: number,
  h: number,
  cell: number,
  live: boolean,
) {
  const put: Put = (a, b, w, tall, c) =>
    block(g, x + (a - 7.5) * cell, y + b * cell, w * cell, tall * cell, c);
  put(0, 0, 15, h - 1, ink.night);
  put(4, h - 1, 7, 1, ink.night);
  put(1, 0, 13, h - 2, ink["tile-c"]);
  put(1, 0, 13, 1, ink.dim);
  put(11, 1, 2, 1, live ? ink.lime : ink.night);
  if (h > 4) for (const a of [2, 4, 6]) put(a, 2, 1, 2, ink.night);
}
