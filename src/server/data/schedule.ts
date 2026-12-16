import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { ContentLocale } from "@/content/common";
import type { SeedBundle } from "@/content/seed";

/*
 * Scheduled publishing. A translation whose `publishedAt` is in the future
 * is hidden (RLS, `isLive`) until that moment, but the public reads are
 * cached until an admin write expires their tags, and nothing writes when
 * the moment arrives. So every read that filters on `publishedAt` asks for
 * the next scheduled moment first and caches its result only until then.
 */

const DAY = 24 * 60 * 60;
/** Client router reuse, as in every preset profile (5 minutes). */
const STALE = 5 * 60;
/** Shorter entries would be left out of prerenders (Next's threshold). */
const MIN_EXPIRE = 5 * 60;
/** How long a request just after the moment may still get the old entry. */
const GRACE = 60;

/** What a public read passes to `cacheLife`. */
export type ContentLife = { stale: number; revalidate: number; expire: number };

/**
 * The preset "max" profile, spelled out (`cacheLife` takes a profile name
 * or an object, not either): it revalidates after 30 days anyway, so later
 * schedules need nothing.
 */
export const MAX_LIFE: ContentLife = {
  stale: STALE,
  revalidate: 30 * DAY,
  expire: 365 * DAY,
};

/**
 * The cache life of a read made at `now` when the next translation goes
 * live at `nextPublishAt`: forever (MAX_LIFE, until an admin write) when
 * nothing is scheduled within the "max" window; otherwise stale from that
 * moment and expired shortly after (at least 5 minutes, so a build that
 * runs just before a scheduled moment still prerenders the page).
 */
export function contentLife(
  nextPublishAt: string | null,
  now: number,
): ContentLife {
  if (nextPublishAt === null) return MAX_LIFE;
  const wait = Math.ceil((Date.parse(nextPublishAt) - now) / 1000);
  if (!Number.isFinite(wait) || wait >= MAX_LIFE.revalidate) return MAX_LIFE;
  const revalidate = Math.max(1, wait);
  return {
    stale: STALE,
    revalidate,
    expire: Math.max(MIN_EXPIRE, revalidate + GRACE),
  };
}

type Dated = {
  translations: Partial<Record<ContentLocale, { publishedAt: string | null }>>;
};

/** The earliest `publishedAt` after `now` in the seed, as ISO UTC. */
export function seedNextPublishAt(
  bundle: SeedBundle,
  now: number,
): string | null {
  const rows: Dated[] = [
    bundle.profile,
    ...bundle.links,
    ...bundle.quests,
    ...bundle.loot,
    ...bundle.timeline,
    ...bundle.skills,
    ...bundle.posts,
  ];
  let next: number | null = null;
  for (const row of rows) {
    for (const t of Object.values(row.translations)) {
      const at = t?.publishedAt ? Date.parse(t.publishedAt) : NaN;
      if (at > now && (next === null || at < next)) next = at;
    }
  }
  return next === null ? null : new Date(next).toISOString();
}

/**
 * The earliest future `published_at` across every translation table
 * (`next_publish_at()`, a security-definer function: RLS hides scheduled
 * rows from the public key, so a plain query could not see them).
 */
export async function dbNextPublishAt(
  db: SupabaseClient,
): Promise<string | null> {
  const { data, error } = await db.rpc("next_publish_at");
  if (error) throw new Error(`content: next_publish_at: ${error.message}`);
  const at = z
    .string()
    .nullable()
    .parse(data ?? null);
  return at === null ? null : new Date(at).toISOString();
}
