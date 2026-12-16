/**
 * D20 outcomes. Port of `KOS.rollN` (play.js) and `KOS.noteFor` (content.js).
 */

/** Consecutive normal rolls (not 1/20) before the pity rule kicks in. */
export const PITY_AFTER = 4;

export interface PityResult {
  n: number;
  /** The counter after this roll (persisted as `rollsSinceCrit`). */
  dry: number;
}

/**
 * The pity rule (P-DICE-07/08): after 4 consecutive normal rolls the 5th
 * random roll is forced to a 1 or a 20 (50/50); any 1 or 20 resets the
 * counter. A forced (loaded) roll bypasses randomness AND the counter.
 */
export function pityRoll(
  dry: number,
  rnd: () => number = Math.random,
  forced?: number,
): PityResult {
  if (forced) return { n: forced, dry };
  let n = 1 + Math.floor(rnd() * 20);
  let d = dry;
  if (n !== 1 && n !== 20 && ++d >= PITY_AFTER + 1) n = rnd() < 0.5 ? 1 : 20;
  if (n === 1 || n === 20) d = 0;
  return { n, dry: d };
}

/** Clamp a user-supplied loaded value to a valid face, or undefined. */
export function loadedFace(v: unknown): number | undefined {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 20 ? n : undefined;
}

/** `[max, text]` pairs, ascending; the first with `n <= max` wins. */
export type DiceNotes = ReadonlyArray<readonly [number, string]>;

export function noteFor(n: number, notes: DiceNotes): string {
  return notes.find(([m]) => n <= m)?.[1] ?? "";
}

/** Prototype copy (content.js `KOS.notes`). Real copy comes from the data
 *  layer (`dice.notes` block); this is the fallback for dev/tests. */
export const PROTOTYPE_NOTES: DiceNotes = [
  [
    1,
    "Critical failure. Alba sat on the keyboard. The workflow resumed from its last checkpoint anyway.",
  ],
  [
    4,
    "218 overnight incidents walked into a triage agent. 16 jobs walked out.",
  ],
  [
    7,
    "More than 25 n8n workflows run in production. They add up to over 450 nodes.",
  ],
  [
    10,
    "“Storyboard to Video” was taught at İzmir’s first official n8n workshop, in May 2026.",
  ],
  [
    13,
    "Creative DNA reads a whole video, hook to end card, and tags it on 14 layers.",
  ],
  [
    16,
    "Designers and UA managers produce, upload, analyse and publish ads without leaving the chat.",
  ],
  [
    19,
    "134 people registered for the n8n × fal Meetup in İzmir. Kaze was on stage.",
  ],
  [20, "Natural 20. You may now pet the cat. (You always could.)"],
];
