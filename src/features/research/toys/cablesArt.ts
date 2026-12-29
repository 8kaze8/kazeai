/** The pictures of the cables toy: node boxes with a socket, and the plugs. */
import { sprite, type InkName, type Inks, type Sprite } from "./pen";

/** What a step in a flow can be: mail, time, idea, code, fork, talk. */
const ICONS = [
  ["XXXXXXX", "XX...XX", "X.X.X.X", "X..X..X", "XXXXXXX"],
  ["..XXX..", ".X.X.X.", ".X.XXX.", ".X...X.", "..XXX.."],
  ["...X...", "..XXX..", "XXXXXXX", "..XXX..", "...X..."],
  ["..X.X..", ".X...X.", "X.....X", ".X...X.", "..X.X.."],
  ["....XXX", "...X...", "XXXX...", "...X...", "....XXX"],
  ["XXXXXXX", "X.....X", "X.X.X.X", "XXXXXXX", ".XX...."],
] as const;
const GLOW: readonly InkName[] = [
  "sky",
  "amber",
  "lilac",
  "lime",
  "rose",
  "cyan",
];

export interface NodeArt {
  off: Sprite;
  lit: Sprite;
  /** The moment the light arrives. */
  flash: Sprite;
}

/** The six boxes, `w` by `h` cells of 2 px. */
export function nodeArt(ink: Inks, w: number, h: number): NodeArt[] {
  return ICONS.map((icon, n) => {
    const px = Math.floor((w - 9) / 2);
    const mid = Math.floor(w / 2);
    const rows = Array.from({ length: h }, (_, y) =>
      Array.from({ length: w }, (_, x) => {
        const edgeX = x === 0 || x === w - 1;
        const edgeY = y === 0 || y === h - 1;
        if (edgeX && edgeY) return ".";
        // The socket is open at the bottom.
        if (y >= h - 2 && Math.abs(x - mid) <= 2) return "N";
        if (edgeX || edgeY) return "N";
        const ix = x - px;
        const iy = y - 1;
        if (ix >= 0 && ix < 9 && iy >= 0 && iy < 7)
          return icon[iy - 1]?.[ix - 1] === "X" ? "i" : "p";
        if (x === w - 2 && y === 1) return "l";
        if (y === 1 || x === 1) return "h";
        if (y === h - 2 || x === w - 2) return "s";
        return "b";
      }).join(""),
    );
    const glow = ink[GLOW[n] ?? "sky"];
    const paint = (i: string, p: string, l: string) =>
      sprite(
        rows,
        {
          N: ink.night,
          h: ink.dim,
          b: ink["tile-c"],
          s: ink.line,
          i,
          p,
          l,
        },
        2,
      );
    return {
      off: paint(ink["tile-c"], ink.night, ink.night),
      lit: paint(glow, ink.night, ink.lime),
      flash: paint(ink.night, glow, ink.ink),
    };
  });
}

const PLUG = [
  "..N.N..",
  "..m.m..",
  ".NNNNN.",
  "NhcccsN",
  "NhcccsN",
  "NhcccsN",
  ".NcccN.",
  "..NsN..",
  "..NsN..",
] as const;

export const CABLES: readonly InkName[] = ["coral", "mint"];
const SHADES: readonly InkName[] = ["rose", "lime"];

export const plugArt = (ink: Inks): Sprite[] =>
  CABLES.map((c, i) =>
    sprite(
      PLUG,
      {
        N: ink.night,
        m: ink.ink,
        h: ink.ink,
        c: ink[c],
        s: ink[SHADES[i] ?? c],
      },
      2,
    ),
  );
