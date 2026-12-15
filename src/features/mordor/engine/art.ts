/**
 * Mordor pixel art (mordor.js), typed one letter per pixel, exactly as in the
 * prototype. `toArt()` turns rows into run-length SVG path data per colour,
 * which the UI renders as <path> elements (no innerHTML).
 */

/** Palette: one letter → one colour (`C` in mordor.js). */
export const MORDOR_COLORS: Readonly<Record<string, string>> = {
  c: "#25f4f4",
  d: "#178f93",
  i: "#f6dcc0",
  a: "#ffc061",
  w: "#a9793f",
  g: "#2b6a55",
  G: "#3b8a6c",
  k: "#102222",
  r: "#57404a",
  R: "#775560",
  s: "#3a2a33",
  l: "#ff7566",
  e: "#8fb0ab",
  E: "#e8f6f3",
};

export interface ArtLayer {
  /** The palette letter (class `p-<ch>`). */
  ch: string;
  fill: string;
  d: string;
}

export interface PixelArt {
  w: number;
  h: number;
  layers: ArtLayer[];
}

/** Run-length encodes rows into per-colour paths (`art()` in mordor.js). */
export function toArt(rows: readonly string[]): PixelArt {
  const by = new Map<string, string[]>();
  const w = Math.max(...rows.map((r) => r.length));
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length;) {
      const ch = r[x] ?? ".";
      let n = 1;
      while (r[x + n] === ch) n++;
      if (MORDOR_COLORS[ch] !== undefined) {
        let list = by.get(ch);
        if (!list) by.set(ch, (list = []));
        list.push(`M${x} ${y}h${n}v1h-${n}z`);
      }
      x += n;
    }
  });
  return {
    w,
    h: rows.length,
    layers: [...by.entries()].map(([ch, d]) => ({
      ch,
      fill: MORDOR_COLORS[ch] ?? "",
      d: d.join(""),
    })),
  };
}

export const WALKER_TOP = [
  ".....c.....",
  "....cc.....",
  "...cccc....",
  ".cccccccc..",
  "...iiii.aa.",
  "...iiii.aa.",
  "..cccccc.w.",
  ".dcccccccw.",
  ".dccccc..w.",
  ".dccccc..w.",
  ".ddcccc..w.",
] as const;

export const WALKER_LEGS = [
  ["..d..c...w.", "..d..c...w."],
  [".d....c..w.", ".d.....c.w."],
  ["...dc....w.", "...cd....w."],
] as const;

/** The traveller, 3 leg frames. */
export const WALKER: readonly PixelArt[] = WALKER_LEGS.map((l) =>
  toArt([...WALKER_TOP, ...l]),
);

export const SHIRE = toArt([
  ".......w........",
  ".......w..GG....",
  "....GGGGGGGGG...",
  "..GGgggggggggG..",
  ".Gggkkkggggaggg.",
  "Ggggkakgggaaaggg",
  "gggkkkkkggaaaggg",
  "ggggkkkggggagggg",
  "gggggggggggggggg",
]);

/** The small volcano (thin bars). */
export const DOOM = toArt(
  [
    "...........lll.........",
    "..........Rllls........",
    ".........RRllsss.......",
    ".........RrlRrss.......",
    "........RRrlrrsss......",
    ".......RRrrllrrss......",
    ".......RrrrrlrrrssS....",
    "......RRrrrrlrrrsss....",
    ".....RRrrrrrllrrrsss...",
    ".....RrrrrrrrlrrrssSs..",
    "...RRRrrrrrrrrrrrrssss.",
    "..RRrrrrrrrrrrrrrrrsss.",
    ".RRrrrrrrrrrrrrrrrrssss",
    "RRrrrrrrrrrrrrrrrrrrsss",
  ].map((r) => r.replace(/S/g, "s")),
);

/** The big one: same mountain, seen from closer (generated, as in mordor.js). */
export const BIG_DOOM = (() => {
  const W = 34;
  const half = [
    3, 3, 4, 4, 5, 5, 6, 7, 7, 8, 8, 9, 10, 10, 11, 12, 13, 14, 14, 15, 17,
  ];
  const lava: ReadonlyArray<readonly [number, number]> = [
    [-3, 3],
    [-2, 2],
    [-1, 1],
    [0, 1],
    [0, 1],
    [1, 1],
    [1, 2],
    [2, 2],
    [2, 2],
    [1, 2],
    [1, 1],
    [1, 1],
    [2, 2],
    [2, 3],
    [3, 3],
  ];
  const crack = [5, 6, 6, 7];
  return toArt(
    half.map((h, y) => {
      let r = "";
      for (let x = 0; x < W; x++) {
        const d = x - 16;
        const l = lava[y];
        if (d < -h || d >= h) {
          r += ".";
          continue;
        }
        if (
          (l && d >= l[0] && d <= l[1]) ||
          (y > 11 && y < 16 && d === -(crack[y - 12] ?? 0) + 1)
        ) {
          r += "l";
          continue;
        }
        const k = Math.floor(h * 0.45) + (y % 3 ? 0 : 1);
        r +=
          d < -h + 1 + Math.floor(h / 4) + (y % 4 === 1 ? 1 : 0)
            ? "R"
            : d >= h - k
              ? "s"
              : "r";
      }
      return r;
    }),
  );
})();

export const FLAME = toArt([
  "...a.....",
  "...a..a..",
  ".a.aa....",
  "...ala.a.",
  "..aalaa..",
  "..alla...",
]);

export const CAMP = toArt(["..a..", ".aaa.", ".ala.", "wwwww"]);

export const EAGLE: readonly PixelArt[] = [
  toArt(["EE.......EE", ".EEe...eEE.", "..EEeeeEE..", "....eee...."]),
  toArt(["...........", "....eee....", "..EEeeeEE..", "EEE.....EEE"]),
];
