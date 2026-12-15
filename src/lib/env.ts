import { z } from "zod";

/** Treat empty strings (e.g. copied from .env.example) as unset. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === "" ? undefined : v), schema);

const hostname = z
  .string()
  .regex(/^[a-z0-9.-]+$/, "ADMIN_HOST must be a bare hostname");

const schema = z.object({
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
});

/** Validated environment. Public values are referenced explicitly so Next can inline them. */
export const env = schema.parse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  ADMIN_HOST: process.env.ADMIN_HOST?.toLowerCase(),
  CONTENT_SOURCE: process.env.CONTENT_SOURCE,
});
