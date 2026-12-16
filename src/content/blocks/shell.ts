import { z } from "zod";
import { factListSchema, template, text } from "@/content/common";

/** Two labels for one tool: full (desktop) and short (mobile strip). */
const toolLabel = z.strictObject({ full: text(30), short: text(20) });

/** `os.chrome`: the shell around every floor and window. */
export const osChromeSchema = z.strictObject({
  logo: text(20),
  navLabel: text(40),
  nav: z.strictObject({
    quests: text(20),
    about: text(20),
    cv: text(20),
    contact: text(20),
  }),
  floorsLabel: text(40),
  /** `lift` = the floor switcher label; `section` = the floor's a11y name. */
  floors: z.strictObject({
    roof: z.strictObject({ lift: text(20), section: text(40) }),
    desk: z.strictObject({ lift: text(20), section: text(40) }),
    dungeon: z.strictObject({ lift: text(20), section: text(40) }),
    lab: z.strictObject({ lift: text(20), section: text(40) }),
  }),
  clock: z
    .strictObject({
      label: text(80),
      /** Hobbit time: the first meal whose `before` hour is above now. */
      meals: z
        .array(
          z.strictObject({
            before: z.number().int().min(1).max(24),
            name: text(40),
          }),
        )
        .min(1)
        .max(12),
    })
    .refine(
      (c) =>
        c.meals.at(-1)?.before === 24 &&
        c.meals.every(
          (m, i, a) => i === 0 || m.before > (a[i - 1]?.before ?? 0),
        ),
      "meal hours rise and end at 24",
    ),
  /** document.title while the tab is hidden. */
  tabHidden: text(80),
  window: z.strictObject({
    tabsLabel: text(40),
    close: text(40),
    closeTab: template("title"),
  }),
  strip: z.strictObject({
    label: text(40),
    feed: toolLabel,
    roll: toolLabel,
    forge: toolLabel,
    terminal: toolLabel,
    loot: toolLabel,
  }),
  toys: z.strictObject({
    label: text(40),
    laser: text(20),
    yarn: text(20),
    nap: text(20),
  }),
});

/** `roof.sign`: the Roof floor. */
export const roofSignSchema = z.strictObject({
  heading: text(80),
  lead: text(300),
  throw: text(40),
  project: text(40),
});

/**
 * `roof.wall`: the Word Wall on the Roof (P-DEC-11). Three carved words
 * Alba learns one press at a time; the third makes her shout. The words
 * themselves stay as carved; only their meanings are translated.
 */
export const roofWallSchema = z.strictObject({
  /** The line beside the wall (also its accessible description). */
  hint: text(120),
  /** The wall button's name: before any word, while learning, afterwards. */
  read: text(40),
  next: text(40),
  again: text(40),
  words: z
    .array(z.strictObject({ word: text(12), meaning: text(30) }))
    .length(3),
  /** Announced when a word lights up. */
  learned: template("word", "meaning"),
  /** Alba's speech bubble. */
  shout: text(30),
  /** Pressed again too soon. */
  cooldown: text(120),
  /** The hidden terminal command `fusrodah`. */
  terminal: z.strictObject({ description: text(80), done: text(120) }),
});

/**
 * `roof.casper`: Casper's constellation on the Roof and the `casper`
 * terminal command (P-DEC-14). Kaze's cat, remembered quietly: a few
 * stars in the shape of a sitting cat, one line, and a short while in
 * which he listens.
 */
export const roofCasperSchema = z.strictObject({
  /** The constellation button's name. */
  label: text(60),
  /** The line shown under the stars (and printed by the terminal). */
  line: text(60),
  terminal: z.strictObject({
    /** Help and palette description. */
    description: text(80),
    /** Printed (dim) once the drawing is done. */
    listening: text(160),
    /** One reply per line the visitor types. */
    say: template("reply"),
    /** His soft, talkative answers (never the same twice in a row). */
    replies: z.array(text(60)).min(3).max(12),
    /** Listening is over. */
    rest: text(80),
    /** The drawing's accessible name. */
    drawing: text(80),
  }),
});

/** `status.lines`: the Desk's status line (other lines come from events). */
export const statusLinesSchema = z.strictObject({
  initial: text(),
  adOnMoon: text(),
});

/** `world.levels`: the "wake the world" meter. */
export const worldLevelsSchema = z.strictObject({
  /** Level 0…5. */
  names: z.array(text(60)).length(6),
  /** Status-line tip when rising to level 1…5. */
  tips: z.array(text()).length(5),
  openAll: text(40),
  calm: text(40),
  wake: text(40),
});

/** `quests.shell`: shared chrome of every quest window. */
export const questsShellSchema = z.strictObject({
  back: text(40),
});

/** `notFound`: the 404 window ("You shall not pass"). */
export const notFoundSchema = z.strictObject({
  title: text(20),
  heading: text(80),
  lead: text(300),
  back: text(60),
  turn: text(60),
});

/** `albaFile`: alba.personnel, behind the Sealed Door. */
export const albaFileSchema = z.strictObject({
  title: text(40),
  heading: text(40),
  meta: text(),
  review: factListSchema,
});
