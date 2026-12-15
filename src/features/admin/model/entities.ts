import { CONTENT_LOCALES, type ContentLocale } from "@/content/common";
import type { ContentEntity } from "@/server/data/tags";

/**
 * The admin's view of the content tables. One entry per translatable,
 * listable entity (the profile singleton and content blocks are separate).
 * Pure data: used by server actions, admin queries and the UI.
 */
export const ENTITIES = {
  links: {
    label: "Links",
    singular: "link",
    table: "links",
    translations: "link_translations",
    fk: "link_id",
    /** Translation column shown as the row's title in lists. */
    title: "label",
    routed: false,
  },
  quests: {
    label: "Quests",
    singular: "quest",
    table: "quests",
    translations: "quest_translations",
    fk: "quest_id",
    title: "name",
    routed: true,
  },
  loot: {
    label: "Loot",
    singular: "loot item",
    table: "loot_items",
    translations: "loot_item_translations",
    fk: "loot_item_id",
    title: "name",
    routed: false,
  },
  timeline: {
    label: "Timeline",
    singular: "timeline entry",
    table: "timeline_entries",
    translations: "timeline_entry_translations",
    fk: "entry_id",
    title: "title",
    routed: false,
  },
  skills: {
    label: "Skills",
    singular: "skill",
    table: "skills",
    translations: "skill_translations",
    fk: "skill_id",
    title: "name",
    routed: false,
  },
  posts: {
    label: "Posts",
    singular: "post",
    table: "posts",
    translations: "post_translations",
    fk: "post_id",
    title: "title",
    routed: true,
  },
} as const satisfies Record<
  string,
  {
    label: string;
    singular: string;
    table: string;
    translations: string;
    fk: string;
    title: string;
    /** Has per-locale slugs (and therefore hreflang alternates). */
    routed: boolean;
  }
>;

export type EntityName = keyof typeof ENTITIES;
export const ENTITY_NAMES = Object.keys(ENTITIES) as EntityName[];

/** Every admin entity is also a data-layer cache entity of the same name. */
export const cacheEntity = (e: EntityName): ContentEntity => e;

/**
 * The language every entity must have and that blocks fall back to
 * (mirrors `DEFAULT_LOCALE` in src/server/data/index.ts).
 */
export const DEFAULT_CONTENT_LOCALE: ContentLocale = "en";
export const LOCALES = CONTENT_LOCALES;

export const LOCALE_LABELS: Record<ContentLocale, string> = {
  en: "English",
  tr: "Turkish",
};

/** Where one translation stands (mirrors `isLive` in src/server/data). */
export type PublishState = "missing" | "draft" | "scheduled" | "live";

export function publishState(
  publishedAt: string | null | undefined,
  now: number,
): PublishState {
  if (publishedAt === undefined) return "missing";
  if (publishedAt === null) return "draft";
  return Date.parse(publishedAt) > now ? "scheduled" : "live";
}

/** camelCase → snake_case (one level, like the seed script). */
export const snake = (s: string) =>
  s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

/** snake_case → camelCase. */
export const camel = (s: string) =>
  s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

export function snakeKeys(o: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [snake(k), v]));
}

export function camelKeys(o: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [camel(k), v]));
}
