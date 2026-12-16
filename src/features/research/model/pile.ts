/**
 * What lies on the Research Lab's bench: the posts of this language plus
 * the ones that exist only in another language (shown with a badge, never
 * silently translated), in the Lab's order.
 */
import type { Post } from "@/content/post";
import type { Locale } from "@/i18n/locales";

export interface PileEntry {
  post: Post;
  /** Set when the post is not in the page's language: the one it is in. */
  only: Locale | null;
}

/** For the "found" line's wording (messages `research.found`). */
export type FinishedState = "none" | "some" | "all";

export function finishedState(total: number, finished: number): FinishedState {
  if (finished <= 0) return "none";
  return finished >= total ? "all" : "some";
}

/** Categories in first-seen order, each with its count (lab.js `cats`). */
export function categories(pile: readonly PileEntry[]): [string, number][] {
  const out = new Map<string, number>();
  for (const { post } of pile) {
    out.set(post.category, (out.get(post.category) ?? 0) + 1);
  }
  return [...out];
}

/** Tags in first-seen order (lab.js `tags`). */
export function tagsOf(pile: readonly PileEntry[]): string[] {
  return [...new Set(pile.flatMap((e) => e.post.tags))];
}

/** Neighbours on the pile (lab.js `near`). */
export function around<T>(
  pile: readonly T[],
  at: (x: T) => boolean,
): { previous: T | null; next: T | null } {
  const i = pile.findIndex(at);
  if (i < 0) return { previous: null, next: null };
  return { previous: pile[i - 1] ?? null, next: pile[i + 1] ?? null };
}
