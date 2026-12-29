/**
 * The yarn beside a post: what reading opens, and where the ball waits when
 * the margin is too narrow for it. Pure; the drawing is engine/edgeYarn.ts.
 */

/** Posts (by key) that have the yarn. */
export const YARN_POSTS: ReadonlySet<string> = new Set([
  "creative-tech-trends-2026",
]);

/** What a touch does. `peek`: how much of Alba comes up, 0…1. */
export type Reaction =
  | { kind: "sway" | "spin" | "hop" | "unwind" | "caught" }
  | { kind: "peek"; peek: number };

const FIRST = ["sway", "spin", "hop", "unwind"] as const;

/** Every finished chapter opens the next reaction; the last one is Alba's. */
export function reactionFor(finished: number, total: number): Reaction {
  if (total > 0 && finished >= total) return { kind: "caught" };
  const kind = FIRST[Math.max(0, finished)];
  if (kind) return { kind };
  const step = finished - FIRST.length + 1;
  const steps = Math.max(1, total - FIRST.length);
  return { kind: "peek", peek: 0.3 + 0.6 * Math.min(1, step / steps) };
}

/**
 * Chapters read to their end: the seen ones before the current one, and all
 * of them once the end of the text is reached. Skipped ones don't count.
 */
export function finishedChapters(
  ids: readonly string[],
  seen: readonly string[],
  current: string,
  end: boolean,
): number {
  const has = new Set(seen);
  if (end) return ids.filter((id) => has.has(id)).length;
  const at = ids.indexOf(current);
  return ids.slice(0, Math.max(0, at)).filter((id) => has.has(id)).length;
}

export interface Span {
  top: number;
  bottom: number;
}

/**
 * The gap the ball waits in. It never moves while it can be seen: once it is
 * out of view it goes to the next gap ahead that is out of view too.
 */
export function pickSpot(
  spots: readonly Span[],
  at: number,
  view: Span,
  down: boolean,
): number {
  const here = spots[at];
  if (here && here.bottom > view.top && here.top < view.bottom) return at;
  if (down) {
    const next = spots.findIndex((s) => s.top >= view.bottom);
    return next < 0 ? spots.length - 1 : next;
  }
  const prev = spots.findLastIndex((s) => s.bottom <= view.top);
  return Math.max(0, prev);
}
