import { z } from "zod";
import { template, text } from "@/content/common";

/**
 * Demo copy for The Babel Gate: a toy ad goes through the gate and comes
 * out in the chosen languages; a human approves each version. The language
 * list (with its translations) is the same in every page language; only
 * `name` and the UI labels differ.
 */

const language = z.strictObject({
  /** BCP 47 tag, used as the version's `lang` attribute. */
  code: z.string().regex(/^[a-z]{2}(?:-[A-Z]{2})?$/),
  /** The language's name in the page language (chip label). */
  name: text(40),
  headline: text(60),
  cta: text(30),
  rtl: z.boolean(),
});

export const babelDemoSchema = z
  .strictObject({
    heading: text(80),
    intro: text(300),
    pickLabel: text(80),
    /** Tag on the source language's chip and card. */
    sourceTag: text(20),
    adLabel: text(80),
    gateLabel: text(80),
    send: template("n"),
    approve: text(20),
    approved: text(20),
    approveLabel: template("lang"),
    status: z.strictObject({
      idle: text(),
      running: template("n"),
      review: template("a", "n"),
      done: template("n"),
    }),
    /** The first language is the source ad's; it always goes through. */
    languages: z.array(language).min(2).max(12),
    timing: z.strictObject({
      heading: text(80),
      image: text(30),
      video: text(30),
      imageMinutes: z.number().positive(),
      videoMinutes: z.number().positive(),
      value: template("m"),
      /** Scaled timer: one median minute plays in this many seconds. */
      secondsPerMinute: z.number().positive().max(1),
      scale: template("s"),
      run: text(40),
    }),
    note: text(),
  })
  .refine(
    (d) => new Set(d.languages.map((l) => l.code)).size === d.languages.length,
    "language codes must be unique",
  )
  .refine(
    (d) => d.timing.imageMinutes < d.timing.videoMinutes,
    "the image median is the shorter one",
  );
