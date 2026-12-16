import type { Block, BlockKey } from "@/content/blocks";
import type { ContentLocale } from "@/content/common";
import type { Link } from "@/content/link";
import type { LootItem } from "@/content/loot";
import type { Post } from "@/content/post";
import type { Profile } from "@/content/profile";
import type { Quest } from "@/content/quest";
import type { Skill } from "@/content/skill";
import type { TimelineEntry } from "@/content/timeline";

/** Entities that have their own pages, and therefore per-locale slugs. */
export type RoutedKind = "quest" | "post";

/** One published translation of a routed entity (for hreflang). */
export type Alternate = { locale: ContentLocale; slug: string };

/** A post that is published in other languages but not in this one. */
export type UntranslatedPost = { key: string; alternates: Alternate[] };

/**
 * What every content source answers. Both implementations (seed JSON and
 * Supabase) return the SAME zod-parsed domain types, published rows only,
 * in display order.
 */
export interface ContentSource {
  profile(locale: ContentLocale): Promise<Profile | null>;
  links(locale: ContentLocale): Promise<Link[]>;
  quests(locale: ContentLocale): Promise<Quest[]>;
  quest(locale: ContentLocale, slug: string): Promise<Quest | null>;
  loot(locale: ContentLocale): Promise<LootItem[]>;
  timeline(locale: ContentLocale): Promise<TimelineEntry[]>;
  skills(locale: ContentLocale): Promise<Skill[]>;
  posts(locale: ContentLocale): Promise<Post[]>;
  post(locale: ContentLocale, slug: string): Promise<Post | null>;
  postsMissingIn(locale: ContentLocale): Promise<UntranslatedPost[]>;
  block<K extends BlockKey>(
    locale: ContentLocale,
    key: K,
  ): Promise<Block<K> | null>;
  alternates(kind: RoutedKind, key: string): Promise<Alternate[]>;
  /**
   * When the next scheduled translation goes live (ISO UTC), or null: how
   * long a read may be cached (./schedule.ts).
   */
  nextPublishAt(): Promise<string | null>;
}

/** A translation is public once `publishedAt` is set and not in the future. */
export function isLive(publishedAt: string | null, now: number): boolean {
  return publishedAt !== null && Date.parse(publishedAt) <= now;
}

/**
 * One spelling for timestamps across sources (Postgres says `+00:00`, the
 * seed says `Z`): ISO-8601 UTC with milliseconds.
 */
export function utc<T extends { publishedAt: string | null }>(t: T): T {
  return t.publishedAt === null
    ? t
    : { ...t, publishedAt: new Date(t.publishedAt).toISOString() };
}

/**
 * The Research Lab's order: finished posts newest first, then the samples
 * in their own order (lab.js `POSTS`).
 */
export function comparePosts(
  a: Pick<Post, "kind" | "dated" | "sortOrder">,
  b: Pick<Post, "kind" | "dated" | "sortOrder">,
): number {
  if (a.kind !== b.kind) return a.kind === "article" ? -1 : 1;
  if (a.kind === "article" && a.dated !== b.dated) {
    return (b.dated ?? "").localeCompare(a.dated ?? "");
  }
  return a.sortOrder - b.sortOrder;
}
