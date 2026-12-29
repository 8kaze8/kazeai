/** The pictures of the magnet toy: a two-faced horseshoe and two families. */
import { sprite, type Inks, type Sprite } from "./pen";
import type { Point } from "./types";

export interface Note extends Point {
  kind: 0 | 1;
  face: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  /** Squashed by the snap onto the magnet, 1 to 0. */
  flat: number;
  clings: boolean;
  /** Shaken off: not caught again before this runs out, s. */
  loose: number;
  /** Where it was at the last look, to see whether anything still moves. */
  seen: Point;
}

/** Speech bubbles: found by what they mean. */
const BUBBLES = [
  [".hhhhh.", "hcccccs", "hcccccs", "hncncns", "hcccccs", ".csssc.", "..cs..."],
  [".hhhhh.", "hcccccs", "hcnccns", "hncnncs", "hcccccs", ".csssc.", "..cs..."],
] as const;
/** Square tokens with a code: found by the exact sign on them. */
const CODES = [
  ["hhhhhhh", "hcncncs", "hnnnnns", "hcncncs", "hnnnnns", "hcncncs", "sssssss"],
  ["hhhhhhh", "hncnncs", "hncnncs", "hncnncs", "hncnncs", "hcccccs", "sssssss"],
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

/** `w` by `h` cells, open at the bottom, with pale tips. */
function horseshoe(w: number, h: number): string[] {
  const mid = (w - 1) / 2;
  const leg = 4;
  const bow = w / 2;
  return outline(
    Array.from({ length: h }, (_, y) =>
      Array.from({ length: w }, (_, x) => {
        const dx = Math.abs(x - mid);
        const dy = Math.max(0, bow - 0.5 - y);
        const far = Math.hypot(dx, dy);
        if (far > bow - 0.1 || far < bow - leg) return ".";
        if (y >= h - 3) return y === h - 1 || x === w - 1 ? "d" : "t";
        if (y === h - 4) return "n";
        // Light on the upper left edge, shade on the right one.
        if (far > bow - 1.3) return x < mid + 2 ? "h" : "s";
        return x > mid && far < bow - leg + 1 ? "s" : "c";
      }).join(""),
    ),
  );
}

export interface MagnetArt {
  /** By pole: 0 pulls bubbles, 1 pulls codes. */
  shoe: [Sprite, Sprite];
  notes: [Sprite[], Sprite[]];
}

export function magnetArt(ink: Inks, cell: number, low: boolean): MagnetArt {
  const base = { n: ink.night, h: ink.ink, t: ink.ink, d: ink.dim };
  const tones = [
    { ...base, c: ink.lilac, s: ink["tile-c"] },
    { ...base, c: ink.amber, s: ink.coral },
  ] as const;
  const rows = low ? horseshoe(13, 10) : horseshoe(15, 13);
  return {
    shoe: [sprite(rows, tones[0], cell), sprite(rows, tones[1], cell)],
    notes: [
      BUBBLES.map((b) => sprite(outline(b), tones[0], cell)),
      CODES.map((b) => sprite(outline(b), tones[1], cell)),
    ],
  };
}
