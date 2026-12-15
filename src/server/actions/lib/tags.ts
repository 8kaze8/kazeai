import { CONTENT_LOCALES, type ContentLocale } from "@/content/common";
import type { BlockKey } from "@/content/blocks";
import { DEFAULT_CONTENT_LOCALE } from "@/features/admin/model/entities";
import { contentTags, type ContentEntity } from "@/server/data/tags";

/*
 * Which cache tags an admin write must expire. Pure (unit-tested); the
 * actions pass the result to `updateTag` (./invalidate.ts).
 *
 * How the public reads are tagged (src/server/data/index.ts):
 *   list + item reads   content, <entity>, <entity>:<locale>[, …:<slug>]
 *   alternates/hreflang content, <entity>            (quests, posts)
 *   posts missing in    content, posts
 *   loot                content, loot, loot:<locale>, quests
 *   block               content, blocks, blocks:<locale>, blocks:<locale>:<key>
 *
 * So the smallest covering sets are:
 *   base row create / update / delete / reorder   <entity>
 *   translation save, routing unchanged           <entity>:<locale>
 *   translation save, slug or publishedAt changed,
 *     or a new translation (routed entities)      <entity>  (alternates)
 *   translation delete, routed entity             <entity>
 *   translation delete, other entities            <entity>:<locale>
 *   profile base (cvPath)                         profile
 *   profile translation                           profile:<locale>
 *   block in the default locale                   blocks:<every locale>:<key>
 *     (other languages fall back to it while they have no row)
 *   block in another locale                       blocks:<locale>:<key>
 * A quest base change also refreshes loot: loot reads carry the `quests`
 * tag, since a loot item is public only while its quest is.
 */

export const plan = {
  base: (entity: ContentEntity): string[] => [contentTags.entity(entity)],

  translation: (
    entity: ContentEntity,
    locale: ContentLocale,
    routingChanged = false,
  ): string[] =>
    routingChanged
      ? [contentTags.entity(entity)]
      : [contentTags.locale(entity, locale)],

  translationDeleted: (
    entity: ContentEntity,
    locale: ContentLocale,
    routed: boolean,
  ): string[] =>
    routed
      ? [contentTags.entity(entity)]
      : [contentTags.locale(entity, locale)],

  block: (key: BlockKey, locale: ContentLocale): string[] =>
    locale === DEFAULT_CONTENT_LOCALE
      ? CONTENT_LOCALES.map((l) => contentTags.block(key, l))
      : [contentTags.block(key, locale)],
} as const;
