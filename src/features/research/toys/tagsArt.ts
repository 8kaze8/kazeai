/** The pictures of the tags toy: four price tags and the ad they go on. */
import { ctx2d, makeCanvas } from "@/engine/canvas";
import { bayer, clamp } from "@/engine/math";
import { sprite, type InkName, type Inks, type Sprite } from "./pen";
import type { Point } from "./types";

const TAG = [
  "...NNNNN...",
  "..NhhhhhN..",
  ".NhaNNNaaN.",
  "NhaaN.NaasN",
  "NhaaNNNaasN",
  "NhaaaaaaasN",
  "NhaaaaaaasN",
  "NhaaaaaaasN",
  "NhaaaaaaasN",
  "NhaaaaaaasN",
  "NhaaaaaaasN",
  "NhaaaaaaasN",
  "NhaaaaaaasN",
  "NsssssssssN",
  ".NNNNNNNNN.",
] as const;

/** What can be in an ad: a look, a sound, a feeling, a word. */
const MARKS = [
  [".NNNNN.", "N..N..N", "N.NNN.N", "N..N..N", ".NNNNN."],
  ["..NNNN.", "..N..N.", "..N..N.", ".NN.NN.", ".NN.NN."],
  [".NN.NN.", "NNNNNNN", "NNNNNNN", ".NNNNN.", "..NNN..", "...N..."],
  ["NNNNNNN", "N.....N", "N.N.N.N", "N.....N", "NNNNNNN", "..N...."],
] as const;
const PAPER: readonly InkName[] = ["amber", "sky", "rose", "mint"];

export const TAG_W = 22;
export const TAG_H = 30;
/** From the hole to the tag's middle. */
export const HOLE = 8;

export function tagArt(ink: Inks): Sprite[] {
  return MARKS.map((mark, n) => {
    const rows = TAG.map((row, y) =>
      [...row].map((c, x) => (mark[y - 6]?.[x - 2] === "N" ? "N" : c)).join(""),
    );
    const paper = ink[PAPER[n] ?? "amber"];
    const s = sprite(rows, { N: ink.night, h: ink.ink, a: paper, s: paper }, 2);
    // The shaded edge is the paper with some night in it.
    const g = ctx2d(s.art);
    g.fillStyle = ink.night;
    g.globalAlpha = 0.28;
    g.fillRect(9, 3, 1, 10);
    g.fillRect(1, 13, 9, 1);
    return s;
  });
}

const SHOE = [
  "....NNNN............",
  "...NrrrrN...........",
  "...NrRRRRNN.........",
  "...NrRRWRWRNN.......",
  "..NNrRRRWRWRRNNNN...",
  ".NrrrRRRRWRRRRrrrNN.",
  "NrRRRRWWWRRRRRRRRRRN",
  "NRRRRRRRRWWWWWRRRRRN",
  "NWWWWWWWWWWWWWWWWWWN",
  "NddWWddWWddWWddWWddN",
  ".NNNNNNNNNNNNNNNNNN.",
] as const;

/** A small ad, `w` by `h` px: a shoe at sunrise and a button to buy it. */
export function adArt(ink: Inks, w: number, h: number): Sprite {
  const cw = Math.round(w / 2);
  const ch = Math.round(h / 2);
  const art = makeCanvas(cw, ch);
  const g = ctx2d(art);
  const fill = (x: number, y: number, a: number, b: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b));
  };
  fill(0, 0, cw, ch, ink.night);
  fill(1, 1, cw - 2, ch - 2, ink.ink);
  fill(2, ch - 2, cw - 3, 1, ink.dim);
  fill(cw - 2, 2, 1, ch - 3, ink.dim);
  const x0 = 3;
  const y0 = 3;
  const iw = cw - 6;
  const ih = ch - 6;
  const ground = Math.round(ih * 0.68);
  const sunX = iw * 0.72;
  const sunY = ground - ih * 0.2;
  const sunR = ih * 0.3;
  for (let y = 0; y < ih; y++)
    for (let x = 0; x < iw; x++) {
      const up = y / ground;
      let c = bayer(x, y) < up * 1.1 - 0.35 ? ink.rose : ink.lilac;
      if (Math.hypot(x + 0.5 - sunX, y + 0.5 - sunY) < sunR) c = ink.amber;
      const hill = ground - 2 - Math.round(3 * Math.sin(x * 0.17 + 0.6));
      if (y >= hill) c = ink["tile-c"];
      if (y >= ground) c = bayer(x, y) < 0.3 ? ink["tile-c"] : ink.line;
      fill(x0 + x, y0 + y, 1, 1, c);
    }
  // the words of the ad, too small to read
  fill(x0 + 2, y0 + 2, iw * 0.34, 2, ink.night);
  if (ih > 20) fill(x0 + 2, y0 + 5, iw * 0.22, 1, ink.night);
  const big = ih > 34 ? 2 : 1;
  const shoe = sprite(
    SHOE,
    { N: ink.night, r: ink.rose, R: ink.coral, W: ink.ink, d: ink.dim },
    1,
  );
  g.imageSmoothingEnabled = false;
  g.drawImage(
    shoe.art,
    Math.round(x0 + iw * (big > 1 ? 0.5 : 0.4) - 10 * big),
    Math.round(y0 + ground + 3 - 9 * big + (big > 1 ? 2 : 0)),
    20 * big,
    11 * big,
  );
  // the button
  const bw = big > 1 ? 18 : 10;
  const bh = big > 1 ? 7 : 4;
  const bx = x0 + iw - bw - 2;
  const by = y0 + ih - bh - 1;
  fill(bx, by, bw, bh, ink.night);
  fill(bx + 1, by, bw - 2, bh - 1, ink.lime);
  fill(bx + 3, by + Math.floor(bh / 2) - 1, bw - 6, 1, ink.night);
  return { art, w: cw * 2, h: ch * 2 };
}

interface Look extends Point {
  turn: number;
  /** How the hand strains it while the glue holds. */
  pull: Point;
  free: boolean;
  /** Height over what is behind it, for the shadow. */
  up: number;
  /** How much of it is off the ad already, 0 to 1. */
  off: number;
  size: number;
}

export function drawTag(
  g: CanvasRenderingContext2D,
  ink: Inks,
  s: Sprite,
  o: Look,
) {
  const far = Math.hypot(o.pull.x, o.pull.y);
  const paint = (art: () => void, dx: number, dy: number) => {
    g.save();
    g.translate(o.x + dx, o.y + dy);
    if (far > 0.5) {
      // Paper under strain: longer along the pull, thinner across.
      const a = Math.atan2(o.pull.y, o.pull.x);
      g.rotate(a);
      g.scale(1 + far * 0.013, 1 - far * 0.006);
      g.rotate(-a);
    }
    g.rotate(o.turn);
    g.scale(o.size, o.size);
    art();
    g.restore();
  };
  const shadow = () => {
    g.fillStyle = ink.night;
    g.fillRect(-TAG_W / 2 + 2, -TAG_H / 2 + 4, TAG_W - 4, TAG_H - 4);
  };
  g.globalAlpha = 0.45;
  paint(shadow, 1 + o.up * 0.5, 1 + o.up);
  g.globalAlpha = 1;
  const rows = TAG_H / 2;
  // The end the hand pulls comes up first, row after row.
  const fromTop = o.pull.y * Math.cos(o.turn) <= o.pull.x * Math.sin(o.turn);
  const paper = () => {
    if (o.free || (!o.off && far < 0.5)) {
      g.drawImage(s.art, -TAG_W / 2, -TAG_H / 2, TAG_W, TAG_H);
      return;
    }
    for (let r = 0; r < rows; r++) {
      const k = fromTop ? r : rows - 1 - r;
      const lift = Math.max(0, o.off * rows - k);
      const x = -TAG_W / 2 + clamp(o.pull.x, -8, 8) * 0.06 * lift;
      const y = -TAG_H / 2 + r * 2 - lift * lift * 0.045;
      g.drawImage(s.art, 0, r, 11, 1, x, y, TAG_W, 2.6 + lift * 0.05);
    }
  };
  paint(paper, 0, 0);
}
