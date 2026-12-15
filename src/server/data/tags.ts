import type { BlockKey } from "@/content/blocks";
import type { ContentLocale } from "@/content/common";

/**
 * Cache tags for content reads. Every cached read carries:
 *   - `content`                       (everything)
 *   - `<entity>`                      (all locales of one entity type)
 *   - `<entity>:<locale>`             (one language)
 *   - `<entity>:<locale>:<id>`        (one item, where a read is per item)
 *
 * Admin actions call `updateTag(contentTags.entity("quests"))` (or a finer
 * tag) after a write. Keep these helpers the only place tags are spelled.
 */
export type ContentEntity =
  | "profile"
  | "links"
  | "quests"
  | "loot"
  | "timeline"
  | "skills"
  | "posts"
  | "blocks";

export const contentTags = {
  all: "content",
  entity: (entity: ContentEntity) => entity,
  locale: (entity: ContentEntity, locale: ContentLocale) =>
    `${entity}:${locale}`,
  item: (entity: ContentEntity, locale: ContentLocale, id: string) =>
    `${entity}:${locale}:${id}`,
  block: (key: BlockKey, locale: ContentLocale) => `blocks:${locale}:${key}`,
} as const;

/** The tags a read of `entity` in `locale` is filed under. */
export function tagsFor(
  entity: ContentEntity,
  locale?: ContentLocale,
  id?: string,
): string[] {
  const tags: string[] = [contentTags.all, contentTags.entity(entity)];
  if (locale) tags.push(contentTags.locale(entity, locale));
  if (locale && id) tags.push(contentTags.item(entity, locale, id));
  return tags;
}
