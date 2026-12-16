import { blockSchemas, type Block, type BlockKey } from "@/content/blocks";
import { CONTENT_LOCALES, type ContentLocale } from "@/content/common";
import { linkSchema, type Link } from "@/content/link";
import { lootItemSchema, type LootItem } from "@/content/loot";
import { postSchema, type Post } from "@/content/post";
import { profileSchema, type Profile } from "@/content/profile";
import { questSchema, type Quest } from "@/content/quest";
import type { SeedBundle } from "@/content/seed";
import { skillSchema, type Skill } from "@/content/skill";
import { timelineEntrySchema, type TimelineEntry } from "@/content/timeline";
import { seedNextPublishAt } from "./schedule";
import {
  comparePosts,
  isLive,
  type Alternate,
  type ContentSource,
  type RoutedKind,
  utc,
} from "./source";

type Options = {
  now?: () => number;
  /** Serve unpublished translations too (`CONTENT_PREVIEW_DRAFTS`). */
  drafts?: boolean;
};

const bySort = <T extends { sortOrder: number }>(a: T, b: T) =>
  a.sortOrder - b.sortOrder;

/**
 * Content from the validated seed bundle (`supabase/seed/*.json`), with the
 * same visibility rules as the database's RLS: base row published (and not
 * secret), translation `publishedAt` set and not in the future.
 */
export function createSeedSource(
  bundle: SeedBundle,
  { now = Date.now, drafts = false }: Options = {},
): ContentSource {
  /** The live translation of a published base row, or null. */
  const live = <T extends { publishedAt: string | null }>(
    row: {
      status: "draft" | "published";
      translations: Partial<Record<ContentLocale, T>>;
    },
    locale: ContentLocale,
  ): T | null => {
    const t = row.translations[locale];
    if (t && drafts) return utc(t);
    if (row.status !== "published") return null;
    return t && isLive(t.publishedAt, now()) ? utc(t) : null;
  };

  const quests = (locale: ContentLocale): Quest[] =>
    bundle.quests
      .filter((q) => !q.isSecret)
      .flatMap((q) => {
        const t = live(q, locale);
        if (!t) return [];
        const { demoContent, ...fields } = t;
        return [
          questSchema.parse({
            locale,
            key: q.key,
            sortOrder: q.sortOrder,
            icon: q.icon,
            accent: q.accent,
            roomSpan: q.roomSpan,
            ...fields,
            demo: { demoKey: q.demoKey, content: demoContent },
          }),
        ];
      })
      .sort(bySort);

  const posts = (locale: ContentLocale): Post[] =>
    bundle.posts
      .flatMap((p) => {
        const t = live(p, locale);
        if (!t) return [];
        return [
          postSchema.parse({
            locale,
            key: p.key,
            kind: p.kind,
            sortOrder: p.sortOrder,
            dated: p.dated,
            coverPath: p.coverPath,
            ...t,
          }),
        ];
      })
      .sort(comparePosts);

  const alternatesOf = <
    T extends { slug: string; publishedAt: string | null },
  >(row: {
    status: "draft" | "published";
    translations: Partial<Record<ContentLocale, T>>;
  }): Alternate[] =>
    CONTENT_LOCALES.flatMap((locale) => {
      const t = live(row, locale);
      return t ? [{ locale, slug: t.slug }] : [];
    });

  return {
    async profile(locale): Promise<Profile | null> {
      const t = bundle.profile.translations[locale];
      if (!t || !isLive(t.publishedAt, now())) return null;
      return profileSchema.parse({
        locale,
        cvPath: bundle.profile.cvPath,
        ...utc(t),
      });
    },

    async links(locale): Promise<Link[]> {
      return bundle.links
        .flatMap((l) => {
          const t = live(l, locale);
          if (!t) return [];
          const { key, kind, url, icon, sortOrder } = l;
          return [
            linkSchema.parse({ locale, key, kind, url, icon, sortOrder, ...t }),
          ];
        })
        .sort(bySort);
    },

    async quests(locale) {
      return quests(locale);
    },

    async quest(locale, slug) {
      return quests(locale).find((q) => q.slug === slug) ?? null;
    },

    async loot(locale): Promise<LootItem[]> {
      const visibleQuests = new Set(quests(locale).map((q) => q.key));
      return bundle.loot
        .flatMap((l) => {
          const t = live(l, locale);
          if (!t) return [];
          // An item attached to a quest is only public while that quest is.
          if (l.questKey !== null && !visibleQuests.has(l.questKey)) return [];
          const { key, sortOrder, kind, tier, trigger, questKey, icon } = l;
          return [
            lootItemSchema.parse({
              locale,
              key,
              sortOrder,
              kind,
              tier,
              trigger,
              questKey,
              icon,
              ...t,
            }),
          ];
        })
        .sort(bySort);
    },

    async timeline(locale): Promise<TimelineEntry[]> {
      return bundle.timeline
        .flatMap((e) => {
          const t = live(e, locale);
          if (!t) return [];
          return [
            timelineEntrySchema.parse({
              locale,
              key: e.key,
              kind: e.kind,
              sortOrder: e.sortOrder,
              ...t,
            }),
          ];
        })
        .sort(bySort);
    },

    async skills(locale): Promise<Skill[]> {
      return bundle.skills
        .flatMap((s) => {
          const t = live(s, locale);
          if (!t) return [];
          return [
            skillSchema.parse({
              locale,
              key: s.key,
              sortOrder: s.sortOrder,
              ...t,
            }),
          ];
        })
        .sort(bySort);
    },

    async posts(locale) {
      return posts(locale);
    },

    async post(locale, slug) {
      return posts(locale).find((p) => p.slug === slug) ?? null;
    },

    async postsMissingIn(locale) {
      return bundle.posts
        .filter((p) => !live(p, locale))
        .map((p) => ({ key: p.key, alternates: alternatesOf(p) }))
        .filter((p) => p.alternates.length > 0);
    },

    async block<K extends BlockKey>(locale: ContentLocale, key: K) {
      const data = bundle.blocks[key]?.[locale];
      return data === undefined
        ? null
        : (blockSchemas[key].parse(data) as Block<K>);
    },

    async alternates(kind: RoutedKind, key: string) {
      if (kind === "quest") {
        const q = bundle.quests.find((x) => x.key === key);
        return q && !q.isSecret ? alternatesOf(q) : [];
      }
      const p = bundle.posts.find((x) => x.key === key);
      return p ? alternatesOf(p) : [];
    },

    async nextPublishAt() {
      // Drafts mode already serves every translation, scheduled or not.
      return drafts ? null : seedNextPublishAt(bundle, now());
    },
  };
}
