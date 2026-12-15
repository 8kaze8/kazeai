import { z } from "zod";
import {
  keySchema,
  localeSchema,
  statusSchema,
  text,
  timestampSchema,
} from "./common";

/** `work` = roles and companies; `stage` = talks and workshops. */
export const timelineKindSchema = z.enum(["work", "stage"]);
export type TimelineKind = z.infer<typeof timelineKindSchema>;

export const timelineEntryBaseSchema = z.strictObject({
  key: keySchema,
  kind: timelineKindSchema,
  status: statusSchema,
  sortOrder: z.number().int(),
});

export const timelineEntryTranslationSchema = z.strictObject({
  /** The amber "when" column: "Dec 2025 – now", "Earlier quests". */
  whenLabel: text(40),
  title: text(160),
  detail: text(400).nullable(),
  publishedAt: timestampSchema.nullable(),
});

export const timelineEntrySchema = z.strictObject({
  locale: localeSchema,
  key: keySchema,
  kind: timelineKindSchema,
  sortOrder: z.number().int(),
  ...timelineEntryTranslationSchema.shape,
});

export type TimelineEntryBase = z.infer<typeof timelineEntryBaseSchema>;
export type TimelineEntryTranslation = z.infer<
  typeof timelineEntryTranslationSchema
>;
export type TimelineEntry = z.infer<typeof timelineEntrySchema>;
