/** What a clicked link means to the event catalog. Pure: URLs in, names out. */
import type { ContactChannel } from "./catalog";

/** Kaze's own profiles, not every GitHub or LinkedIn link in a post. */
export function contactChannel(href: string): ContactChannel | null {
  if (/^mailto:/i.test(href)) return "email";
  if (/^https:\/\/(www\.)?linkedin\.com\/in\/[^/]+\/?$/.test(href))
    return "linkedin";
  if (/^https:\/\/github\.com\/8kaze8\/?$/.test(href)) return "github";
  return null;
}

/** The slug of a project page's path ("/tr/quests/x" or "/quests/x"). */
export function projectSlug(path: string): string | null {
  return /^(?:\/[a-z]{2})?\/quests\/([^/?#]+)\/?$/.exec(path)?.[1] ?? null;
}
