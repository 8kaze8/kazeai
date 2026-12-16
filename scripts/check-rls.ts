/**
 * Proves, through the public API with the publishable key (what any visitor
 * has), that the database only shows published content and refuses writes.
 *
 *   npm run db:check-rls                  NEXT_PUBLIC_SUPABASE_URL + _PUBLISHABLE_KEY
 *   npm run db:check-rls -- --no-storage  skip the Storage checks
 *
 * Exits 1 on any failure. Every write probe targets a key that cannot exist
 * (`rls-probe`), so even a broken policy cannot change real rows. If an
 * insert is wrongly ALLOWED, delete the `rls-probe` row it created.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const PROBE = "rls-probe";
const NO_ID = "00000000-0000-0000-0000-000000000000";
/** The finished post is seeded as an unpublished English draft. */
const DRAFT_POST_SLUG = "i-hired-an-ai-to-design-my-portfolio";

const BASE_TABLES = [
  "links",
  "quests",
  "loot_items",
  "timeline_entries",
  "skills",
  "posts",
];
const TRANSLATIONS = [
  "site_profile_translations",
  "link_translations",
  "quest_translations",
  "loot_item_translations",
  "timeline_entry_translations",
  "skill_translations",
  "post_translations",
];
const ALL_TABLES = [
  "locales",
  "site_profile",
  ...BASE_TABLES,
  ...TRANSLATIONS,
  "content_blocks",
];

/** A row that would satisfy each table's NOT NULLs, so only RLS can refuse it. */
const INSERTS: Record<string, Record<string, unknown>> = {
  locales: { code: "xx", name: PROBE },
  site_profile: { id: 1 },
  links: { key: PROBE, kind: "email", url: "mailto:x@x.dev", icon: "x" },
  quests: { key: PROBE, icon: "x" },
  loot_items: {
    key: PROBE,
    kind: "curio",
    tier: "common",
    trigger: "fed",
    icon: "x",
  },
  timeline_entries: { key: PROBE, kind: "work" },
  skills: { key: PROBE },
  posts: { key: PROBE, kind: "sample" },
  content_blocks: { key: "rls.probe", locale: "en", data: {} },
  site_profile_translations: { profile_id: 1, locale: "en" },
  link_translations: { link_id: NO_ID, locale: "en" },
  quest_translations: { quest_id: NO_ID, locale: "en" },
  loot_item_translations: { loot_item_id: NO_ID, locale: "en" },
  timeline_entry_translations: { entry_id: NO_ID, locale: "en" },
  skill_translations: { skill_id: NO_ID, locale: "en" },
  post_translations: { post_id: NO_ID, locale: "en" },
};
/** A filter that matches nothing, per table. */
const NOTHING: Record<string, [string, string]> = {
  locales: ["code", "xx"],
  site_profile: ["id", "-1"],
  content_blocks: ["key", "rls.probe"],
  site_profile_translations: ["profile_id", "-1"],
  link_translations: ["link_id", NO_ID],
  quest_translations: ["quest_id", NO_ID],
  loot_item_translations: ["loot_item_id", NO_ID],
  timeline_entry_translations: ["entry_id", NO_ID],
  skill_translations: ["skill_id", NO_ID],
  post_translations: ["post_id", NO_ID],
};
for (const t of BASE_TABLES) NOTHING[t] = ["key", PROBE];

type Result = { ok: boolean; name: string; detail: string };
const results: Result[] = [];
const record = (ok: boolean, name: string, detail = "") =>
  results.push({ ok, name, detail });

async function expectDenied(
  name: string,
  run: () => PromiseLike<{ error: unknown }>,
) {
  const { error } = await run();
  record(error !== null, name, error ? "denied" : "ALLOWED");
}

async function expectEmpty(
  name: string,
  run: () => PromiseLike<{
    data: unknown[] | null;
    error: { message: string } | null;
  }>,
) {
  const { data, error } = await run();
  if (error) return record(false, name, `error: ${error.message}`);
  record((data ?? []).length === 0, name, `${(data ?? []).length} rows`);
}

export async function checkRls(db: SupabaseClient, { storage = true } = {}) {
  const now = new Date().toISOString();

  // Writes: anon has no INSERT/UPDATE/DELETE privilege on any table.
  for (const table of ALL_TABLES) {
    const [col, val] = NOTHING[table] ?? ["key", PROBE];
    if (INSERTS[table]) {
      await expectDenied(`${table}: insert`, () =>
        db.from(table).insert(INSERTS[table] ?? {}),
      );
    }
    await expectDenied(`${table}: update`, () =>
      db.from(table).update({ updated_at: now }).eq(col, val),
    );
    await expectDenied(`${table}: delete`, () =>
      db.from(table).delete().eq(col, val),
    );
  }
  await expectDenied("rpc reorder", () =>
    db.rpc("reorder", { p_table: "quests", p_ids: [NO_ID] }),
  );

  // Reads: nothing unpublished, secret, disabled or scheduled is visible.
  for (const table of BASE_TABLES) {
    await expectEmpty(`${table}: no drafts`, () =>
      db.from(table).select("key").neq("status", "published"),
    );
  }
  await expectEmpty("quests: no secrets", () =>
    db.from("quests").select("key").eq("is_secret", true),
  );
  for (const table of TRANSLATIONS) {
    await expectEmpty(
      `${table}: no unpublished or scheduled translations`,
      () =>
        db
          .from(table)
          .select("locale")
          .or(`published_at.is.null,published_at.gt.${now}`),
    );
  }
  await expectEmpty("post_translations: the draft post is hidden", () =>
    db.from("post_translations").select("slug").eq("slug", DRAFT_POST_SLUG),
  );
  await expectEmpty("locales: no disabled locales", () =>
    db.from("locales").select("code").eq("enabled", false),
  );

  // The admin's user id is not public (column grants, 20261217000200).
  for (const table of ALL_TABLES) {
    await expectDenied(`${table}: updated_by is hidden`, () =>
      db.from(table).select("updated_by").limit(1),
    );
  }
  // The next scheduled moment is public (src/server/data/schedule.ts).
  const { error: nextError } = await db.rpc("next_publish_at");
  record(
    !nextError,
    "rpc next_publish_at is callable",
    nextError?.message ?? "",
  );

  // …and published content is visible (RLS is not simply closed).
  const { data: live, error: liveError } = await db
    .from("quests")
    .select("key, quest_translations!inner(slug)")
    .eq("quest_translations.locale", "en");
  record(
    !liveError && (live ?? []).length > 0,
    "quests: published content is readable",
    liveError?.message ?? `${(live ?? []).length} quests`,
  );

  if (storage) {
    for (const bucket of ["media", "documents"]) {
      const body = new Blob(["probe"], {
        type: bucket === "media" ? "image/png" : "application/pdf",
      });
      await expectDenied(`storage ${bucket}: upload`, () =>
        db.storage
          .from(bucket)
          .upload(`${PROBE}.${bucket === "media" ? "png" : "pdf"}`, body),
      );
      const { data, error } = await db.storage.from(bucket).list();
      record(
        Boolean(error) || (data ?? []).length === 0,
        `storage ${bucket}: listing is closed`,
        error ? "denied" : `${(data ?? []).length} objects listed`,
      );
    }
  }
  return results;
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key)
    throw new Error(
      "set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    );
  if (key.startsWith("sb_secret_"))
    throw new Error("that is a secret key; use the publishable one");
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const out = await checkRls(db, {
    storage: !process.argv.includes("--no-storage"),
  });
  for (const r of out)
    console.log(
      `${r.ok ? "ok  " : "FAIL"} ${r.name}${r.detail ? `  (${r.detail})` : ""}`,
    );
  const failed = out.filter((r) => !r.ok).length;
  console.log(`\n${out.length - failed} passed, ${failed} failed`);
  if (failed) process.exit(1);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
