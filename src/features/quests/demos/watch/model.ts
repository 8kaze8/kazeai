/**
 * The Watchtower's night shift (quests2.js `V.watch`): incidents scattered
 * over an 840 × 300 canvas, sorted by the triage agent into jobs laid out
 * 8 to a row.
 */

export const W = 840;
export const H = 300;
export const COLORS = [
  "#25f4f4",
  "#ffc061",
  "#bda0ff",
  "#ff7566",
  "#7ee6a1",
  "#8fc1ff",
] as const;

export interface Dot {
  x: number;
  y: number;
  /** Its job's centre. */
  tx: number;
  ty: number;
  /** Job index. */
  j: number;
  /** Start delay (fraction of the run). */
  d: number;
  /** Angle of its place around the job's centre. */
  a: number;
}

/** A job's centre: 8 per row, 100 px apart, rows 140 px apart. */
export const jobCenter = (j: number): [number, number] => [
  70 + (j % 8) * 100,
  80 + ((j / 8) | 0) * 140,
];

/** `mk()`: a fresh night of incidents. */
export function scatter(
  incidents: number,
  jobs: number,
  rnd: () => number = Math.random,
): Dot[] {
  return Array.from({ length: incidents }, (_, i) => {
    const j = i % jobs;
    const [tx, ty] = jobCenter(j);
    return {
      x: 20 + rnd() * 800,
      y: 16 + rnd() * 268,
      tx,
      ty,
      j,
      d: rnd() * 0.35,
      a: rnd() * 6.3,
    };
  });
}

/** Where a dot is at run progress p, and whether it has started moving. */
export function dotAt(
  q: Dot,
  p: number,
): { x: number; y: number; on: boolean } {
  const t = Math.max(0, Math.min(1, (p - q.d) / 0.6));
  const e = t * t * (3 - 2 * t);
  const r = 32 * e;
  return {
    x: q.x + (q.tx + Math.cos(q.a) * r - q.x) * e,
    y: q.y + (q.ty + Math.sin(q.a) * r - q.y) * e,
    on: t > 0,
  };
}
