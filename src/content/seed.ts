import { z } from "zod";
import { BLOCK_KEYS, blockSchemas, isBlockKey } from "./blocks";
import { CONTENT_LOCALES, localeSchema } from "./common";
import { demoContentSchemas } from "./demo";
import { linkBaseSchema, linkTranslationSchema } from "./link";
import {
  lootBaseSchema,
  lootHowIssue,
  lootIssues,
  lootTranslationSchema,
} from "./loot";
import { postBaseSchema, postKindIssues, postTranslationSchema } from "./post";
import { profileBaseSchema, profileTranslationSchema } from "./profile";
import { questBaseSchema, questTranslationFieldsSchema } from "./quest";
import { skillBaseSchema, skillTranslationSchema } from "./skill";
import {
  timelineEntryBaseSchema,
  timelineEntryTranslationSchema,
} from "./timeline";

/**
 * The on-disk format of `supabase/seed/*.json`: each record is its base row
 * plus `translations: { <locale>: <translation row> }`. The default locale
 * (`en`) is required; other locales are optional (one-language-first).
 */
const translations = <T extends z.ZodType>(schema: T) =>
  z
    .partialRecord(localeSchema, schema)
    .refine((t) => t.en !== undefined, "an `en` translation is required");

export const profileSeedSchema = z.strictObject({
  ...profileBaseSchema.shape,
  translations: translations(profileTranslationSchema),
});

export const linkSeedSchema = z.strictObject({
  ...linkBaseSchema.shape,
  translations: translations(linkTranslationSchema),
});

export const questSeedSchema = z
  .strictObject({
    ...questBaseSchema.shape,
    translations: translations(
      z.strictObject({
        ...questTranslationFieldsSchema.shape,
        demoContent: z.unknown(),
      }),
    ),
  })
  .superRefine((q, ctx) => {
    for (const [locale, t] of Object.entries(q.translations)) {
      const r = demoContentSchemas[q.demoKey].safeParse(t?.demoContent);
      for (const issue of r.error?.issues ?? []) {
        ctx.addIssue({
          ...issue,
          code: "custom",
          path: ["translations", locale, "demoContent", ...issue.path],
        });
      }
    }
  });

export const lootSeedSchema = z
  .strictObject({
    ...lootBaseSchema.shape,
    translations: translations(lootTranslationSchema),
  })
  .superRefine((l, ctx) => {
    for (const [path, message] of lootIssues(l)) {
      ctx.addIssue({ code: "custom", path: [path], message });
    }
    for (const [locale, t] of Object.entries(l.translations)) {
      const message = t ? lootHowIssue(l.kind, t.how) : null;
      if (message) {
        ctx.addIssue({
          code: "custom",
          path: ["translations", locale, "how"],
          message,
        });
      }
    }
  });

export const timelineSeedSchema = z.strictObject({
  ...timelineEntryBaseSchema.shape,
  translations: translations(timelineEntryTranslationSchema),
});

export const skillSeedSchema = z.strictObject({
  ...skillBaseSchema.shape,
  translations: translations(skillTranslationSchema),
});

export const postSeedSchema = z
  .strictObject({
    ...postBaseSchema.shape,
    translations: translations(postTranslationSchema),
  })
  .superRefine((p, ctx) => {
    if (p.kind === "article" && p.dated === null) {
      ctx.addIssue({
        code: "custom",
        path: ["dated"],
        message: "articles are dated",
      });
    }
    for (const [locale, t] of Object.entries(p.translations)) {
      if (!t) continue;
      for (const [field, message] of postKindIssues({ ...t, kind: p.kind })) {
        ctx.addIssue({
          code: "custom",
          path: ["translations", locale, field],
          message,
        });
      }
    }
  });

/** `blocks.json`: `{ "<block key>": { "<locale>": data } }`. */
export const blocksSeedSchema = z
  .record(z.string(), z.partialRecord(localeSchema, z.unknown()))
  .superRefine((blocks, ctx) => {
    for (const key of BLOCK_KEYS) {
      if (!blocks[key]?.en) {
        ctx.addIssue({
          code: "custom",
          path: [key],
          message: "missing block (en is required)",
        });
      }
    }
    for (const [key, byLocale] of Object.entries(blocks)) {
      if (!isBlockKey(key)) {
        ctx.addIssue({
          code: "custom",
          path: [key],
          message: "unknown block key",
        });
        continue;
      }
      for (const [locale, data] of Object.entries(byLocale)) {
        const r = blockSchemas[key].safeParse(data);
        for (const issue of r.error?.issues ?? []) {
          ctx.addIssue({
            ...issue,
            code: "custom",
            path: [key, locale, ...issue.path],
          });
        }
      }
    }
  });

export const seedBundleSchema = z
  .strictObject({
    profile: profileSeedSchema,
    links: z.array(linkSeedSchema),
    quests: z.array(questSeedSchema),
    loot: z.array(lootSeedSchema),
    timeline: z.array(timelineSeedSchema),
    skills: z.array(skillSeedSchema),
    posts: z.array(postSeedSchema),
    blocks: blocksSeedSchema,
  })
  .superRefine((b, ctx) => {
    // Keys are unique per entity; slugs are unique per (entity, locale).
    const unique = (
      name: string,
      values: string[],
      path: (string | number)[],
    ) => {
      const seen = new Set<string>();
      for (const v of values) {
        if (seen.has(v)) {
          ctx.addIssue({
            code: "custom",
            path,
            message: `duplicate ${name} "${v}"`,
          });
        }
        seen.add(v);
      }
    };
    for (const entity of [
      "links",
      "quests",
      "loot",
      "timeline",
      "skills",
      "posts",
    ] as const) {
      unique(
        "key",
        b[entity].map((r) => r.key),
        [entity],
      );
    }
    for (const entity of ["quests", "posts"] as const) {
      for (const locale of CONTENT_LOCALES) {
        unique(
          `${locale} slug`,
          b[entity].flatMap((r) => {
            const t = r.translations[locale];
            return t ? [t.slug] : [];
          }),
          [entity],
        );
      }
    }
    // Loot points at quests that exist.
    const quests = new Set(b.quests.map((q) => q.key));
    b.loot.forEach((l, i) => {
      if (l.questKey !== null && !quests.has(l.questKey)) {
        ctx.addIssue({
          code: "custom",
          path: ["loot", i, "questKey"],
          message: `unknown quest "${l.questKey}"`,
        });
      }
    });
  });

export type SeedBundle = z.infer<typeof seedBundleSchema>;
export type QuestSeed = z.infer<typeof questSeedSchema>;
export type PostSeed = z.infer<typeof postSeedSchema>;

/** The seed files, in the order `scripts/seed.ts` writes them. */
export const SEED_FILES = [
  "profile",
  "links",
  "quests",
  "loot",
  "timeline",
  "skills",
  "posts",
  "blocks",
] as const satisfies readonly (keyof SeedBundle)[];
