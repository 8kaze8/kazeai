/**
 * Every custom event the site may send, and nothing else. Names are fixed:
 * renaming one breaks its history in PostHog. No personal data, no typed
 * text: values are our own keys and slugs. Adding an event or a property
 * changes what the visitor agreed to: raise CONSENT_VERSION with it.
 */
export type ContactChannel = "email" | "linkedin" | "github";

export type PlaygroundFeature =
  "dice" | "alba" | "terminal" | "tour" | "ad_forge" | "loot";

export interface EventCatalog {
  cv_opened: Record<never, never>;
  contact_clicked: { channel: ContactChannel };
  project_link_clicked: { project: string };
  project_demo_used: { demo: string };
  article_read: { slug: string };
  playground_used: { feature: PlaygroundFeature };
}
export type EventName = keyof EventCatalog;

export const EVENT_NAMES = [
  "cv_opened",
  "contact_clicked",
  "project_link_clicked",
  "project_demo_used",
  "article_read",
  "playground_used",
] as const satisfies readonly EventName[];
