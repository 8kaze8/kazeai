/**
 * The Word Wall's pixel art (P-DEC-11): an old stone stele, broken at the
 * top right, on a plinth, with three carved runes. Code-owned art (24×26,
 * drawn through JSX as path data, like `os/ui/pixels.ts`); the runes are
 * our own scratches, not anyone's alphabet.
 */
export const WALL_W = 24;
export const WALL_H = 26;

/** Top row of the stele per column 1…22 (the broken corner on the right). */
const TOP = [3, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 3, 4, 5, 6, 8];
/** Mortar rows, and the joints of each course (x positions). */
const MORTAR_ROWS = [7, 16, 22];
const JOINTS: ReadonlyArray<readonly [number, number, readonly number[]]> = [
  [0, 6, [8, 16]],
  [8, 15, [8, 15]],
  [17, 21, [5, 13, 19]],
];
const PLINTH = 23;

const RUNES = [
  ["#...#", "##.##", "#.#.#", "..#..", "..#..", ".#.#.", "#...#"],
  ["..#..", ".#.#.", "#...#", ".#.#.", "..#..", "..#..", "#####"],
  ["#.#.#", "#.#.#", ".###.", "..#..", ".###.", "#...#", "#...#"],
] as const;
/** Where each rune's top-left cell is. */
const RUNE_AT: ReadonlyArray<readonly [number, number]> = [
  [3, 8],
  [10, 8],
  [17, 8],
];

const cell = (x: number, y: number) => `M${x} ${y}h1v1h-1z`;

function build() {
  let stone = "";
  let light = "";
  let mortar = "";
  const top = (x: number) =>
    x >= 1 && x <= 22 ? (TOP[x - 1] ?? WALL_H) : WALL_H;
  for (let x = 0; x < WALL_W; x++) {
    for (let y = 0; y < WALL_H; y++) {
      const plinth = y >= PLINTH;
      if (!plinth && y < top(x)) continue;
      const joint = JOINTS.some(
        ([a, b, xs]) => y >= a && y <= b && xs.includes(x),
      );
      if (!plinth && (MORTAR_ROWS.includes(y) || joint)) mortar += cell(x, y);
      else if (
        y === PLINTH ||
        (!plinth && (y === top(x) || MORTAR_ROWS.includes(y - 1)))
      )
        light += cell(x, y);
      else stone += cell(x, y);
    }
  }
  const runes = RUNES.map((rows, i) => {
    const [ox, oy] = RUNE_AT[i] ?? [0, 0];
    let d = "";
    rows.forEach((r, y) =>
      [...r].forEach((c, x) => {
        if (c === "#") d += cell(ox + x, oy + y);
      }),
    );
    return d;
  });
  return { stone, light, mortar, runes };
}

/** Path data, computed once. */
export const WALL_PATHS = build();
