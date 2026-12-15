import { z } from "zod";
import { dateSchema, rawText, template, text } from "@/content/common";

const titleField = z.strictObject({ label: text(20), value: text(40) });

/** `love`: the unlisted command. Facts allowed: a name, a date, a profession. */
export const loveSchema = z.strictObject({
  /** The typed code, line by line, as syntax-coloured tokens. */
  code: z
    .array(
      z
        .array(
          z.strictObject({
            kind: z.enum([
              "plain",
              "keyword",
              "operator",
              "type",
              "string",
              "function",
              "comment",
            ]),
            text: rawText(120),
          }),
        )
        .min(1),
    )
    .min(1)
    .max(6),
  /** The wedding date; "uptime" counts days since it. */
  married: dateSchema,
  titleBlock: z.strictObject({
    project: titleField,
    scale: titleField,
    architect: titleField,
    engineer: titleField,
    date: titleField,
    rev: titleField,
  }),
  notes: z.strictObject({ material: text(60), scale: text(30) }),
  uptime: z.strictObject({ one: template("n"), other: template("n") }),
  /** Accessible description of the whole drawing. */
  label: template("uptime"),
  footer: z.strictObject({ desktop: text(60), mobile: text(60) }),
  saved: text(80),
});

/** `lab.copy`: the Research Lab floor and the reading window. */
export const labCopySchema = z.strictObject({
  heading: text(40),
  lead: text(300),
  everything: text(30),
  byCategory: text(40),
  byTag: text(40),
  found: z.strictObject({
    all: template("n"),
    some: template("n", "total"),
  }),
  empty: text(),
  reset: text(40),
  draftSample: text(40),
  draft: text(20),
  readTime: template("n"),
  readTimeShort: template("n"),
  contents: text(30),
  road: z.strictObject({
    name: text(40),
    left: template("n"),
    nearly: text(40),
    eagle: text(60),
    done: text(60),
  }),
  scholar: z.strictObject({
    title: text(30),
    done: text(),
    progress: template("n", "total"),
    skipped: text(),
    goBack: template("chapter"),
  }),
  share: z.strictObject({
    copy: text(40),
    copied: text(40),
    back: text(40),
  }),
  around: z.strictObject({
    label: text(40),
    previous: text(40),
    next: text(40),
    draftSuffix: rawText(20),
  }),
  sample: z.strictObject({
    lead: text(),
    body: text(400),
    readFinished: text(40),
    back: text(40),
  }),
  run: text(40),
  bars: z.strictObject({
    label: text(40),
    table: text(20),
    bars: text(20),
    caption: text(80),
  }),
  coat: text(30),
});
