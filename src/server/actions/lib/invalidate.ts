import "server-only";
import { updateTag } from "next/cache";

/**
 * Expires cache tags after an admin write. `updateTag` (not revalidateTag):
 * the next public request waits for fresh data instead of being served the
 * old content, and the admin route re-renders with the change. Only valid
 * inside Server Actions.
 */
export function invalidate(tags: readonly string[]): void {
  for (const tag of new Set(tags)) updateTag(tag);
}
