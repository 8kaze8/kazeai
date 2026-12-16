/**
 * The neofetch logo (ascii.js `KOS.asciiAlba`): Alba's own pixels, read back
 * as characters. Each cell takes the most common colour under it (the nose
 * and her eyes weigh more, outlines less) and becomes a glyph + a colour
 * class (`n-coat`, `n-cyan`, …).
 */
import { COATS } from "@/features/alba/engine/coats";
import { renderAlbaStill } from "@/features/alba/engine/still";
import type { CoatName } from "@/features/os/model/bus";

/** One cell: the character and its colour key ("" = no colour). */
export type LogoCell = readonly [string, string];

const hex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;

/** Glyph table for a coat (later keys win, as in the object literal). */
function glyphs(coat: CoatName): Map<string, LogoCell> {
  const c = COATS[coat];
  const pairs: Array<[string, LogoCell]> = [
    [c.base, ["%", "coat"]],
    [c.warm, ["#", "coat2"]],
    [c.stripe, [":", "stripe"]],
    [c.white, ["@", "ink"]],
    [c.shade, ["+", "cyan"]],
    [c.far, ["=", "far"]],
    [c.farLow, ["+", "cyan"]],
    [c.inner, ["v", "rose"]],
    [c.nose, ["o", "rose"]],
    [c.collar, ["$", "cyan"]],
    [c.bell, ["O", "amber"]],
    [c.lilac, ["*", "lilac"]],
    ["#b9a5ff", ["O", "lilac"]],
    ["#5ff0d8", ["O", "cyan"]],
    ["#ffffff", ["O", "ink"]],
    ["#25f4f4", [".", "cyan"]],
    [c.line, [" ", ""]],
  ];
  return new Map(pairs);
}

/** Pure part: RGBA pixels of the cat box → rows of cells, `w` wide. */
export function logoFromPixels(
  d: ArrayLike<number>,
  sw: number,
  sh: number,
  w: number,
  coat: CoatName,
): LogoCell[][] {
  const c = COATS[coat];
  const T = glyphs(coat);
  const kx = sw / w;
  const ky = kx * 2;
  const H = Math.round(sh / ky);
  const rows: LogoCell[][] = [];
  for (let y = 0; y < H; y++) {
    const r: LogoCell[] = [];
    for (let x = 0; x < w; x++) {
      const n = new Map<string, number>();
      let a = 0;
      let tot = 0;
      for (let j = (y * ky) | 0; j < (y + 1) * ky && j < sh; j++)
        for (let i = (x * kx) | 0; i < (x + 1) * kx && i < sw; i++) {
          tot++;
          const k = (j * sw + i) * 4;
          if (!d[k + 3]) continue;
          a++;
          const h = hex(d[k] ?? 0, d[k + 1] ?? 0, d[k + 2] ?? 0);
          n.set(
            h,
            (n.get(h) ?? 0) +
              (h === c.nose
                ? 3
                : h === "#b9a5ff"
                  ? 1.6
                  : h === c.line
                    ? 0.45
                    : 1),
          );
        }
      const top = [...n.entries()].sort((p, q) => q[1] - p[1])[0];
      r.push(
        a < tot * 0.3 || !top ? [" ", ""] : (T.get(top[0]) ?? ["%", "coat"]),
      );
    }
    rows.push(r);
  }
  return rows;
}

/** Alba sitting, `w` characters wide, in her current coat. */
export function asciiAlba(w: number, coat: CoatName = "tabby"): LogoCell[][] {
  const s = renderAlbaStill({ pose: "sit", scale: 2, coat });
  const g = s.canvas.getContext("2d", { willReadFrequently: true });
  if (!g) return [];
  const d = g.getImageData(s.x, s.y, s.w, s.h).data;
  return logoFromPixels(d, s.w, s.h, w, coat);
}
