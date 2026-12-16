import { z } from "zod";
import { keySchema, template, text, viewLinkSchema } from "./common";
import { catapultDemoSchema } from "./demos/catapult";
import { scryingDemoSchema } from "./demos/scrying";
import { babelDemoSchema } from "./demos/babel";
import { nightDemoSchema } from "./demos/night";
import { treasuryDemoSchema } from "./demos/treasury";
import { workshopDemoSchema } from "./demos/workshop";
import { guildDemoSchema } from "./demos/guild";

/**
 * Copy for each quest's interactive demo (`quest_translations.demo_content`).
 * Demo behaviour, timings and drawing live in code; every word and every
 * real number the demo shows lives here, per language.
 *
 * Placeholders are `{name}`; `template()` makes them mandatory.
 */

export const DEMO_KEYS = [
  "forge",
  "dna",
  "mcp",
  "watch",
  "leanbot",
  "mimario",
  "social",
  "medi",
  "catapult",
  "scrying",
  "babel",
  "night",
  "treasury",
  "workshop",
  "guild",
  "none",
] as const;
export const demoKeySchema = z.enum(DEMO_KEYS);
export type DemoKey = z.infer<typeof demoKeySchema>;

const count = z.number().int().nonnegative();
const seconds = z.number().positive();

/* ── The Creative Factory ─────────────────────────────────────────────── */

const beforeAfterSide = z.strictObject({ value: text(20), caption: text(80) });

export const forgeDemoSchema = z.strictObject({
  pipeline: z.strictObject({
    heading: text(80),
    /** The six stages: name on the button, description below, log result. */
    stages: z
      .array(
        z.strictObject({
          name: text(30),
          description: text(400),
          result: text(80),
        }),
      )
      .length(6),
    log: z.strictObject({
      ready: text(),
      running: template("n", "total", "stage"),
      done: template("result", "n"),
      killed: template("n"),
      resumed: template("n"),
      resumedFresh: text(),
      newBrief: text(),
    }),
    controls: z.strictObject({
      run: template("n"),
      runRest: text(40),
      pull: text(40),
      startOver: text(40),
    }),
    canvas: z.strictObject({
      label: text(),
      briefTitle: text(20),
      briefProduct: template("product"),
      briefHook: template("hook"),
      briefTalent: text(40),
      briefMood: text(40),
      /** Upload badges on the Launch step. */
      platforms: z.array(text(20)).length(3),
      noSignal: text(30),
    }),
    roadName: text(60),
  }),
  library: z.strictObject({
    heading: text(80),
    text: text(400),
    count: template("n", "total"),
    empty: template("total"),
    adLabel: template("n", "product", "hook"),
  }),
  beforeAfter: z.strictObject({
    heading: text(80),
    text: text(200),
    before: text(20),
    after: text(20),
    /** "{state}. {caption}." */
    captionFormat: template("state", "caption"),
    cards: z
      .array(
        z.strictObject({
          /** Stable id of the card (React key). */
          key: keySchema,
          label: text(60),
          before: beforeAfterSide,
          after: beforeAfterSide,
          scale: z.discriminatedUnion("kind", [
            z.strictObject({
              kind: z.literal("dots"),
              total: count,
              before: count,
              after: count,
            }),
            z.strictObject({
              kind: z.literal("bar"),
              beforeSeconds: seconds,
              afterSeconds: seconds,
            }),
          ]),
        }),
      )
      .length(3),
  }),
  fatigue: z.strictObject({
    heading: text(80),
    text: text(400),
    label: text(),
    day: template("n"),
    fresh: text(),
    past: text(),
    tired: text(),
    swap: text(60),
    note: text(),
  }),
  platforms: z.strictObject({
    heading: text(80),
    text: text(200),
    items: z
      .array(
        z.strictObject({
          name: text(30),
          format: z.enum(["4:5", "9:16", "16:9"]),
        }),
      )
      .length(3),
    label: template("format"),
  }),
  related: z.array(viewLinkSchema).min(1).max(6),
});

/* ── Creative DNA ─────────────────────────────────────────────────────── */

export const dnaDemoSchema = z.strictObject({
  scan: z.strictObject({
    heading: text(80),
    text: text(400),
    scan: text(40),
    another: text(40),
    empty: text(60),
    canvasLabel: text(),
  }),
  heatmap: z.strictObject({
    heading: text(80),
    caption: text(),
    label: text(),
    /** One square per tag in the taxonomy. */
    squares: count.min(1).max(5000),
  }),
  cost: z.strictObject({
    heading: text(120),
    label: template("n"),
    output: template("cost"),
    note: text(),
    perVideoUsd: z.number().positive(),
    min: count,
    max: count,
    step: count.min(1),
    initial: count,
  }),
});

/* ── The Summoning Circle (MCP) ───────────────────────────────────────── */

export const mcpDemoSchema = z
  .strictObject({
    heading: text(80),
    note: text(),
    center: text(20),
    servers: z
      .array(
        z.strictObject({
          name: text(30),
          role: text(60),
          spell: text(120),
        }),
      )
      .length(5),
    callLabel: template("name"),
    console: z.strictObject({
      idle: text(),
      ask: template("role"),
      line: template("name", "spell"),
      done: text(40),
      wholeAsk: text(),
      wholeDone: text(),
    }),
    whole: text(40),
    /** Server indexes in the order "Make a whole ad" calls them. */
    wholeOrder: z.array(z.number().int().min(0).max(4)).length(5),
    roadName: text(60),
  })
  .refine(
    (d) => new Set(d.wholeOrder).size === d.wholeOrder.length,
    "wholeOrder must call every server once",
  );

/* ── The Watchtower ───────────────────────────────────────────────────── */

const raceSide = z.strictObject({
  label: text(20),
  value: text(20),
  seconds,
});

/** A verdict: a short tag on the board, a longer line in the run log. */
const verdictCopy = z.strictObject({ tag: text(24), log: text(120) });

/** One toy ad set on the Sentinel's board. */
const toySet = z.strictObject({
  name: text(12),
  cpa: count.min(1),
  roas: z.number().nonnegative(),
  spend: count.min(1),
  winner: z.boolean(),
});

export const watchDemoSchema = z.strictObject({
  sentinel: z.strictObject({
    heading: text(80),
    text: text(400),
    /** Money and ROAS formats, and the decimal mark for ROAS. */
    money: template("n"),
    ratio: template("n"),
    decimal: z.enum([".", ","]),
    target: z.strictObject({
      cpa: count.min(1),
      roas: z.number().positive(),
      label: template("cpa", "roas"),
    }),
    rules: z.strictObject({
      heading: text(80),
      pause: template("cpa", "spend"),
      scale: template("roas"),
      notify: template("cpa", "roas"),
    }),
    /** Actions (pauses) allowed per run. */
    cap: count.min(1),
    sets: z.array(toySet).min(3).max(8),
    boardLabel: text(),
    columns: z.strictObject({
      set: text(12),
      cpa: text(12),
      roas: text(12),
      spend: text(12),
      verdict: text(12),
    }),
    winner: text(16),
    verdicts: z.strictObject({
      ok: verdictCopy,
      pause: verdictCopy,
      scale: verdictCopy,
      notify: verdictCopy,
      protected: verdictCopy,
      capped: verdictCopy,
      braked: verdictCopy,
      paused: verdictCopy,
      pending: verdictCopy,
      approved: verdictCopy,
    }),
    /** What shadow mode logs instead of acting. */
    shadow: z.strictObject({ pause: verdictCopy, scale: verdictCopy }),
    /** read, decide, log, act. */
    steps: z.array(text(16)).length(4),
    clock: z.strictObject({
      /** Minutes after midnight of the first run's clock. */
      start: count.max(1439),
      every: count.min(1),
      label: text(40),
      next: template("time"),
    }),
    controls: z.strictObject({
      run: text(40),
      auto: text(40),
      shadow: text(40),
      kill: text(40),
      reset: text(40),
      approve: template("set"),
    }),
    status: z.strictObject({
      idle: text(),
      reading: text(),
      deciding: text(),
      logging: text(),
      acting: text(),
      done: template("time", "n"),
      shadow: template("time", "n"),
      killed: template("time"),
      approved: template("set"),
      reset: text(),
    }),
    log: z.strictObject({
      heading: text(80),
      empty: text(),
      run: template("time", "n"),
      line: template("time", "set", "what"),
      killed: template("time"),
    }),
    note: text(),
  }),
  race: z.strictObject({
    heading: text(80),
    before: raceSide,
    after: raceSide,
    button: text(40),
  }),
});

/* ── LeanBot ──────────────────────────────────────────────────────────── */

export const leanbotDemoSchema = z.strictObject({
  heading: text(80),
  questions: z
    .array(z.strictObject({ question: text(80), answer: text(200) }))
    .length(3),
  before: text(30),
  after: text(30),
  idle: text(),
  answered: text(),
  timer: z.strictObject({
    left: template("time"),
    seconds: template("s"),
    done: text(30),
    beforeSeconds: count.min(1),
    afterSeconds: seconds,
  }),
});

/* ── Mimario ──────────────────────────────────────────────────────────── */

const page = z.number().int().min(1);

export const mimarioDemoSchema = z
  .strictObject({
    heading: text(80),
    questions: z
      .array(
        z.strictObject({
          question: text(80),
          /** 1-based pages that match; `answer` is the one that applies. */
          pages: z.array(page).length(3),
          answer: page,
        }),
      )
      .length(3),
    pageCount: count.min(1).max(80),
    canvasLabel: text(),
    console: z.strictObject({
      idle: text(),
      retrieve: text(),
      found: template("pages"),
      read: template("page"),
      answer: text(),
    }),
    note: text(),
  })
  .refine(
    (d) =>
      d.questions.every(
        (q) =>
          q.pages.includes(q.answer) && q.pages.every((p) => p <= d.pageCount),
      ),
    "answer must be one of the pages, and pages must exist",
  );

/* ── Social Media Agent ───────────────────────────────────────────────── */

export const socialDemoSchema = z.strictObject({
  heading: text(80),
  chatTitle: text(40),
  opener: text(),
  /** Chip labels, in order: idea, draft, image, schedule. */
  commands: z.strictObject({
    idea: text(20),
    draft: text(20),
    image: text(20),
    schedule: text(20),
  }),
  typing: text(20),
  /** `/idea` cycles through these; `/draft` answers the current one. */
  ideas: z
    .array(z.strictObject({ idea: text(), draft: text() }))
    .min(1)
    .max(6),
  ideaReply: template("text"),
  draftReply: template("text"),
  scheduleReply: text(),
  imageLabel: text(),
  caption: text(),
});

/* ── Medi AI ──────────────────────────────────────────────────────────── */

export const mediDemoSchema = z
  .strictObject({
    heading: text(80),
    canvasLabel: text(),
    hourLabel: template("h", "total"),
    play: text(40),
    note: text(),
    hours: count.min(1).max(240),
    captions: z
      .array(z.strictObject({ hour: count, text: text() }))
      .min(1)
      .max(24),
  })
  .refine(
    (d) =>
      d.captions[0]?.hour === 0 &&
      d.captions.every(
        (c, i, a) =>
          c.hour <= d.hours && (i === 0 || c.hour > (a[i - 1]?.hour ?? 0)),
      ),
    "captions start at hour 0 and rise",
  );

export const noneDemoSchema = z.strictObject({});

/** Translation-side demo copy, keyed by `quests.demo_key`. */
export const demoContentSchemas = {
  forge: forgeDemoSchema,
  dna: dnaDemoSchema,
  mcp: mcpDemoSchema,
  watch: watchDemoSchema,
  leanbot: leanbotDemoSchema,
  mimario: mimarioDemoSchema,
  social: socialDemoSchema,
  medi: mediDemoSchema,
  catapult: catapultDemoSchema,
  scrying: scryingDemoSchema,
  babel: babelDemoSchema,
  night: nightDemoSchema,
  treasury: treasuryDemoSchema,
  workshop: workshopDemoSchema,
  guild: guildDemoSchema,
  none: noneDemoSchema,
} as const satisfies Record<DemoKey, z.ZodType>;

/** Domain shape: the demo copy plus its key, as one discriminated union. */
export const questDemoSchema = z.discriminatedUnion("demoKey", [
  z.strictObject({
    demoKey: z.literal("forge"),
    content: forgeDemoSchema,
  }),
  z.strictObject({ demoKey: z.literal("dna"), content: dnaDemoSchema }),
  z.strictObject({ demoKey: z.literal("mcp"), content: mcpDemoSchema }),
  z.strictObject({ demoKey: z.literal("watch"), content: watchDemoSchema }),
  z.strictObject({
    demoKey: z.literal("leanbot"),
    content: leanbotDemoSchema,
  }),
  z.strictObject({
    demoKey: z.literal("mimario"),
    content: mimarioDemoSchema,
  }),
  z.strictObject({
    demoKey: z.literal("social"),
    content: socialDemoSchema,
  }),
  z.strictObject({ demoKey: z.literal("medi"), content: mediDemoSchema }),
  z.strictObject({
    demoKey: z.literal("catapult"),
    content: catapultDemoSchema,
  }),
  z.strictObject({ demoKey: z.literal("scrying"), content: scryingDemoSchema }),
  z.strictObject({ demoKey: z.literal("babel"), content: babelDemoSchema }),
  z.strictObject({ demoKey: z.literal("night"), content: nightDemoSchema }),
  z.strictObject({
    demoKey: z.literal("treasury"),
    content: treasuryDemoSchema,
  }),
  z.strictObject({
    demoKey: z.literal("workshop"),
    content: workshopDemoSchema,
  }),
  z.strictObject({ demoKey: z.literal("guild"), content: guildDemoSchema }),
  z.strictObject({ demoKey: z.literal("none"), content: noneDemoSchema }),
]);

export type QuestDemo = z.infer<typeof questDemoSchema>;
export type DemoContent<K extends DemoKey> = z.infer<
  (typeof demoContentSchemas)[K]
>;
