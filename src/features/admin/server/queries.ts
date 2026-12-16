import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { BLOCK_KEYS, blockSchemas, type BlockKey } from "@/content/blocks";
import {
  CONTENT_LOCALES,
  localeSchema,
  statusSchema,
  type ContentLocale,
  type ContentStatus,
} from "@/content/common";
import { linkBaseSchema, linkTranslationSchema } from "@/content/link";
import { lootBaseSchema, lootTranslationSchema } from "@/content/loot";
import { postBaseSchema, postTranslationSchema } from "@/content/post";
import { profileBaseSchema, profileTranslationSchema } from "@/content/profile";
import { questBaseSchema } from "@/content/quest";
import { skillBaseSchema, skillTranslationSchema } from "@/content/skill";
import {
  timelineEntryBaseSchema,
  timelineEntryTranslationSchema,
} from "@/content/timeline";
import {
  ENTITIES,
  publishState,
  type PublishState,
  camelKeys,
  snake,
  type EntityName,
} from "../model/entities";
import { questTranslationAny } from "../model/schemas";

/*
 * Admin reads. Unlike src/server/data (public, cached, published only),
 * these go through the cookie-bound client of the signed-in admin, are
 * never cached, and see drafts (RLS lets admins read everything).
 * Every row is validated with the content schemas before it reaches a form.
 */

type Db = SupabaseClient;
type Row = Record<string, unknown>;

const rows = (
  what: string,
  res: { data: unknown; error: { message: string } | null },
) => {
  if (res.error) throw new Error(`admin: ${what}: ${res.error.message}`);
  return z.array(z.record(z.string(), z.unknown())).parse(res.data ?? []);
};

const columnsOf = (schema: z.ZodObject, except: string[] = []) =>
  Object.keys(schema.shape)
    .filter((k) => !except.includes(k))
    .map(snake)
    .join(", ");

/* ── lists ─────────────────────────────────────────────────────────────── */

export type TranslationSummary = {
  title: string;
  publishedAt: string | null;
  state: PublishState;
  slug?: string;
};

export type ListRow = {
  id: string;
  key: string;
  status: ContentStatus;
  sortOrder: number;
  /** Small per-entity extras for the list (kind, tier, demo…). */
  meta: string[];
  translations: Partial<Record<ContentLocale, TranslationSummary>>;
};

const EXTRA_COLUMNS: Record<EntityName, string[]> = {
  links: ["kind"],
  quests: ["demo_key", "is_secret"],
  loot: ["kind", "tier"],
  timeline: ["kind"],
  skills: [],
  posts: ["kind", "dated"],
};

const listTranslation = z.object({
  locale: localeSchema,
  published_at: z.string().nullable(),
  slug: z.string().optional(),
});

export async function listEntity(
  db: Db,
  entity: EntityName,
): Promise<ListRow[]> {
  const { table, translations, title, routed } = ENTITIES[entity];
  const now = Date.now();
  const extra = EXTRA_COLUMNS[entity];
  const trColumns = [
    "locale",
    title,
    "published_at",
    ...(routed ? ["slug"] : []),
  ];
  const list = rows(
    entity,
    await db
      .from(table)
      .select(
        [
          "id, key, status, sort_order",
          ...extra,
          `translations:${translations}(${trColumns.join(", ")})`,
        ].join(", "),
      )
      .order("sort_order"),
  );
  return list.map((raw) => {
    const base = z
      .object({
        id: z.string(),
        key: z.string(),
        status: statusSchema,
        sort_order: z.number(),
        translations: z.array(z.record(z.string(), z.unknown())),
      })
      .parse(raw);
    const byLocale: ListRow["translations"] = {};
    for (const t of base.translations) {
      const parsed = listTranslation.parse(t);
      byLocale[parsed.locale] = {
        title: z.string().parse(t[title]),
        publishedAt: parsed.published_at,
        state: publishState(parsed.published_at, now),
        ...(parsed.slug !== undefined ? { slug: parsed.slug } : {}),
      };
    }
    const meta = extra.flatMap((c) => {
      const v = raw[c];
      if (c === "is_secret") return v === true ? ["secret"] : [];
      return typeof v === "string" ? [v] : [];
    });
    return {
      id: base.id,
      key: base.key,
      status: base.status,
      sortOrder: base.sort_order,
      meta,
      translations: byLocale,
    };
  });
}

/* ── one entity with every translation ─────────────────────────────────── */

export type Loaded<B, T> = {
  id: string;
  base: B;
  translations: Partial<Record<ContentLocale, T>>;
};

async function loadOne<B extends z.ZodType, T extends z.ZodObject>(
  db: Db,
  entity: EntityName,
  id: string,
  base: { schema: B; columns: string; map?: (row: Row) => Row },
  translation: T,
): Promise<Loaded<z.infer<B>, z.infer<T>> | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const { table, translations } = ENTITIES[entity];
  const list = rows(
    entity,
    await db
      .from(table)
      .select(
        `id, ${base.columns}, translations:${translations}(locale, ${columnsOf(translation)})`,
      )
      .eq("id", id),
  );
  const raw = list[0];
  if (!raw) return null;
  const { id: rowId, translations: trs, ...rest } = raw;
  const mapped = camelKeys(base.map ? base.map(rest) : rest);
  const out: Partial<Record<ContentLocale, z.infer<T>>> = {};
  for (const t of z.array(z.record(z.string(), z.unknown())).parse(trs)) {
    const { locale, ...fields } = t;
    out[localeSchema.parse(locale)] = translation.parse(camelKeys(fields));
  }
  return {
    id: z.string().parse(rowId),
    base: base.schema.parse(mapped),
    translations: out,
  };
}

export const getLink = (db: Db, id: string) =>
  loadOne(
    db,
    "links",
    id,
    { schema: linkBaseSchema, columns: columnsOf(linkBaseSchema) },
    linkTranslationSchema,
  );

export const getQuest = (db: Db, id: string) =>
  loadOne(
    db,
    "quests",
    id,
    { schema: questBaseSchema, columns: columnsOf(questBaseSchema) },
    questTranslationAny,
  );

export const getLootItem = (db: Db, id: string) =>
  loadOne(
    db,
    "loot",
    id,
    {
      schema: lootBaseSchema,
      columns: `${columnsOf(lootBaseSchema, ["questKey"])}, quest:quests(key)`,
      map: ({ quest, ...row }) => ({
        ...row,
        quest_key:
          z
            .object({ key: z.string() })
            .nullable()
            .parse(quest ?? null)?.key ?? null,
      }),
    },
    lootTranslationSchema,
  );

export const getTimelineEntry = (db: Db, id: string) =>
  loadOne(
    db,
    "timeline",
    id,
    {
      schema: timelineEntryBaseSchema,
      columns: columnsOf(timelineEntryBaseSchema),
    },
    timelineEntryTranslationSchema,
  );

export const getSkill = (db: Db, id: string) =>
  loadOne(
    db,
    "skills",
    id,
    { schema: skillBaseSchema, columns: columnsOf(skillBaseSchema) },
    skillTranslationSchema,
  );

export const getPost = (db: Db, id: string) =>
  loadOne(
    db,
    "posts",
    id,
    { schema: postBaseSchema, columns: columnsOf(postBaseSchema) },
    postTranslationSchema,
  );

/* ── profile ───────────────────────────────────────────────────────────── */

export async function getProfile(db: Db) {
  const list = rows(
    "profile",
    await db
      .from("site_profile")
      .select(
        `cv_path, translations:site_profile_translations(locale, ${columnsOf(profileTranslationSchema)})`,
      )
      .eq("id", 1),
  );
  const raw = list[0];
  if (!raw) throw new Error("admin: the site_profile row is missing");
  const translations: Partial<
    Record<ContentLocale, z.infer<typeof profileTranslationSchema>>
  > = {};
  for (const t of z
    .array(z.record(z.string(), z.unknown()))
    .parse(raw.translations)) {
    const { locale, ...fields } = t;
    translations[localeSchema.parse(locale)] = profileTranslationSchema.parse(
      camelKeys(fields),
    );
  }
  return {
    base: profileBaseSchema.parse({ cvPath: raw.cv_path }),
    translations,
  };
}

/* ── blocks ────────────────────────────────────────────────────────────── */

export type BlockSummary = {
  key: BlockKey;
  locales: Partial<Record<ContentLocale, { updatedAt: string }>>;
};

export async function listBlocks(db: Db): Promise<BlockSummary[]> {
  const list = rows(
    "blocks",
    await db.from("content_blocks").select("key, locale, updated_at"),
  );
  const byKey = new Map<string, BlockSummary["locales"]>();
  for (const raw of list) {
    const r = z
      .object({ key: z.string(), locale: localeSchema, updated_at: z.string() })
      .parse(raw);
    const entry = byKey.get(r.key) ?? {};
    entry[r.locale] = { updatedAt: r.updated_at };
    byKey.set(r.key, entry);
  }
  return BLOCK_KEYS.map((key) => ({ key, locales: byKey.get(key) ?? {} }));
}

/** Every locale's data of one block (validated), null where missing. */
export async function getBlock<K extends BlockKey>(db: Db, key: K) {
  const list = rows(
    `block ${key}`,
    await db.from("content_blocks").select("locale, data").eq("key", key),
  );
  const out: Partial<Record<ContentLocale, z.infer<(typeof blockSchemas)[K]>>> =
    {};
  for (const raw of list) {
    const r = z.object({ locale: localeSchema, data: z.unknown() }).parse(raw);
    out[r.locale] = blockSchemas[key].parse(r.data) as z.infer<
      (typeof blockSchemas)[K]
    >;
  }
  return out;
}

/* ── options for selects ───────────────────────────────────────────────── */

export async function questKeys(db: Db): Promise<string[]> {
  const list = rows(
    "quest keys",
    await db.from("quests").select("key").order("sort_order"),
  );
  return list.map((r) => z.string().parse(r.key));
}

/* ── dashboard ─────────────────────────────────────────────────────────── */

export type EntityStats = {
  entity: EntityName;
  total: number;
  /** Rows whose base status is draft (hidden in every language). */
  drafts: ListRow[];
  /** Rows with no translation at all in a locale. */
  missing: Record<ContentLocale, ListRow[]>;
  /** Rows whose translation in a locale exists but is not published. */
  unpublished: Record<ContentLocale, ListRow[]>;
};

const perLocale = <T>(make: () => T) =>
  Object.fromEntries(CONTENT_LOCALES.map((l) => [l, make()])) as Record<
    ContentLocale,
    T
  >;

export function statsOf(entity: EntityName, list: ListRow[]): EntityStats {
  const missing = perLocale<ListRow[]>(() => []);
  const unpublished = perLocale<ListRow[]>(() => []);
  for (const row of list) {
    for (const locale of CONTENT_LOCALES) {
      const t = row.translations[locale];
      if (!t) missing[locale].push(row);
      else if (t.publishedAt === null) unpublished[locale].push(row);
    }
  }
  return {
    entity,
    total: list.length,
    drafts: list.filter((r) => r.status === "draft"),
    missing,
    unpublished,
  };
}

/* ── storage ───────────────────────────────────────────────────────────── */

export type StoredFile = {
  path: string;
  url: string;
  size: number | null;
  type: string | null;
  updatedAt: string | null;
};

const storageObject = z.object({
  name: z.string(),
  id: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
  metadata: z
    .object({
      size: z.number().optional(),
      mimetype: z.string().optional(),
    })
    .loose()
    .nullable()
    .optional(),
});

/** Files at the root of a bucket, newest first (folders are skipped). */
export async function listBucket(
  db: Db,
  bucket: "media" | "documents",
): Promise<StoredFile[]> {
  const { data, error } = await db.storage.from(bucket).list("", {
    limit: 1000,
    sortBy: { column: "updated_at", order: "desc" },
  });
  if (error) throw new Error(`admin: storage ${bucket}: ${error.message}`);
  return z
    .array(storageObject)
    .parse(data ?? [])
    .filter((o) => o.id !== null && o.id !== undefined)
    .map((o) => ({
      path: o.name,
      url: db.storage.from(bucket).getPublicUrl(o.name).data.publicUrl,
      size: o.metadata?.size ?? null,
      type: o.metadata?.mimetype ?? null,
      updatedAt: o.updated_at ?? null,
    }));
}
