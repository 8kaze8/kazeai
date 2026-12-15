import { z } from "zod";
import {
  iconSchema,
  keySchema,
  localeSchema,
  safeUrlSchema,
  statusSchema,
  text,
  timestampSchema,
} from "./common";

export const linkKindSchema = z.enum(["email", "profile", "document"]);
export type LinkKind = z.infer<typeof linkKindSchema>;

/** `links`: the only contact details on the site. */
export const linkBaseSchema = z.strictObject({
  key: keySchema,
  kind: linkKindSchema,
  url: safeUrlSchema,
  icon: iconSchema,
  status: statusSchema,
  sortOrder: z.number().int(),
});

export const linkTranslationSchema = z.strictObject({
  /** "Email", "CV as PDF" */
  label: text(60),
  /** What is shown: "hey@kazeai.dev", "cv.pdf" */
  text: text(120),
  publishedAt: timestampSchema.nullable(),
});

export const linkSchema = z.strictObject({
  locale: localeSchema,
  key: keySchema,
  kind: linkKindSchema,
  url: safeUrlSchema,
  icon: iconSchema,
  sortOrder: z.number().int(),
  ...linkTranslationSchema.shape,
});

export type LinkBase = z.infer<typeof linkBaseSchema>;
export type LinkTranslation = z.infer<typeof linkTranslationSchema>;
export type Link = z.infer<typeof linkSchema>;

/** External links open in a new tab; site paths and mailto do not. */
export const isExternalUrl = (url: string) => url.startsWith("https://");
