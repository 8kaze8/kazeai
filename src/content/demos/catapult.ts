import { z } from "zod";
import { template, text } from "@/content/common";

const gate = z.strictObject({
  /** 1-based position in the row of gates (the order is illustrative). */
  at: z.number().int().min(1).max(12),
  name: text(30),
});

/**
 * Demo copy for The Catapult: a toy launch walks Plan → gates → Verify →
 * Open → Link, and three "break it" switches show where it stops.
 */
export const catapultDemoSchema = z
  .strictObject({
    heading: text(80),
    intro: text(300),
    plan: z.strictObject({
      heading: text(40),
      platformLabel: text(30),
      /** Meta, TikTok (one campaign lives on one platform). */
      platforms: z.tuple([text(20), text(20)]),
      campaign: text(60),
      adset: text(60),
      budget: text(60),
      /** Toy ads, no real brands. */
      ads: z.array(text(24)).min(2).max(5),
      square: text(8),
      tall: text(8),
    }),
    /** Plan, Gates, Verify, Open, Link. */
    stages: z
      .array(z.strictObject({ name: text(20), hint: text(60) }))
      .length(5),
    gates: z.strictObject({
      total: z.number().int().min(3).max(12),
      gate: template("n"),
      permission: gate,
      signature: gate,
      code: gate,
    }),
    breaks: z.strictObject({
      heading: text(40),
      expired: text(60),
      missing: text(60),
      unverified: text(60),
    }),
    buttons: z.strictObject({
      approve: text(30),
      launch: text(30),
      again: text(30),
    }),
    code: z.strictObject({ label: text(30), hint: text(80) }),
    say: z.strictObject({
      idle: text(160),
      approved: text(160),
      gate: template("n"),
      expired: template("n", "gate"),
      verified: text(160),
      made: template("ad", "size"),
      opened: text(160),
      unverified: template("ad"),
      launched: template("n", "platform"),
    }),
    canvasLabel: text(200),
    note: text(200),
  })
  .refine(({ gates: g }) => {
    const at = [g.permission.at, g.signature.at, g.code.at];
    return at.every((n) => n <= g.total) && new Set(at).size === 3;
  }, "named gates sit at distinct positions inside the row");
