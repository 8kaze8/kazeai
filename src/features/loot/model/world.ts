/**
 * "Wake the world" rules (play.js `KOS.world`), framework-free.
 *
 * - Each NEW kind of interaction raises the level by one (each key once).
 * - Level-ups are spaced at least 2.2 s apart. They are queued, not dropped
 *   (P-WORLD-04; the prototype's single timer coalesced bursts, the parity
 *   contract asks for a queue).
 * - Calm freezes bumps; turning calm on resets to 0 and forgets counted keys.
 */

export const WORLD_MAX = 5;
export const BUMP_GAP_MS = 2200;

/** Cat events that count as a bump (`KOS.catEvent COUNT`). */
export const COUNTED_CAT_EVENTS: ReadonlySet<string> = new Set([
  "wake",
  "pounce",
  "catch",
  "bonk",
  "pet",
  "topple",
]);

/** Sky level for each world level (`SKY` in v2-b-wild.html). */
export const SKY_FOR_WORLD = [1, 2, 2, 3, 4, 5] as const;

export function skyForWorld(level: number): number {
  return SKY_FOR_WORLD[Math.max(0, Math.min(WORLD_MAX, level))] ?? 1;
}

/** Bump key for an opened view: every quest counts as one kind. */
export function openKey(id: string, isQuest: boolean): string {
  return isQuest ? "quest" : id;
}

/** Bump key for entering a floor (Desk does not count). */
export function floorKey(floor: number): string | null {
  return floor === 1 ? null : `floor${floor}`;
}

export interface BumpInput {
  calm: boolean;
  level: number;
  /** Levels already waiting in the queue. */
  pending: number;
  seen: ReadonlySet<string>;
}

/** Whether `key` earns a (queued) level-up. */
export function acceptsBump(s: BumpInput, key: string): boolean {
  if (s.calm || s.level > WORLD_MAX - 1 || s.seen.has(key)) return false;
  return s.level + s.pending < WORLD_MAX;
}

/** Delay (ms) before the next queued level-up may happen. */
export function bumpDelay(lastLevelUpAt: number, now: number): number {
  return Math.max(0, lastLevelUpAt + BUMP_GAP_MS - now);
}
