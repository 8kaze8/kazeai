import { z } from "zod";
import {
  iconSchema,
  keySchema,
  localeSchema,
  statusSchema,
  text,
  timestampSchema,
} from "./common";

/** The prototype's tiers, exactly (display names live in `loot.copy`). */
export const LOOT_TIERS = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "mythic",
  "crafted",
  "cursed",
  "forbidden",
  "priceless",
  "learned",
] as const;
export const lootTierSchema = z.enum(LOOT_TIERS);
export type LootTier = z.infer<typeof lootTierSchema>;

export const lootKindSchema = z.enum(["result", "curio"]);
export type LootKind = z.infer<typeof lootKindSchema>;

/**
 * What grants an item: `quest` = opening `questKey`; `friend` = opening the
 * Sealed Door; the rest are game events (feeding, Ad Forge, nat 20, nat 1,
 * rude terminal, hackkaze, love, reading a whole post, Alba's first shout, finding Casper's stars or
 * running `casper`).
 */
export const LOOT_TRIGGERS = [
  "quest",
  "friend",
  "fed",
  "made",
  "nat20",
  "nat1",
  "hacker",
  "rootbadge",
  "love",
  "scholar",
  "shout",
  "casper",
] as const;
export const lootTriggerSchema = z.enum(LOOT_TRIGGERS);
export type LootTrigger = z.infer<typeof lootTriggerSchema>;

const lootBaseFields = z.strictObject({
  /** Persisted game state points at this key: never rename. */
  key: keySchema,
  status: statusSchema,
  sortOrder: z.number().int(),
  kind: lootKindSchema,
  tier: lootTierSchema,
  trigger: lootTriggerSchema,
  /** The quest's `key` when `trigger` is `quest`, else null. */
  questKey: keySchema.nullable(),
  icon: iconSchema,
});

type LootRuleFields = Pick<
  z.infer<typeof lootBaseFields>,
  "kind" | "trigger" | "questKey"
>;

/** The DB CHECKs, mirrored. Returns `[path, message]` pairs. */
export function lootIssues(v: LootRuleFields): [string, string][] {
  const issues: [string, string][] = [];
  if ((v.trigger === "quest") !== (v.questKey !== null)) {
    issues.push([
      "questKey",
      "questKey is set exactly when trigger is 'quest'",
    ]);
  }
  const resultTrigger = v.trigger === "quest" || v.trigger === "friend";
  if ((v.kind === "result") !== resultTrigger) {
    issues.push([
      "trigger",
      "results come from quests or the door; curios from events",
    ]);
  }
  return issues;
}

/** Curios say how to find them; results do not. */
export function lootHowIssue(kind: LootKind, how: string | null) {
  return (kind === "curio") !== (how !== null)
    ? "curios say how to find them; results do not"
    : null;
}

const addIssues = (issues: [string, string][], ctx: z.RefinementCtx) => {
  for (const [path, message] of issues) {
    ctx.addIssue({ code: "custom", path: [path], message });
  }
};

export const lootBaseSchema = lootBaseFields.superRefine((v, ctx) =>
  addIssues(lootIssues(v), ctx),
);

export const lootTranslationSchema = z.strictObject({
  name: text(80),
  value: text(160),
  /** How to find a curio. Null for results. */
  how: text(160).nullable(),
  publishedAt: timestampSchema.nullable(),
});

const lootItemFields = z.strictObject({
  locale: localeSchema,
  key: keySchema,
  sortOrder: z.number().int(),
  kind: lootKindSchema,
  tier: lootTierSchema,
  trigger: lootTriggerSchema,
  questKey: keySchema.nullable(),
  icon: iconSchema,
  ...lootTranslationSchema.shape,
});

export const lootItemSchema = lootItemFields.superRefine((v, ctx) => {
  addIssues(lootIssues(v), ctx);
  const how = lootHowIssue(v.kind, v.how);
  if (how) addIssues([["how", how]], ctx);
});

export type LootBase = z.infer<typeof lootBaseSchema>;
export type LootTranslation = z.infer<typeof lootTranslationSchema>;
export type LootItem = z.infer<typeof lootItemSchema>;
