import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { blockSchemas, type Block, type BlockKey } from "@/content/blocks";
import {
  CONTENT_LOCALES,
  localeSchema,
  type ContentLocale,
} from "@/content/common";
import { linkSchema, type Link } from "@/content/link";
import { lootItemSchema, type LootItem } from "@/content/loot";
import { postSchema, type Post } from "@/content/post";
import { profileSchema, type Profile } from "@/content/profile";
import { questSchema, type Quest } from "@/content/quest";
import { skillSchema, type Skill } from "@/content/skill";
import { timelineEntrySchema, type TimelineEntry } from "@/content/timeline";
import { dbNextPublishAt } from "./schedule";
import {
  comparePosts,
  isLive,
  type Alternate,
  type ContentSource,
  type RoutedKind,
  type UntranslatedPost,
  utc,
} from "./source";

/*
 * Rows as PostgREST returns them (snake_case, translations embedded as a
 * one-element array by `!inner` + a locale filter). Only the envelope is
 * typed here; every value is validated by the domain schema afterwards.
 */
const published = z.object({ published_at: z.string().nullable() });
const one = <T extends z.ZodType>(t: T) => z.array(t).min(1).max(1);

const profileRow = z.object({
  cv_path: z.string(),
  site_profile_translations: one(z.looseObject(published.shape)),
});
const linkRow = z.object({
  key: z.string(),
  kind: z.string(),
  url: z.string(),
  icon: z.string(),
  sort_order: z.number(),
  link_translations: one(z.looseObject(published.shape)),
});
const questRow = z.object({
  key: z.string(),
  sort_order: z.number(),
  icon: z.string(),
  accent: z.string(),
  room_span: z.number(),
  demo_key: z.string(),
  quest_translations: one(z.looseObject(published.shape)),
});
const lootRow = z.object({
  key: z.string(),
  sort_order: z.number(),
  kind: z.string(),
  tier: z.string(),
  trigger: z.string(),
  icon: z.string(),
  quest: z.object({ key: z.string() }).nullable(),
  loot_item_translations: one(z.looseObject(published.shape)),
});
const timelineRow = z.object({
  key: z.string(),
  kind: z.string(),
  sort_order: z.number(),
  timeline_entry_translations: one(z.looseObject(published.shape)),
});
const skillRow = z.object({
  key: z.string(),
  sort_order: z.number(),
  skill_translations: one(z.looseObject(published.shape)),
});
const postRow = z.object({
  key: z.string(),
  kind: z.string(),
  sort_order: z.number(),
  dated: z.string().nullable(),
  cover_path: z.string().nullable(),
  post_translations: one(z.looseObject(published.shape)),
});
const alternatesRow = z.object({
  key: z.string(),
  translations: z.array(
    z.object({
      locale: localeSchema,
      slug: z.string(),
      published_at: z.string().nullable(),
    }),
  ),
});

/** snake_case keys → camelCase (one level; nested jsonb is already camel). */
export function camel(row: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(row).map(([k, v]) => [
      k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase()),
      v,
    ]),
  );
}

const translationOf = (
  row: Record<string, unknown>,
  now: number,
): Record<string, unknown> | null => {
  const t = camel(row);
  delete t.locale;
  const publishedAt = z
    .string()
    .nullable()
    .parse(t.publishedAt ?? null);
  return isLive(publishedAt, now) ? { ...t, ...utc({ publishedAt }) } : null;
};

/* ── row → domain mappers (pure; unit-tested with fixtures) ──────────────── */

export function mapProfile(
  raw: unknown,
  locale: ContentLocale,
  now: number,
): Profile | null {
  const row = profileRow.parse(raw);
  const t = translationOf(row.site_profile_translations[0] ?? {}, now);
  return t && profileSchema.parse({ locale, cvPath: row.cv_path, ...t });
}

export function mapLink(
  raw: unknown,
  locale: ContentLocale,
  now: number,
): Link | null {
  const row = linkRow.parse(raw);
  const t = translationOf(row.link_translations[0] ?? {}, now);
  return (
    t &&
    linkSchema.parse({
      locale,
      key: row.key,
      kind: row.kind,
      url: row.url,
      icon: row.icon,
      sortOrder: row.sort_order,
      ...t,
    })
  );
}

export function mapQuest(
  raw: unknown,
  locale: ContentLocale,
  now: number,
): Quest | null {
  const row = questRow.parse(raw);
  const t = translationOf(row.quest_translations[0] ?? {}, now);
  if (!t) return null;
  const { demoContent, ...fields } = t;
  return questSchema.parse({
    locale,
    key: row.key,
    sortOrder: row.sort_order,
    icon: row.icon,
    accent: row.accent,
    roomSpan: row.room_span,
    ...fields,
    demo: { demoKey: row.demo_key, content: demoContent },
  });
}

export function mapLoot(
  raw: unknown,
  locale: ContentLocale,
  now: number,
): LootItem | null {
  const row = lootRow.parse(raw);
  const t = translationOf(row.loot_item_translations[0] ?? {}, now);
  return (
    t &&
    lootItemSchema.parse({
      locale,
      key: row.key,
      sortOrder: row.sort_order,
      kind: row.kind,
      tier: row.tier,
      trigger: row.trigger,
      questKey: row.quest?.key ?? null,
      icon: row.icon,
      ...t,
    })
  );
}

export function mapTimelineEntry(
  raw: unknown,
  locale: ContentLocale,
  now: number,
): TimelineEntry | null {
  const row = timelineRow.parse(raw);
  const t = translationOf(row.timeline_entry_translations[0] ?? {}, now);
  return (
    t &&
    timelineEntrySchema.parse({
      locale,
      key: row.key,
      kind: row.kind,
      sortOrder: row.sort_order,
      ...t,
    })
  );
}

export function mapSkill(
  raw: unknown,
  locale: ContentLocale,
  now: number,
): Skill | null {
  const row = skillRow.parse(raw);
  const t = translationOf(row.skill_translations[0] ?? {}, now);
  return (
    t &&
    skillSchema.parse({ locale, key: row.key, sortOrder: row.sort_order, ...t })
  );
}

export function mapPost(
  raw: unknown,
  locale: ContentLocale,
  now: number,
): Post | null {
  const row = postRow.parse(raw);
  const t = translationOf(row.post_translations[0] ?? {}, now);
  return (
    t &&
    postSchema.parse({
      locale,
      key: row.key,
      kind: row.kind,
      sortOrder: row.sort_order,
      dated: row.dated,
      coverPath: row.cover_path,
      ...t,
    })
  );
}

/** Live translations of one routed entity, in locale order. */
export function mapAlternates(raw: unknown, now: number): Alternate[] {
  const row = alternatesRow.parse(raw);
  return CONTENT_LOCALES.flatMap((locale) => {
    const t = row.translations.find((x) => x.locale === locale);
    return t && isLive(t.published_at, now) ? [{ locale, slug: t.slug }] : [];
  });
}

/* ── queries ────────────────────────────────────────────────────────────── */

const TRANSLATION = {
  profile:
    "locale, name, short_name, role, motto, motto_lines, tagline, intro, seo_title, seo_description, published_at",
  link: "locale, label, text, published_at",
  quest:
    "locale, slug, name, location, summary, headline_metric, body_md, facts, built_with, demo_content, seo_title, seo_description, published_at",
  loot: "locale, name, value, how, published_at",
  timeline: "locale, when_label, title, detail, published_at",
  skill: "locale, name, published_at",
  post: "locale, slug, title, subtitle, category, tags, body_md, reading_minutes, seo_title, seo_description, published_at",
} as const;

type Options = { now?: () => number };

/**
 * Content from Supabase through the cookie-less public client. RLS decides
 * what is public; the queries repeat the published filters so the result is
 * the same under any role, and the mappers drop future-dated translations.
 */
export function createSupabaseSource(
  db: SupabaseClient,
  { now = Date.now }: Options = {},
): ContentSource {
  const rows = (
    what: string,
    res: { data: unknown; error: { message: string } | null },
  ) => {
    if (res.error) throw new Error(`content: ${what}: ${res.error.message}`);
    return z.array(z.unknown()).parse(res.data ?? []);
  };
  const some = <T>(list: unknown[], map: (raw: unknown) => T | null): T[] =>
    list.flatMap((raw) => {
      const v = map(raw);
      return v === null ? [] : [v];
    });

  const quests = async (locale: ContentLocale, slug?: string) => {
    let q = db
      .from("quests")
      .select(
        `key, sort_order, icon, accent, room_span, demo_key, quest_translations!inner(${TRANSLATION.quest})`,
      )
      .eq("status", "published")
      .eq("is_secret", false)
      .eq("quest_translations.locale", locale)
      .not("quest_translations.published_at", "is", null);
    if (slug !== undefined) q = q.eq("quest_translations.slug", slug);
    const list = rows("quests", await q.order("sort_order"));
    return some(list, (r) => mapQuest(r, locale, now()));
  };

  const posts = async (locale: ContentLocale, slug?: string) => {
    let q = db
      .from("posts")
      .select(
        `key, kind, sort_order, dated, cover_path, post_translations!inner(${TRANSLATION.post})`,
      )
      .eq("status", "published")
      .eq("post_translations.locale", locale)
      .not("post_translations.published_at", "is", null);
    if (slug !== undefined) q = q.eq("post_translations.slug", slug);
    const list = rows("posts", await q);
    return some(list, (r) => mapPost(r, locale, now())).sort(comparePosts);
  };

  return {
    async profile(locale) {
      const list = rows(
        "profile",
        await db
          .from("site_profile")
          .select(
            `cv_path, site_profile_translations!inner(${TRANSLATION.profile})`,
          )
          .eq("site_profile_translations.locale", locale)
          .not("site_profile_translations.published_at", "is", null),
      );
      return some(list, (r) => mapProfile(r, locale, now()))[0] ?? null;
    },

    async links(locale) {
      const list = rows(
        "links",
        await db
          .from("links")
          .select(
            `key, kind, url, icon, sort_order, link_translations!inner(${TRANSLATION.link})`,
          )
          .eq("status", "published")
          .eq("link_translations.locale", locale)
          .not("link_translations.published_at", "is", null)
          .order("sort_order"),
      );
      return some(list, (r) => mapLink(r, locale, now()));
    },

    quests: (locale) => quests(locale),

    async quest(locale, slug) {
      return (await quests(locale, slug))[0] ?? null;
    },

    async loot(locale) {
      const list = rows(
        "loot",
        await db
          .from("loot_items")
          .select(
            `key, sort_order, kind, tier, trigger, icon, quest:quests(key), loot_item_translations!inner(${TRANSLATION.loot})`,
          )
          .eq("status", "published")
          .eq("loot_item_translations.locale", locale)
          .not("loot_item_translations.published_at", "is", null)
          .order("sort_order"),
      );
      return some(list, (r) => mapLoot(r, locale, now()));
    },

    async timeline(locale) {
      const list = rows(
        "timeline",
        await db
          .from("timeline_entries")
          .select(
            `key, kind, sort_order, timeline_entry_translations!inner(${TRANSLATION.timeline})`,
          )
          .eq("status", "published")
          .eq("timeline_entry_translations.locale", locale)
          .not("timeline_entry_translations.published_at", "is", null)
          .order("sort_order"),
      );
      return some(list, (r) => mapTimelineEntry(r, locale, now()));
    },

    async skills(locale) {
      const list = rows(
        "skills",
        await db
          .from("skills")
          .select(
            `key, sort_order, skill_translations!inner(${TRANSLATION.skill})`,
          )
          .eq("status", "published")
          .eq("skill_translations.locale", locale)
          .not("skill_translations.published_at", "is", null)
          .order("sort_order"),
      );
      return some(list, (r) => mapSkill(r, locale, now()));
    },

    posts: (locale) => posts(locale),

    async post(locale, slug) {
      return (await posts(locale, slug))[0] ?? null;
    },

    async postsMissingIn(locale): Promise<UntranslatedPost[]> {
      const list = rows(
        "posts (alternates)",
        await db
          .from("posts")
          .select(
            "key, translations:post_translations(locale, slug, published_at)",
          )
          .eq("status", "published")
          .order("sort_order"),
      );
      return list
        .map((raw) => ({
          key: alternatesRow.parse(raw).key,
          alternates: mapAlternates(raw, now()),
        }))
        .filter(
          (p) =>
            p.alternates.length > 0 &&
            !p.alternates.some((a) => a.locale === locale),
        );
    },

    async block<K extends BlockKey>(locale: ContentLocale, key: K) {
      const list = rows(
        `block ${key}`,
        await db
          .from("content_blocks")
          .select("data")
          .eq("key", key)
          .eq("locale", locale),
      );
      const row = z.object({ data: z.unknown() }).optional().parse(list[0]);
      return row ? (blockSchemas[key].parse(row.data) as Block<K>) : null;
    },

    async alternates(kind: RoutedKind, key: string) {
      const list = rows(
        `${kind} alternates`,
        kind === "quest"
          ? await db
              .from("quests")
              .select(
                "key, translations:quest_translations(locale, slug, published_at)",
              )
              .eq("key", key)
              .eq("status", "published")
              .eq("is_secret", false)
          : await db
              .from("posts")
              .select(
                "key, translations:post_translations(locale, slug, published_at)",
              )
              .eq("key", key)
              .eq("status", "published"),
      );
      return list[0] === undefined ? [] : mapAlternates(list[0], now());
    },

    nextPublishAt: () => dbNextPublishAt(db),
  };
}
