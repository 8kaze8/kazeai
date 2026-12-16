import { z } from "zod";
import { template, text } from "@/content/common";

const lane = z.strictObject({ name: text(40), cadence: text(40) });

/**
 * Demo copy for The Night Watch: a night from 00:00 to 07:00 with five of
 * the ninety jobs on lanes, the triage agent turning the night's errors
 * into fix PRs, and a morning card with the real totals.
 */
export const nightDemoSchema = z.strictObject({
  heading: text(80),
  text: text(300),
  lanes: z.strictObject({
    autotag: lane,
    ledger: lane,
    alarm: lane,
    alts: lane,
    verdict: lane,
    errors: lane,
  }),
  /** Counter beside a lane, e.g. "12 runs". */
  runs: template("n"),
  errorCount: template("n"),
  triage: z.strictObject({
    heading: text(60),
    waiting: text(120),
    /** Illustrative error signatures, one card each. */
    signatures: z.array(text(30)).min(2).max(4),
    errors: template("n"),
    reading: text(40),
    pr: template("time"),
  }),
  controls: z.strictObject({
    play: text(40),
    pause: text(40),
    resume: text(40),
    again: text(40),
    scrub: text(60),
  }),
  status: z.strictObject({
    dusk: text(),
    autotag: template("time"),
    alts: template("time"),
    verdict: template("time"),
    pr: template("time", "sig"),
    morning: template("prs"),
  }),
  morning: z.strictObject({
    heading: text(60),
    tonight: template("errors", "sigs", "prs"),
    recordHeading: text(60),
    /** The real totals, one line each. */
    record: z.array(text(160)).min(3).max(6),
  }),
  note: text(300),
});
