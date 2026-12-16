/**
 * Reading time and the reading road (lab.js `tick` / `walk`), as pure
 * functions so the rules are testable without a page.
 */

/** Words per minute for the estimate shown in the admin. */
export const WORDS_PER_MINUTE = 200;

/** Words in a text: runs of characters that contain a letter or digit. */
export function countWords(text: string): number {
  let n = 0;
  for (const w of text.split(/\s+/)) if (/[\p{L}\p{N}]/u.test(w)) n++;
  return n;
}

/** Whole minutes to read `words`, at least 1. */
export function readingMinutes(words: number): number {
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

/**
 * How far through the text the reader is (lab.js `d`): the bottom of the
 * viewport measured against the prose, 0…1.
 */
export function readProgress(m: {
  /** Scroll offset of the reading pane. */
  scrollTop: number;
  /** Visible height of the pane. */
  height: number;
  /** Top of the prose inside the pane's scroll content. */
  proseTop: number;
  proseHeight: number;
}): number {
  if (m.proseHeight <= 0) return 1;
  return clamp01((m.scrollTop + m.height - m.proseTop) / m.proseHeight);
}

/** Minutes left (lab.js `Math.ceil(mins*(1-d))`), never below 0. */
export function minutesLeft(total: number, progress: number): number {
  return Math.max(0, Math.ceil(total * (1 - clamp01(progress))));
}

export type RoadLabel =
  { kind: "left"; minutes: number } | { kind: "nearly" } | { kind: "eagle" };

export type RoadStep =
  | { kind: "done" }
  | { kind: "walk"; x: number; label: RoadLabel; fly: boolean; far: number };

/**
 * One step of the reading road (lab.js `walk`).
 * - Every chapter seen and the end reached: done (the ring drops).
 * - Otherwise the walker follows the text, capped at 97 %; at the end it
 *   says "Nearly there", or "By eagle" when chapters were skipped.
 * - A jump of more than 16 % while chapters were skipped is made by eagle.
 */
export function roadStep(s: {
  progress: number;
  minutes: number;
  allSeen: boolean;
  /** Some chapter above the viewport was never seen. */
  missed: boolean;
  /** Where the walker was sent last time (0….97). */
  far: number;
}): RoadStep {
  const d = clamp01(s.progress);
  if (d >= 1 && s.allSeen) return { kind: "done" };
  const x = Math.min(0.97, d * 0.97);
  const label: RoadLabel =
    d >= 1
      ? s.missed
        ? { kind: "eagle" }
        : { kind: "nearly" }
      : { kind: "left", minutes: Math.max(1, minutesLeft(s.minutes, d)) };
  return { kind: "walk", x, label, fly: s.missed && x - s.far > 0.16, far: x };
}
