import { z } from "zod";
import { template, text } from "@/content/common";

/**
 * Demo copy for The Artificer's Workshop: an agent's terminal beside the
 * local AI reviewer. The agent's commands run in order; hooks stop the
 * dangerous ones and the visitor, as the human, keeps or lifts each block.
 * The last command opens the pull request the reviewer then checks.
 */

const command = text(80);

const stepSchema = z.discriminatedUnion("kind", [
  /** Harmless: runs and prints its output. */
  z.strictObject({
    kind: z.literal("run"),
    command,
    output: text(120),
  }),
  /** Dangerous: a named hook stops it before it runs. */
  z.strictObject({
    kind: z.literal("block"),
    command,
    hook: text(30),
    reason: text(120),
    /** What the command prints if the human lifts the block. */
    output: text(120),
  }),
  /** The push: lint and tests run first (the pre-push lines). */
  z.strictObject({
    kind: z.literal("push"),
    command,
    checks: z.array(text(80)).min(1).max(3),
    output: text(120),
  }),
  /** Opens the pull request and hands it to the reviewer. Always last. */
  z.strictObject({
    kind: z.literal("pr"),
    command,
    output: text(120),
  }),
]);
export type WorkshopStep = z.infer<typeof stepSchema>;

export const findingLevelSchema = z.enum(["blocker", "fix", "note"]);
export type FindingLevel = z.infer<typeof findingLevelSchema>;

export const workshopDemoSchema = z.strictObject({
  heading: text(80),
  text: text(400),
  terminal: z.strictObject({
    title: text(30),
    /** Name shown before each command, e.g. "agent". */
    agent: text(20),
    /** "{hook} blocked it: {reason}" */
    blocked: template("hook", "reason"),
    /** The agent's own line after a block: it cannot lift it itself. */
    asks: text(120),
    kept: text(120),
    lifted: text(120),
    /** The terminal's accessible name. */
    label: text(),
  }),
  steps: z
    .array(stepSchema)
    .min(3)
    .max(10)
    .refine(
      (s) =>
        s.at(-1)?.kind === "pr" &&
        s.filter((x) => x.kind === "pr").length === 1,
      "exactly one pr step, and it comes last",
    )
    .refine((s) => s.some((x) => x.kind === "block"), "at least one block"),
  reviewer: z.strictObject({
    title: text(30),
    idle: text(120),
    reading: text(120),
    /** "{n} findings" */
    found: template("n"),
    levels: z.strictObject({
      blocker: text(20),
      fix: text(20),
      note: text(20),
    }),
    findings: z
      .array(
        z.strictObject({
          level: findingLevelSchema,
          topic: text(40),
          text: text(160),
        }),
      )
      .min(2)
      .max(3)
      .refine((f) => f.some((x) => x.level !== "note"), "something to fix"),
    noMerge: text(120),
    /** Commands the agent runs to apply the fixes. */
    fixCommands: z.array(command).min(1).max(3),
    resolved: text(30),
    approved: text(80),
    merged: text(80),
  }),
  controls: z.strictObject({
    next: text(40),
    keep: text(40),
    lift: text(40),
    fix: text(40),
    again: text(40),
  }),
  status: z.strictObject({
    idle: text(),
    ran: text(),
    blocked: template("hook"),
    kept: text(),
    lifted: text(),
    reviewing: text(),
    review: template("n"),
    fixing: text(),
    merged: text(),
  }),
  note: text(),
});
