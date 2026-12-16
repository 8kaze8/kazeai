/**
 * The Word Wall's rules (P-DEC-11), pure: what a press does, the wall's
 * name, how riled up Alba looks. Three words: the first two light up, the
 * third makes her shout. After that every press shouts again, but not more
 * often than once per `SHOUT_COOLDOWN_MS` (Skyrim's shout cooldown).
 */
import type { Block } from "@/content/blocks";
import { WORD_COUNT } from "@/features/loot/model/game";

export { WORD_COUNT };

/** The time between two shouts. */
export const SHOUT_COOLDOWN_MS = 20_000;

export type WallPress =
  /** A word lights up (`index` 0…1): not the last one. */
  | { kind: "learn"; index: number }
  /** Alba shouts. `first`: the third word was just learned. */
  | { kind: "shout"; first: boolean }
  /** Too soon after the last shout. */
  | { kind: "cooldown"; leftMs: number };

/** What pressing the wall does, given how many words she knows. */
export function pressWall(
  words: number,
  lastShoutAt: number | null,
  now: number,
): WallPress {
  if (words < WORD_COUNT - 1) return { kind: "learn", index: words };
  if (words === WORD_COUNT - 1) return { kind: "shout", first: true };
  const left = cooldownLeft(lastShoutAt, now);
  return left > 0 ? { kind: "cooldown", leftMs: left } : shoutAgain;
}

const shoutAgain: WallPress = { kind: "shout", first: false };

/** Milliseconds until she can shout again (0 = now). */
export function cooldownLeft(lastShoutAt: number | null, now: number): number {
  if (lastShoutAt === null) return 0;
  return Math.max(0, lastShoutAt + SHOUT_COOLDOWN_MS - now);
}

/** The wall button's name for the words known. */
export function wallName(
  words: number,
  copy: Pick<Block<"roof.wall">, "read" | "next" | "again">,
): string {
  if (words >= WORD_COUNT) return copy.again;
  return words > 0 ? copy.next : copy.read;
}

/** Ears back and tail puffed, a little more per word (0…1). */
export function chargeFor(words: number): number {
  return Math.max(0, Math.min(1, words / WORD_COUNT));
}
