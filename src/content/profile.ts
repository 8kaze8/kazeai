import { z } from "zod";
import { localeSchema, text, timestampSchema } from "./common";

/** `site_profile` (singleton). */
export const profileBaseSchema = z.strictObject({
  /** Object path in the `documents` bucket, served at `/cv.pdf`. */
  cvPath: z
    .string()
    .max(200)
    .regex(/^[A-Za-z0-9][A-Za-z0-9._-]*(?:\/[A-Za-z0-9][A-Za-z0-9._-]*)*\.pdf$/, {
      message: "Letters, digits, . _ - only (no spaces), ending in .pdf.",
    }),
});

/** `site_profile_translations`: who Kaze is, in one language. */
export const profileTranslationSchema = z.strictObject({
  /** "Kadir Zeyrek (Kaze)" */
  name: text(80),
  /** "Kaze" */
  shortName: text(40),
  /** "Creative Technologist & MarTech AI Engineer" */
  role: text(120),
  /** "Product Brain, Developer Hands." */
  motto: text(120),
  /** The motto as it is set on the Desk, one entry per line. */
  mottoLines: z.array(text(60)).min(1).max(4),
  /** One line under the role (CV, meta). */
  tagline: text(200),
  /** The Desk's role paragraph. */
  intro: text(400),
  seoTitle: text(70).nullable(),
  seoDescription: text(200).nullable(),
  publishedAt: timestampSchema.nullable(),
});

export const profileSchema = z.strictObject({
  locale: localeSchema,
  ...profileBaseSchema.shape,
  ...profileTranslationSchema.shape,
});

export type ProfileBase = z.infer<typeof profileBaseSchema>;
export type ProfileTranslation = z.infer<typeof profileTranslationSchema>;
export type Profile = z.infer<typeof profileSchema>;
