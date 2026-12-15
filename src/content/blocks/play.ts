import { z } from "zod";
import { LOOT_TIERS } from "@/content/loot";
import { rawText, template, text } from "@/content/common";

/** `alba.lines`: everything Alba says, and what the page says about her. */
export const albaLinesSchema = z.strictObject({
  /** Status line per cat event. */
  events: z.strictObject({
    wake: text(),
    pounce: text(),
    catch: text(),
    bonk: text(),
    topple: text(),
    pet: text(),
    angry: text(),
  }),
  /** Speech puffs above her head. */
  puffs: z.strictObject({
    sleep: text(10),
    purr: z.array(text(20)).min(1).max(4),
    hiss: text(20),
    nom: text(20),
    bonk: text(20),
    kibble: text(4),
  }),
  feeding: z.strictObject({
    bowlLabel: text(60),
    heard: text(),
    quote: template("line"),
    /** After each meal, in order, then again from the top. */
    lines: z.array(text()).min(1).max(12),
  }),
  /** The blog post's coat phrases. */
  coat: z.strictObject({
    black: text(40),
    no: text(20),
    correct: text(20),
  }),
  /** Reading a whole post. */
  scholar: text(40),
  /** The v1 interactions brought back by parity decision P-DEC-01. */
  classic: z.strictObject({
    doubleClick: text(40),
    angry: text(40),
  }),
});

/** `dice.notes`: what a D20 roll tells you. */
export const diceNotesSchema = z.strictObject({
  /** A roll shows the first note whose `upTo` is ≥ the roll. */
  notes: z
    .array(
      z.strictObject({ upTo: z.number().int().min(1).max(20), text: text() }),
    )
    .min(1)
    .max(20)
    .refine(
      (a) =>
        a.at(-1)?.upTo === 20 &&
        a.every((n, i) => i === 0 || n.upTo > (a[i - 1]?.upTo ?? 0)),
      "upTo rises and the last one is 20",
    ),
  ohNo: text(40),
  moonLabel: text(),
  popup: z.strictObject({ pending: text(10), inAir: text(60) }),
  /** The bonus die at the end of every quest window. */
  bonus: z.strictObject({
    roll: text(40),
    again: text(40),
    rolling: text(40),
    caption: text(),
    result: template("n", "note"),
  }),
});

/** `dice.crits`: natural 20 (eclipse) and natural 1 (kernel panic). */
export const diceCritsSchema = z.strictObject({
  eclipse: z.strictObject({ title: text(40), subtitle: text() }),
  panic: z.strictObject({
    label: text(),
    headlines: z.array(text()).min(1).max(12),
    /** Fake kernel output, one line each (spacing is part of the joke). */
    body: z.array(rawText(120)).min(1).max(8),
    collecting: template("n"),
    collected: text(),
    footer: text(),
    reboot: text(30),
  }),
  reboot: z.strictObject({
    lines: z.array(text(60)).length(2),
    barName: text(40),
  }),
});

/** `boot.lines`: the first-load overlay. */
export const bootLinesSchema = z.strictObject({
  barName: text(40),
  label: text(40),
});

/** `mordor.quips`: the Mordor progress bar and the progress.bar window. */
export const mordorQuipsSchema = z.strictObject({
  /** Shown from `at` (0…1) on, in text bars (`walk`, hackkaze). */
  quips: z
    .array(z.strictObject({ at: z.number().min(0).max(1), text: text() }))
    .min(1)
    .refine(
      (a) =>
        a[0]?.at === 0 &&
        a.every((q, i) => i === 0 || q.at > (a[i - 1]?.at ?? 0)),
      "quips start at 0 and rise",
    ),
  defaultName: text(40),
  road: z.strictObject({
    title: text(40),
    heading: text(60),
    barName: text(40),
    /** Caption while progress is below `below`; `arrived` at 100%. */
    captions: z
      .array(z.strictObject({ below: z.number().gt(0).max(1), text: text() }))
      .min(1),
    arrived: text(),
    start: text(40),
    keep: text(40),
    again: text(40),
    eagles: text(40),
    eaglesCaption: text(),
  }),
});

/** `loot.copy`: the Loot window, cards and toasts. */
export const lootCopySchema = z.strictObject({
  title: text(20),
  lead: template("found", "total"),
  results: text(30),
  curios: text(30),
  /** Card text: "<Tier>. <value>". */
  found: template("tier", "value"),
  unfoundResult: text(60),
  unfoundDoor: text(60),
  unfoundCurio: text(60),
  /** Toast line under the item name. */
  toast: template("tier", "value"),
  tiers: z.strictObject(
    Object.fromEntries(LOOT_TIERS.map((t) => [t, text(30)])) as Record<
      (typeof LOOT_TIERS)[number],
      ReturnType<typeof text>
    >,
  ),
});
