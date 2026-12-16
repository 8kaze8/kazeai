/*
 * `publishedAt` as the server stores it. "Publish now" in the admin stamps
 * the browser's clock, which may run ahead of the server's: the item would
 * then be "scheduled" for a few seconds or minutes, and a public read in
 * between would cache the page without it. A time that close to now is
 * meant as now, so it is stored as the server's now.
 */

/** A `publishedAt` up to this far ahead means "now" (clock skew). */
export const PUBLISH_NOW_SKEW_MS = 5 * 60 * 1000;

/**
 * `null` (draft) and past times are kept; a time within the skew window
 * ahead becomes `now`; later times are real schedules and are kept.
 */
export function stampPublishedAt(
  value: string | null,
  now: number = Date.now(),
): string | null {
  if (value === null) return null;
  const at = Date.parse(value);
  return at > now && at <= now + PUBLISH_NOW_SKEW_MS
    ? new Date(now).toISOString()
    : value;
}
