import { z } from "zod";
import {
  dateSchema,
  keySchema,
  localeSchema,
  slugSchema,
  statusSchema,
  text,
  timestampSchema,
} from "./common";

/**
 * `article` = a real post. `sample` = one of the Research Lab's
 * "Draft, sample entry" placeholders: listed on the pile, no date, no body.
 * (Modelled as a kind, not as a status: samples are published on purpose.)
 */
export const postKindSchema = z.enum(["article", "sample"]);
export type PostKind = z.infer<typeof postKindSchema>;

/** Upper-case hashtag: `#AI`, `#DESIGN`. */
export const tagSchema = z
  .string()
  .max(30)
  .regex(/^#[\p{Lu}\p{N}]+$/u);

const coverPath = z
  .string()
  .max(200)
  .regex(/^[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)*$/);

export const postBaseSchema = z
  .strictObject({
    key: keySchema,
    kind: postKindSchema,
    status: statusSchema,
    sortOrder: z.number().int(),
    /** The date printed on the post, the same in every language. */
    dated: dateSchema.nullable(),
    /** Object path in the `media` bucket. */
    coverPath: coverPath.nullable(),
  })
  .refine((p) => p.kind === "sample" || p.dated !== null, {
    path: ["dated"],
    message: "articles are dated",
  });

export const postTranslationSchema = z.strictObject({
  slug: slugSchema,
  title: text(160),
  subtitle: text(300).nullable(),
  category: text(60),
  tags: z.array(tagSchema).max(12),
  bodyMd: text(200000).nullable(),
  readingMinutes: z.number().int().min(1).max(240).nullable(),
  seoTitle: text(70).nullable(),
  seoDescription: text(200).nullable(),
  publishedAt: timestampSchema.nullable(),
});

type KindFields = {
  kind: PostKind;
  subtitle: string | null;
  bodyMd: string | null;
  readingMinutes: number | null;
};

/**
 * Articles have a subtitle, a body and a reading time; samples have none.
 * Returns `[field, message]` pairs.
 */
export function postKindIssues(p: KindFields): [string, string][] {
  const issues: [string, string][] = [];
  for (const field of ["subtitle", "bodyMd", "readingMinutes"] as const) {
    if ((p.kind === "article") !== (p[field] !== null)) {
      issues.push([
        field,
        p.kind === "article"
          ? `articles need ${field}`
          : `samples have no ${field}`,
      ]);
    }
  }
  return issues;
}

export const postSchema = z
  .strictObject({
    locale: localeSchema,
    key: keySchema,
    kind: postKindSchema,
    sortOrder: z.number().int(),
    dated: dateSchema.nullable(),
    coverPath: coverPath.nullable(),
    ...postTranslationSchema.shape,
  })
  .superRefine((p, ctx) => {
    for (const [path, message] of postKindIssues(p)) {
      ctx.addIssue({ code: "custom", path: [path], message });
    }
  });

export type PostBase = z.infer<typeof postBaseSchema>;
export type PostTranslation = z.infer<typeof postTranslationSchema>;
export type Post = z.infer<typeof postSchema>;
