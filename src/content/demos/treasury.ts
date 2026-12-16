import { z } from "zod";
import { template, text } from "@/content/common";

const cents = z.number().int().nonnegative();

/** One toy cost record. A job number that repeats is a phantom record. */
const ledgerLine = z.strictObject({
  job: text(8),
  kind: text(20),
  model: text(20),
  cents: cents.positive(),
});

/**
 * Demo copy for The Treasury: reconcile a toy ledger against a vendor
 * invoice by striking out phantom lines, then run a spike into a spend cap.
 * Every amount here is a toy; the real numbers live in the quest's facts.
 */
export const treasuryDemoSchema = z.strictObject({
  /** "${n}" in toy dollars; `{n}` gets two decimals in the page language. */
  money: template("n"),
  ledger: z.strictObject({
    heading: text(80),
    intro: text(300),
    ledgerTitle: text(40),
    invoiceTitle: text(40),
    billed: text(30),
    ledgerTotal: text(30),
    unexplained: text(30),
    found: template("n", "total"),
    /** Screen-reader suffix on a struck line. */
    struck: text(60),
    stamp: text(20),
    reset: text(40),
    lines: z.array(ledgerLine).min(4).max(12),
    status: z.strictObject({
      idle: text(200),
      hit: template("job"),
      original: template("job"),
      real: template("job"),
      hint: text(200),
      done: text(200),
    }),
  }),
  cap: z.strictObject({
    heading: text(80),
    intro: text(300),
    keyName: text(40),
    capLabel: template("amount"),
    spent: template("amount"),
    blocked: template("n"),
    meterLabel: text(60),
    alarm: text(30),
    kill: text(30),
    on: text(12),
    off: text(12),
    spike: text(40),
    reset: text(40),
    /** Toy amounts, in cents. */
    baseCents: cents,
    capCents: cents.positive(),
    callCents: cents.positive(),
    alarmCents: cents.positive(),
    status: z.strictObject({
      idle: text(200),
      spiking: text(200),
      alarm: text(200),
      killed: text(200),
    }),
  }),
  note: text(300),
});
