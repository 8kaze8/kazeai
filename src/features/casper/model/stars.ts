/**
 * Casper's constellation (P-DEC-14): a handful of stars that, looked at
 * closely, are a white cat sitting with his tall ears up. The two eye
 * stars are the only coloured ones: blue on the viewer's left, amber on
 * the right, as his were. Pure data and geometry, in the drawing's own
 * units (`VIEW`); the component scales it.
 */

/** The drawing's box (SVG viewBox units). */
export const VIEW = { w: 104, h: 120 } as const;

export type StarKind = "star" | "bright" | "eyeBlue" | "eyeAmber";

export interface Star {
  id: string;
  x: number;
  y: number;
  kind: StarKind;
}

export const STARS: readonly Star[] = [
  { id: "earL", x: 26, y: 4, kind: "bright" },
  { id: "earLb", x: 42, y: 24, kind: "star" },
  { id: "earRb", x: 62, y: 24, kind: "star" },
  { id: "earR", x: 78, y: 4, kind: "bright" },
  { id: "cheekL", x: 20, y: 40, kind: "star" },
  { id: "cheekR", x: 84, y: 40, kind: "star" },
  { id: "chin", x: 52, y: 54, kind: "star" },
  { id: "eyeL", x: 40, y: 36, kind: "eyeBlue" },
  { id: "eyeR", x: 64, y: 36, kind: "eyeAmber" },
  { id: "neckL", x: 31, y: 62, kind: "star" },
  { id: "neckR", x: 73, y: 62, kind: "star" },
  { id: "hipL", x: 14, y: 102, kind: "bright" },
  { id: "pawL", x: 40, y: 116, kind: "star" },
  { id: "pawR", x: 64, y: 116, kind: "star" },
  { id: "hipR", x: 90, y: 102, kind: "star" },
  { id: "tail", x: 101, y: 80, kind: "star" },
];

/** The constellation's lines, star id to star id (eyes stand alone). */
export const LINES: readonly (readonly [string, string])[] = [
  ["earL", "earLb"],
  ["earLb", "earRb"],
  ["earRb", "earR"],
  ["earR", "cheekR"],
  ["cheekR", "chin"],
  ["chin", "cheekL"],
  ["cheekL", "earL"],
  ["cheekL", "neckL"],
  ["neckL", "hipL"],
  ["hipL", "pawL"],
  ["pawL", "pawR"],
  ["pawR", "hipR"],
  ["hipR", "neckR"],
  ["neckR", "cheekR"],
  ["hipR", "tail"],
];

const byId = new Map(STARS.map((s) => [s.id, s]));

/** All lines as one SVG path (`M x y L x y …`). */
export function linesPath(): string {
  return LINES.map(([a, b]) => {
    const p = byId.get(a);
    const q = byId.get(b);
    if (!p || !q) throw new Error(`unknown star ${p ? b : a}`);
    return `M${p.x} ${p.y}L${q.x} ${q.y}`;
  }).join("");
}

/** How long the caption stays before it fades, ms. */
export const CAPTION_MS = 4800;
/** How long it takes to fade (CSS), ms. */
export const CAPTION_FADE_MS = 1200;

/** A horizontal span on the page (px). */
export interface Span {
  left: number;
  right: number;
}

/**
 * Where Alba sits to look up at the stars (page x). Beside them (on either
 * side) or beside the Word Wall, never in front of the wall (its words and
 * label must stay readable) and never right under the stars when her head
 * would reach them; of what is left, the spot nearest the stars (then
 * nearest her). `cat.y` = her feet, `U` = her unit, `vw` = page width.
 */
export function gazeSpot(
  stars: Span & { bottom: number },
  cat: { x: number; y: number; U: number },
  vw: number,
  wall: Span | null,
): number {
  const { U } = cat;
  const half = 34 * U;
  const fit = (x: number) =>
    Math.min(Math.max(x, half), Math.max(half, vw - half));
  const hits = (x: number, s: Span) => x + half > s.left && x - half < s.right;
  // sitting, she is about 80 units tall
  const reach = cat.y - 80 * U < stars.bottom + 8;
  const mid = (stars.left + stars.right) / 2;
  const spots = [
    stars.left - 46 * U,
    stars.right + 46 * U,
    ...(wall ? [wall.left - 40 * U, wall.right + 40 * U] : []),
  ].map(fit);
  const ok = spots.filter(
    (x) => !(wall && hits(x, wall)) && !(reach && hits(x, stars)),
  );
  const near = (a: number, b: number) =>
    Math.abs(b - mid) < Math.abs(a - mid) ||
    (Math.abs(b - mid) === Math.abs(a - mid) &&
      Math.abs(b - cat.x) < Math.abs(a - cat.x))
      ? b
      : a;
  return (ok.length ? ok : spots).reduce(near);
}
