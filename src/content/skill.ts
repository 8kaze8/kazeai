import { z } from "zod";
import {
  keySchema,
  localeSchema,
  statusSchema,
  text,
  timestampSchema,
} from "./common";

/** `skills`: the About window's "Inventory" chips. */
export const skillBaseSchema = z.strictObject({
  key: keySchema,
  status: statusSchema,
  sortOrder: z.number().int(),
});

export const skillTranslationSchema = z.strictObject({
  name: text(60),
  publishedAt: timestampSchema.nullable(),
});

export const skillSchema = z.strictObject({
  locale: localeSchema,
  key: keySchema,
  sortOrder: z.number().int(),
  ...skillTranslationSchema.shape,
});

export type SkillBase = z.infer<typeof skillBaseSchema>;
export type SkillTranslation = z.infer<typeof skillTranslationSchema>;
export type Skill = z.infer<typeof skillSchema>;
