import { z } from "zod";
import { BLOCK_KEYS } from "@/content/blocks";
import { localeSchema, type ContentLocale } from "@/content/common";
import { demoContentSchemas, type DemoKey } from "@/content/demo";
import { linkBaseSchema, linkTranslationSchema } from "@/content/link";
import {
  lootBaseSchema,
  lootHowIssue,
  lootIssues,
  lootTranslationSchema,
  type LootKind,
} from "@/content/loot";
import {
  postBaseSchema,
  postKindIssues,
  postTranslationSchema,
  type PostKind,
} from "@/content/post";
import { profileBaseSchema, profileTranslationSchema } from "@/content/profile";
import { questBaseSchema, questTranslationFieldsSchema } from "@/content/quest";
import { skillBaseSchema, skillTranslationSchema } from "@/content/skill";
import {
  timelineEntryBaseSchema,
  timelineEntryTranslationSchema,
} from "@/content/timeline";

/*
 * Admin form + server-action input schemas. They are built FROM the content
 * schemas (src/content), never beside them: the browser form, the server
 * action and the public read all validate with the same rules.
 *
 * Differences from the content schemas, all deliberate:
 *   - `sortOrder` is not part of a base form; it is set on create and
 *     changed only through reorder.
 *   - Rules that span a base row and its translations (loot `how`, post
 *     kind fields, quest demo copy) are applied with the base value known.
 */

export const idSchema = z.uuid();
export const idInput = z.strictObject({ id: idSchema });
export const reorderInput = z.strictObject({
  ids: z.array(idSchema).min(1).max(500),
});
export const translationRef = z.strictObject({
  id: idSchema,
  locale: localeSchema,
});

const issuesToCtx = (issues: [string, string][], ctx: z.RefinementCtx) => {
  for (const [path, message] of issues) {
    ctx.addIssue({ code: "custom", path: [path], message });
  }
};

/* ── profile ───────────────────────────────────────────────────────────── */

export const profileBaseInput = profileBaseSchema;
export const profileTranslationInput = z.strictObject({
  locale: localeSchema,
  translation: profileTranslationSchema,
});

/* ── links ─────────────────────────────────────────────────────────────── */

export const linkBaseForm = linkBaseSchema.omit({ sortOrder: true });
export const linkTranslationForm = linkTranslationSchema;

/* ── quests ────────────────────────────────────────────────────────────── */

export const questBaseForm = questBaseSchema.omit({ sortOrder: true });

/** The translation form of a quest whose demo is `demoKey`. */
export function questTranslationForm<K extends DemoKey>(demoKey: K) {
  return questTranslationFieldsSchema.extend({
    demoContent: demoContentSchemas[demoKey],
  });
}
/** Action input: demo copy is checked against the quest's stored demo key. */
export const questTranslationAny = questTranslationFieldsSchema.extend({
  demoContent: z.unknown(),
});

/* ── loot ──────────────────────────────────────────────────────────────── */

const { sortOrder: _lootSort, ...lootBaseShape } = lootBaseSchema.shape;
void _lootSort;
export const lootBaseForm = z
  .strictObject(lootBaseShape)
  .superRefine((v, ctx) => issuesToCtx(lootIssues(v), ctx));

/** A loot translation, given its item's kind (curios say how to find them). */
export function lootTranslationForm(kind: LootKind) {
  return lootTranslationSchema.superRefine((t, ctx) => {
    const message = lootHowIssue(kind, t.how);
    if (message) issuesToCtx([["how", message]], ctx);
  });
}

/* ── timeline + skills ─────────────────────────────────────────────────── */

export const timelineBaseForm = timelineEntryBaseSchema.omit({
  sortOrder: true,
});
export const timelineTranslationForm = timelineEntryTranslationSchema;

export const skillBaseForm = skillBaseSchema.omit({ sortOrder: true });
export const skillTranslationForm = skillTranslationSchema;

/* ── posts ─────────────────────────────────────────────────────────────── */

const { sortOrder: _postSort, ...postBaseShape } = postBaseSchema.shape;
void _postSort;
export const postBaseForm = z
  .strictObject(postBaseShape)
  .refine((p) => p.kind === "sample" || p.dated !== null, {
    path: ["dated"],
    message: "articles are dated",
  });

/** A post translation, given its post's kind. */
export function postTranslationForm(kind: PostKind) {
  return postTranslationSchema.superRefine((t, ctx) =>
    issuesToCtx(postKindIssues({ ...t, kind }), ctx),
  );
}

/* ── blocks ────────────────────────────────────────────────────────────── */

export const blockKeySchema = z.enum(
  BLOCK_KEYS as [(typeof BLOCK_KEYS)[number], ...(typeof BLOCK_KEYS)[number][]],
);
export const blockInput = z.strictObject({
  key: blockKeySchema,
  locale: localeSchema,
  data: z.unknown(),
});
export const blockRef = z.strictObject({
  key: blockKeySchema,
  locale: localeSchema,
});

/* ── media ─────────────────────────────────────────────────────────────── */

/** Mirrors the `media` bucket's settings (migration §10). */
export const MEDIA_TYPES = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
} as const;
export const MEDIA_MAX_BYTES = 5 * 1024 * 1024;
/** Mirrors the `documents` bucket's settings. */
export const CV_MAX_BYTES = 10 * 1024 * 1024;

export const mediaUploadInput = z.strictObject({
  fileName: z.string().min(1).max(200),
  contentType: z.enum(Object.keys(MEDIA_TYPES) as [keyof typeof MEDIA_TYPES]),
  size: z.number().int().positive().max(MEDIA_MAX_BYTES),
});
export const cvUploadInput = z.strictObject({
  contentType: z.literal("application/pdf"),
  size: z.number().int().positive().max(CV_MAX_BYTES),
});
/** A flat object name in the `media` bucket (as `mediaObjectName` makes). */
export const mediaPathSchema = z
  .string()
  .max(200)
  .regex(/^[a-z0-9][a-z0-9._-]*$/);
export const mediaPathInput = z.strictObject({ path: mediaPathSchema });

/**
 * A safe, unique object name for an upload: the file name slugified (ASCII,
 * lower-case, kebab), a random suffix, the extension of its MIME type.
 * Always matches `posts.cover_path`'s CHECK.
 */
export function mediaObjectName(
  fileName: string,
  contentType: keyof typeof MEDIA_TYPES,
  random: string,
): string {
  const stem = fileName
    .replace(/\.[^.]*$/, "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ı/g, "i")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const suffix = random
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 8);
  return `${stem || "image"}-${suffix || "0"}.${MEDIA_TYPES[contentType]}`;
}

/** Input of every per-locale save. */
export const withLocale = <T extends z.ZodType>(translation: T) =>
  z.strictObject({ id: idSchema, locale: localeSchema, translation });

export type Locale = ContentLocale;
