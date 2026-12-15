import { z } from "zod";
import {
  accentSchema,
  chipListSchema,
  factListSchema,
  iconSchema,
  keySchema,
  localeSchema,
  slugSchema,
  statusSchema,
  text,
  timestampSchema,
} from "./common";
import { demoKeySchema, questDemoSchema } from "./demo";

/** `quests`: language-neutral columns. */
export const questBaseSchema = z.strictObject({
  /** Stable id used by game state and the terminal (`open forge`). */
  key: keySchema,
  status: statusSchema,
  sortOrder: z.number().int(),
  icon: iconSchema,
  accent: accentSchema,
  /** Columns the room spans on the Dungeon's 12-column grid. */
  roomSpan: z.number().int().min(3).max(12),
  demoKey: demoKeySchema,
  isSecret: z.boolean(),
});

/** `quest_translations`, except `demo_content` (validated per demo key). */
export const questTranslationFieldsSchema = z.strictObject({
  slug: slugSchema,
  name: text(80),
  /** The "where" line under the title. */
  location: text(120),
  /** The short line on the Dungeon room. */
  summary: text(200),
  /** The amber number on the room ("13 pipelines"). */
  headlineMetric: text(40),
  /** The lead paragraph (markdown). */
  bodyMd: text(20000),
  facts: factListSchema.nullable(),
  builtWith: chipListSchema.nullable(),
  seoTitle: text(70).nullable(),
  seoDescription: text(200).nullable(),
  publishedAt: timestampSchema.nullable(),
});

/** A quest as pages see it: one language, published, demo copy attached. */
export const questSchema = z.strictObject({
  locale: localeSchema,
  key: keySchema,
  sortOrder: z.number().int(),
  icon: iconSchema,
  accent: accentSchema,
  roomSpan: z.number().int().min(3).max(12),
  ...questTranslationFieldsSchema.shape,
  demo: questDemoSchema,
});

export type QuestBase = z.infer<typeof questBaseSchema>;
export type QuestTranslationFields = z.infer<
  typeof questTranslationFieldsSchema
>;
export type Quest = z.infer<typeof questSchema>;
