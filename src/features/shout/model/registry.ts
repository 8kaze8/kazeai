/**
 * The shout's shared state for this visit: when Alba last shouted (the
 * cooldown is not saved; a reload rests her voice) and the Roof's shout,
 * registered by the Word Wall while it is mounted, so the terminal's
 * `fusrodah` can ask for it without importing the wall.
 */
import type { ShoutSource } from "@/features/os/model/bus";

let last: number | null = null;
let roof: ((source: ShoutSource) => boolean) | null = null;

/** `performance.now()` of the last shout, or null. */
export const lastShoutAt = (): number | null => last;

export function noteShout(now: number): void {
  last = now;
}

/** "Reset progress" (and tests). */
export function forgetShout(): void {
  last = null;
}

export function setRoofShout(
  fn: ((source: ShoutSource) => boolean) | null,
): void {
  roof = fn;
}

/**
 * Shouts on the Roof when it is in view and she is not resting; returns
 * whether she did.
 */
export function requestRoofShout(source: ShoutSource): boolean {
  return roof?.(source) ?? false;
}
