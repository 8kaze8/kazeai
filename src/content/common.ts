import { z } from "zod";

/**
 * Content locales. Mirrors `LOCALE_CODES` in `src/i18n/locales.ts` (content/
 * may only import zod; a unit test keeps the two lists equal).
 */
export const CONTENT_LOCALES = ["en", "tr"] as const;
export const localeSchema = z.enum(CONTENT_LOCALES);
export type ContentLocale = z.infer<typeof localeSchema>;

/** Non-empty, trimmed text. Every visible string goes through this. */
export const text = (max = 2000) =>
  z
    .string()
    .min(1)
    .max(max)
    .refine((s) => s.trim() === s, "no leading or trailing whitespace");

/**
 * Text that may carry intentional surrounding whitespace or line breaks
 * (terminal output fragments, ASCII art labels). Still never empty.
 */
export const rawText = (max = 2000) => z.string().min(1).max(max);

/**
 * A text template with named `{placeholders}`. The schema requires every
 * listed placeholder to be present, so a translation cannot drop one.
 */
export const template = (...names: string[]) =>
  text().refine(
    (s) => names.every((n) => s.includes(`{${n}}`)),
    `must contain ${names.map((n) => `{${n}}`).join(", ")}`,
  );

/** Same as `template`, without the trim rule (for terminal fragments). */
export const rawTemplate = (...names: string[]) =>
  rawText().refine(
    (s) => names.every((n) => s.includes(`{${n}}`)),
    `must contain ${names.map((n) => `{${n}}`).join(", ")}`,
  );

/** Fills `{name}` placeholders. Unknown placeholders are left as they are. */
export function fill(tpl: string, values: Record<string, string | number>) {
  return tpl.replace(/\{([a-zA-Z0-9]+)\}/g, (m, k: string) =>
    Object.hasOwn(values, k) ? String(values[k]) : m,
  );
}

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Stable, language-neutral identifier (DB `key`). Never translated. */
export const keySchema = z.string().max(60).regex(KEBAB);

/** Per-locale URL segment. ASCII only (Turkish slugs are transliterated). */
export const slugSchema = z.string().max(120).regex(KEBAB);

/** Name of a pixel icon owned by code (unknown names fall back in the UI). */
export const iconSchema = z.string().max(40).regex(KEBAB);

/**
 * The URL allowlist, identical to the DB CHECK: `https://…`, `mailto:…` or a
 * site path (`/…`, never protocol-relative `//host`).
 */
export const SAFE_URL = /^(?:https:\/\/\S+|mailto:\S+|\/(?:[^/\s]\S*)?)$/;
export const safeUrlSchema = z.string().max(500).regex(SAFE_URL);

export const accentSchema = z.enum([
  "cyan",
  "amber",
  "lilac",
  "coral",
  "sky",
  "mint",
  "rose",
  "lime",
]);
export type Accent = z.infer<typeof accentSchema>;

export const statusSchema = z.enum(["draft", "published"]);
export type ContentStatus = z.infer<typeof statusSchema>;

/** ISO-8601 timestamp with offset, as Postgres `timestamptz` serialises. */
export const timestampSchema = z.iso.datetime({ offset: true });

/** Calendar date `YYYY-MM-DD`. */
export const dateSchema = z.iso.date();

/** A `{term, detail}` pair rendered as one row of a definition list. */
export const factSchema = z.strictObject({
  term: text(80),
  detail: text(400),
});
export type Fact = z.infer<typeof factSchema>;

/** A headed definition list ("What is real", "So far", …). */
export const factListSchema = z.strictObject({
  heading: text(80),
  items: z.array(factSchema).min(1).max(12),
});
export type FactList = z.infer<typeof factListSchema>;

/** A headed list of short chips ("Built with"). */
export const chipListSchema = z.strictObject({
  heading: text(80),
  items: z.array(text(80)).min(1).max(30),
});
export type ChipList = z.infer<typeof chipListSchema>;

/**
 * A window/view id a button can open. These ids belong to code (the window
 * manager), so they are validated as identifiers, not translated.
 */
export const viewIdSchema = z
  .string()
  .max(40)
  .regex(/^[a-z0-9]+$/);

/** A button that opens another view. */
export const viewLinkSchema = z.strictObject({
  label: text(80),
  target: viewIdSchema,
});
export type ViewLink = z.infer<typeof viewLinkSchema>;
