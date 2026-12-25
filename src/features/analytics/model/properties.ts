/**
 * What may travel with an event. PostHog adds dozens of properties by
 * itself, some of them free text (the visitor's search words, utm values):
 * only the names listed here get out. The privacy page describes this list.
 */
const ALLOWED: ReadonlySet<string> = new Set([
  // the catalog's own
  "channel",
  "project",
  "demo",
  "slug",
  "feature",
  // the page, and the one before it
  "$current_url",
  "$host",
  "$pathname",
  "title",
  "$referrer",
  "$referring_domain",
  "$pageview_id",
  "$prev_pageview_id",
  "$prev_pageview_pathname",
  "$prev_pageview_duration",
  // the browser
  "$os",
  "$browser",
  "$browser_version",
  "$device_type",
  "$browser_language",
  "$screen_height",
  "$screen_width",
  "$viewport_height",
  "$viewport_width",
  // what PostHog needs to take the event and tie a visit together
  "token",
  "distinct_id",
  "$device_id",
  "$session_id",
  "$window_id",
  "$insert_id",
  "$time",
  "$lib",
  "$lib_version",
  "$is_identified",
  "$process_person_profile",
  "$geoip_disable",
]);

/** Query strings and fragments go too: anything can be pasted into them. */
export function cleanProperties(
  properties: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(properties)
      .filter(([k]) => ALLOWED.has(k))
      .map(([k, v]) => [
        k,
        typeof v === "string" && /^https?:/.test(v)
          ? v.replace(/[?#].*$/s, "")
          : v,
      ]),
  );
}
