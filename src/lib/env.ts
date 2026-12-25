import { z } from "zod";

/** Treat empty strings (e.g. copied from .env.example) as unset. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === "" ? undefined : v), schema);

/** A verification token: one printable word, nothing that could break out. */
const verification = z.string().regex(/^[A-Za-z0-9_-]{1,200}$/);

const hostname = z
  .string()
  .regex(/^[a-z0-9.-]+$/, "ADMIN_HOST must be a bare hostname");

const schema = z
  .object({
    NEXT_PUBLIC_SITE_URL: optional(z.url().default("https://kazeai.dev")),
    NEXT_PUBLIC_SUPABASE_URL: z.url(),
    // New `sb_publishable_…` key; falls back to the legacy anon key until the
    // project's keys are rotated (P2).
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
    ADMIN_HOST: optional(hostname.optional()),
    /**
     * Where public content is read from: the validated JSON in
     * `supabase/seed` (local + preview default) or the database.
     */
    CONTENT_SOURCE: optional(z.enum(["seed", "supabase"]).default("seed")),
    /**
     * `1` = the seed source also serves unpublished translations (drafts),
     * for reading a draft in the real site locally and for the end-to-end
     * checks of the reading view. Ignored by the Supabase source; refused on
     * a Vercel production deployment.
     */
    CONTENT_PREVIEW_DRAFTS: optional(z.enum(["0", "1"]).default("0")),
    VERCEL_ENV: optional(z.string().optional()),
    /**
     * Search engine ownership tokens (the `content` of each engine's meta
     * tag), printed on every public page when set. Not secrets.
     */
    GOOGLE_SITE_VERIFICATION: optional(verification.optional()),
    /** Bing Webmaster Tools: `<meta name="msvalidate.01">`. */
    BING_SITE_VERIFICATION: optional(verification.optional()),
    YANDEX_VERIFICATION: optional(verification.optional()),
    /**
     * PostHog's public project key. Unset = no banner, no measuring. The
     * secret personal keys (phx_…) are refused.
     */
    NEXT_PUBLIC_POSTHOG_KEY: optional(
      z
        .string()
        .regex(/^phc_[A-Za-z0-9_-]+$/)
        .optional(),
    ),
    /** `1` = measure on any host, not only kazeai.dev (local, e2e). */
    NEXT_PUBLIC_POSTHOG_TEST: optional(z.enum(["0", "1"]).default("0")),
  })
  .refine(
    (e) => !(e.CONTENT_PREVIEW_DRAFTS === "1" && e.VERCEL_ENV === "production"),
    {
      path: ["CONTENT_PREVIEW_DRAFTS"],
      message: "drafts are never served in production",
    },
  )
  // The seed default is for local and preview builds. In production it
  // would silently serve the bundled JSON, and admin edits would never
  // show: refuse to start instead.
  .refine(
    (e) => !(e.VERCEL_ENV === "production" && e.CONTENT_SOURCE !== "supabase"),
    {
      path: ["CONTENT_SOURCE"],
      message: "production must read content from supabase",
    },
  );

/** Validated environment. Public values are referenced explicitly so Next can inline them. */
export const env = schema.parse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  ADMIN_HOST: process.env.ADMIN_HOST?.toLowerCase(),
  CONTENT_SOURCE: process.env.CONTENT_SOURCE,
  CONTENT_PREVIEW_DRAFTS: process.env.CONTENT_PREVIEW_DRAFTS,
  VERCEL_ENV: process.env.VERCEL_ENV,
  GOOGLE_SITE_VERIFICATION: process.env.GOOGLE_SITE_VERIFICATION,
  BING_SITE_VERIFICATION: process.env.BING_SITE_VERIFICATION,
  YANDEX_VERIFICATION: process.env.YANDEX_VERIFICATION,
  NEXT_PUBLIC_POSTHOG_KEY: process.env.NEXT_PUBLIC_POSTHOG_KEY,
  NEXT_PUBLIC_POSTHOG_TEST: process.env.NEXT_PUBLIC_POSTHOG_TEST,
});
