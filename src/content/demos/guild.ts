import { z } from "zod";
import { template, text } from "@/content/common";

/**
 * Demo copy for The Guild Hall: a leave request walking an n8n flow, and
 * job applications split by rule. The people, the rules and the filter
 * odds are illustrative; only the 91-node size of the flow is real.
 */

const count = z.number().int().nonnegative();
const pct = z.number().int().min(0).max(100);

const leaveSchema = z.strictObject({
  heading: text(80),
  text: text(400),
  /** The six nodes, in flow order. */
  nodes: z.strictObject({
    slack: text(14),
    manager: text(14),
    hr: text(14),
    airtable: text(14),
    calendar: text(14),
    report: text(14),
  }),
  graphLabel: text(),
  /** Under the graph: "a sketch of the real {n}-node flow". */
  graphCaption: template("n"),
  /** The toy request the visitor sends. */
  request: text(80),
  send: text(40),
  approve: text(20),
  decline: text(20),
  again: text(40),
  asManager: text(40),
  asHr: text(40),
  status: z.strictObject({
    idle: text(),
    toManager: text(),
    manager: text(),
    toHr: text(),
    hr: text(),
    toOut: text(),
    approved: template("time"),
    declinedManager: template("time"),
    declinedHr: template("time"),
  }),
  yourTime: template("time"),
  /** What the real flow does, in words (no HR numbers). */
  realFlow: text(),
  nodeCount: count.min(1),
  note: text(),
});

const ruleSchema = z.strictObject({
  /** The rule as shown in the rule node. */
  label: text(60),
  /** The field on the applicant's card. */
  field: text(30),
  pass: z.array(text(30)).min(1).max(6),
  fail: z.array(text(30)).min(1).max(6),
});

const appsSchema = z.strictObject({
  heading: text(80),
  text: text(400),
  card: template("n"),
  rulesHeading: text(60),
  rules: z.array(ruleSchema).length(3),
  ok: text(12),
  no: text(12),
  human: text(40),
  filtered: text(40),
  next: text(40),
  batch: template("n"),
  again: text(40),
  status: z.strictObject({
    idle: text(),
    passed: template("n"),
    filtered: template("n", "rule"),
    full: text(),
  }),
  /** "Filtered in this run: {pct} (toy odds: {odds})". */
  split: template("pct", "odds"),
  /** What the real screening does, in words (no HR numbers). */
  realRun: text(),
  /** Toy share of applications the rules filter out, in percent. */
  toyFilterPct: pct.min(1).max(99),
  note: text(),
});

export const guildDemoSchema = z.strictObject({
  tabs: z.strictObject({ leave: text(30), apps: text(30) }),
  leave: leaveSchema,
  apps: appsSchema,
});
