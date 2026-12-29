import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Block, BlockKey } from "@/content/blocks";
import type { ContentLocale } from "@/content/common";
import { env } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";
import { loadSeedBundle } from "./seed-bundle";
import { contentLife, type ContentLife } from "./schedule";
import { createSeedSource } from "./seed-source";
import type { ContentSource, RoutedKind } from "./source";
import { createSupabaseSource } from "./supabase-source";
import { contentTags, tagsFor } from "./tags";

/*
 * Public content reads. Every function:
 *   - takes the locale as an argument (works from pages, route handlers,
 *     sitemap and metadata alike; nothing here reads cookies or headers);
 *   - is cached ("use cache") and tagged, so an admin write invalidates it
 *     with `updateTag(...)` from ./tags;
 *   - lives forever ("max" life) unless a translation is scheduled to
 *     go live: then only until that moment (./schedule.ts). Blocks have no
 *     publication date and always live forever;
 *   - returns zod-validated domain types, published content only, whichever
 *     source (`CONTENT_SOURCE`) answered.
 *
 * The exported functions are thin wrappers that pass `origin()` into the
 * cached function, so entries from different sources (seed, or another
 * Supabase project) can never be served for each other: the environment is
 * not part of a "use cache" key on its own.
 *
 * Deploy note: `next build` reuses cached results persisted in
 * `.next/cache` while the code is unchanged (verified locally: a rebuild
 * after a DB-only change still rendered the old rows). After seeding or
 * bulk-editing production content, redeploy WITHOUT the build cache or
 * revalidate the `content` tag.
 */

export type { Alternate, RoutedKind, UntranslatedPost } from "./source";
export { contentTags, tagsFor } from "./tags";

const DEFAULT_LOCALE: ContentLocale = "en";

/** Which source answers, as a cache-key component. */
type Origin = "seed" | "seed+drafts" | `supabase:${string}`;

function origin(): Origin {
  if (env.CONTENT_SOURCE === "supabase") {
    return `supabase:${env.NEXT_PUBLIC_SUPABASE_URL}`;
  }
  return env.CONTENT_PREVIEW_DRAFTS === "1" ? "seed+drafts" : "seed";
}

async function open(from: Origin): Promise<ContentSource> {
  if (from === "seed") return createSeedSource(await loadSeedBundle());
  if (from === "seed+drafts") {
    const bundle = await loadSeedBundle();
    const { loadLocalDrafts } = await import("./local-drafts");
    return createSeedSource(
      { ...bundle, posts: [...(await loadLocalDrafts()), ...bundle.posts] },
      { drafts: true },
    );
  }
  return createSupabaseSource(createPublicClient());
}

/**
 * How long a read from `src` may be cached. Asked BEFORE the read, so a
 * translation that goes live in between shortens the life (harmless) instead
 * of being missed.
 */
async function lifeOf(src: ContentSource): Promise<ContentLife> {
  return contentLife(await src.nextPublishAt(), Date.now());
}

async function cachedProfile(from: Origin, locale: ContentLocale) {
  "use cache";
  cacheTag(
    ...tagsFor("profile", locale),
    // The fallback below reads the default language.
    contentTags.locale("profile", DEFAULT_LOCALE),
  );
  const src = await open(from);
  cacheLife(await lifeOf(src));
  return (
    (await src.profile(locale)) ??
    (locale === DEFAULT_LOCALE ? null : await src.profile(DEFAULT_LOCALE))
  );
}
/**
 * The profile in `locale`. The profile is always published (the admin has
 * no unpublish for it); should a language's row still be missing, the
 * default language stands in rather than every page of that locale failing.
 */
export const getProfile = (locale: ContentLocale) =>
  cachedProfile(origin(), locale);

async function cachedLinks(from: Origin, locale: ContentLocale) {
  "use cache";
  cacheTag(...tagsFor("links", locale));
  const src = await open(from);
  cacheLife(await lifeOf(src));
  return src.links(locale);
}
export const getLinks = (locale: ContentLocale) =>
  cachedLinks(origin(), locale);

async function cachedQuests(from: Origin, locale: ContentLocale) {
  "use cache";
  cacheTag(...tagsFor("quests", locale));
  const src = await open(from);
  cacheLife(await lifeOf(src));
  return src.quests(locale);
}
export const getQuests = (locale: ContentLocale) =>
  cachedQuests(origin(), locale);

async function cachedQuest(from: Origin, locale: ContentLocale, slug: string) {
  "use cache";
  cacheTag(...tagsFor("quests", locale, slug));
  const src = await open(from);
  cacheLife(await lifeOf(src));
  return src.quest(locale, slug);
}
/** One quest by its slug in `locale`, or null (the page should 404). */
export const getQuest = (locale: ContentLocale, slug: string) =>
  cachedQuest(origin(), locale, slug);

async function cachedLoot(from: Origin, locale: ContentLocale) {
  "use cache";
  // Loot visibility follows its quest, so quest edits invalidate it too.
  cacheTag(...tagsFor("loot", locale), contentTags.entity("quests"));
  const src = await open(from);
  cacheLife(await lifeOf(src));
  return src.loot(locale);
}
export const getLoot = (locale: ContentLocale) => cachedLoot(origin(), locale);

async function cachedTimeline(from: Origin, locale: ContentLocale) {
  "use cache";
  cacheTag(...tagsFor("timeline", locale));
  const src = await open(from);
  cacheLife(await lifeOf(src));
  return src.timeline(locale);
}
export const getTimeline = (locale: ContentLocale) =>
  cachedTimeline(origin(), locale);

async function cachedSkills(from: Origin, locale: ContentLocale) {
  "use cache";
  cacheTag(...tagsFor("skills", locale));
  const src = await open(from);
  cacheLife(await lifeOf(src));
  return src.skills(locale);
}
export const getSkills = (locale: ContentLocale) =>
  cachedSkills(origin(), locale);

async function cachedPosts(from: Origin, locale: ContentLocale) {
  "use cache";
  cacheTag(...tagsFor("posts", locale));
  const src = await open(from);
  cacheLife(await lifeOf(src));
  return src.posts(locale);
}
/** The Research Lab pile: finished posts newest first, then the samples. */
export const getPosts = (locale: ContentLocale) =>
  cachedPosts(origin(), locale);

async function cachedPost(from: Origin, locale: ContentLocale, slug: string) {
  "use cache";
  cacheTag(...tagsFor("posts", locale, slug));
  const src = await open(from);
  cacheLife(await lifeOf(src));
  return src.post(locale, slug);
}
/** One post by its slug in `locale`, or null (the page should 404). */
export const getPost = (locale: ContentLocale, slug: string) =>
  cachedPost(origin(), locale, slug);

async function cachedPostsMissingIn(from: Origin, locale: ContentLocale) {
  "use cache";
  cacheTag(...tagsFor("posts"));
  const src = await open(from);
  cacheLife(await lifeOf(src));
  return src.postsMissingIn(locale);
}
/**
 * Posts that exist in other languages but not in `locale` (for the list
 * page's "EN only" badge; content never silently falls back).
 */
export const getPostsMissingIn = (locale: ContentLocale) =>
  cachedPostsMissingIn(origin(), locale);

async function cachedBlock<K extends BlockKey>(
  from: Origin,
  locale: ContentLocale,
  key: K,
): Promise<Block<K>> {
  "use cache";
  cacheLife("max");
  cacheTag(
    contentTags.all,
    contentTags.entity("blocks"),
    contentTags.locale("blocks", locale),
    contentTags.block(key, locale),
  );
  const src = await open(from);
  const block =
    (await src.block(locale, key)) ??
    (locale === DEFAULT_LOCALE ? null : await src.block(DEFAULT_LOCALE, key));
  if (!block) throw new Error(`content block "${key}" is missing`);
  return block;
}
/**
 * A content block. Blocks are UI copy, so a block missing in `locale` falls
 * back to English; a block missing in English is a bug and throws.
 */
export const getBlock = <K extends BlockKey>(locale: ContentLocale, key: K) =>
  cachedBlock(origin(), locale, key);

async function cachedAlternates(from: Origin, kind: RoutedKind, key: string) {
  "use cache";
  cacheTag(...tagsFor(kind === "quest" ? "quests" : "posts"));
  const src = await open(from);
  cacheLife(await lifeOf(src));
  return src.alternates(kind, key);
}
/**
 * Every published language of a quest or post, with its slug there: the
 * single input for canonical + hreflang (reciprocal by construction).
 */
export const getAlternates = (kind: RoutedKind, key: string) =>
  cachedAlternates(origin(), kind, key);
