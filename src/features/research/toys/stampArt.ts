/** The stamp, the plan sheets and the paper plane, one character a pixel. */
import { ctx2d, makeCanvas } from "@/engine/canvas";
import { sprite, type Inks, type Sprite } from "./pen";

const STAMP = [
  "....nnnnn....",
  "...niiaacn...",
  "..niiaaaacn..",
  "..niaaaaacn..",
  "..naaaaaccn..",
  "...naaaccn...",
  "....niacn....",
  "....niacn....",
  "...nniacnn...",
  ".nnaaaaaccnn.",
  "niiaaaaaaaccn",
  "naaaaaaaacccn",
  "nnnnnnnnnnnnn",
  "nrrrrrrrrrrrn",
  ".nnnnnnnnnnn.",
] as const;

const PLANE = [
  ".nnn.............",
  ".niinnn..........",
  "..niiiinnn.......",
  "..niicciiinnn....",
  "...niccciiiiinnn.",
  "...nddddddddddiin",
  "..niiiiinddnnnn..",
  "..niinnnddn......",
  "..nnn.nddn.......",
  "......nnn........",
] as const;

/** What the rubber leaves: a ring with a tick, a little worn. */
const MARK = [
  "...rrrrr...",
  ".rr.....r..",
  ".r.......r.",
  "r......rr.r",
  "r.....rr..r",
  "r.rr.rr...r",
  "r..rrr.....",
  ".r..r....r.",
  "..r.....rr.",
  "...rrrrr...",
] as const;

/** The ad on the plan; each sheet has the next one. */
const ADS = [
  ["ssssssss", "ssssaass", "ssssaass", "smssssss", "mmmssmss", "mmmmmmmm"],
  ["llllllll", "llccccll", "lcciiccl", "lcciiccl", "llccccll", "llllllll"],
  ["aaaaaaaa", "anaaaana", "aaaaaaaa", "anaaaana", "aannnnaa", "aaaaaaaa"],
] as const;

export const SHEET_W = 25;

function sheet(ink: Inks, u: number, rows: number, n: number): Sprite {
  const art = makeCanvas(SHEET_W, rows);
  const g = ctx2d(art);
  const box = (x: number, y: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  box(0, 0, SHEET_W, rows, ink.night);
  box(1, 1, SHEET_W - 2, rows - 2, ink.ink);
  box(1, rows - 2, SHEET_W - 2, 1, ink.dim);
  box(3, 3, 12, 1, ink["tile-c"]);
  // the turned corner
  box(SHEET_W - 4, 0, 4, 1, "transparent");
  g.clearRect(SHEET_W - 3, 0, 3, 1);
  g.clearRect(SHEET_W - 2, 1, 2, 1);
  g.clearRect(SHEET_W - 1, 2, 1, 1);
  box(SHEET_W - 4, 0, 1, 4, ink.night);
  box(SHEET_W - 3, 1, 1, 1, ink.night);
  box(SHEET_W - 3, 2, 2, 1, ink.dim);
  box(SHEET_W - 2, 2, 1, 1, ink.night);
  box(SHEET_W - 4, 3, 4, 1, ink.night);
  const colours: Record<string, string> = {
    s: ink.sky,
    a: ink.amber,
    m: ink.mint,
    l: ink.lilac,
    c: ink.coral,
    i: ink.ink,
    n: ink.night,
  };
  (ADS[n % ADS.length] ?? ADS[0]).forEach((row, y) =>
    [...row].forEach((c, x) => box(3 + x, 6 + y, 1, 1, colours[c] ?? ink.ink)),
  );
  for (let y = 6; y < rows - 3; y += 2)
    box(13, y, y % 4 === 2 ? 9 : 6, 1, ink.dim);
  for (let y = 14; y < rows - 3; y += 2) box(3, y, 8, 1, ink.dim);
  return { art, w: SHEET_W * u, h: rows * u };
}

export function drawParts(ink: Inks, u: number, rows: number) {
  const base = {
    n: ink.night,
    i: ink.ink,
    a: ink.amber,
    c: ink.coral,
    d: ink.dim,
  };
  return {
    stamp: sprite(STAMP, { ...base, r: ink.rose }, u),
    plane: sprite(PLANE, base, u),
    mark: sprite(MARK, { r: ink.coral }, u),
    sheets: ADS.map((_, n) => sheet(ink, u, rows, n)),
  };
}

/** The sheet with the mark printed on it, `x`, `y` cells from its middle. */
export function print(sheet: Sprite, mark: Sprite, x: number, y: number) {
  const art = makeCanvas(sheet.art.width, sheet.art.height);
  const g = ctx2d(art);
  g.drawImage(sheet.art, 0, 0);
  // Only on the paper: what falls over the edge doesn't print.
  g.beginPath();
  g.rect(1, 1, art.width - 2, art.height - 3);
  g.clip();
  g.globalCompositeOperation = "source-atop";
  g.drawImage(
    mark.art,
    Math.round(art.width / 2 + x - mark.art.width / 2),
    Math.round(art.height / 2 + y - mark.art.height / 2),
  );
  return { ...sheet, art };
}
