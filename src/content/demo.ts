import { z } from "zod";
import { template, text, viewLinkSchema } from "./common";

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
          key: z.enum(["err", "dash", "tri"]),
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

export const watchDemoSchema = z.strictObject({
  triage: z.strictObject({
    heading: text(80),
    text: text(400),
    canvasLabel: text(),
    idle: text(),
    working: text(),
    done: text(),
    again: text(),
    send: text(40),
    another: text(40),
    note: text(),
    incidents: count.min(1),
    jobs: count.min(1),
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
  z.strictObject({ demoKey: z.literal("none"), content: noneDemoSchema }),
]);

export type QuestDemo = z.infer<typeof questDemoSchema>;
export type DemoContent<K extends DemoKey> = z.infer<
  (typeof demoContentSchemas)[K]
>;
