/**
 * Writes supabase/seed/*.json into the database.
 *
 *   npm run db:seed -- --dry-run     validate + print the plan, touch nothing
 *   npm run db:seed                  write (upsert) everything
 *   npm run db:seed -- --prune       …and delete rows whose key is not in the seed
 *
 * Connection, first match wins:
 *   SUPABASE_DB_URL        postgres://… (e.g. the session pooler URL)
 *   SUPABASE_DB_ROLE       optional `set local role` (e.g. postgres for CLI login roles)
 *   SUPABASE_DB_PASSWORD   direct connection to db.<ref>.supabase.co, the ref
 *                          taken from NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SECRET_KEY    REST API (sb_secret_…); no transaction, but every
 *                          step is an idempotent upsert in dependency order,
 *                          so a failed run is fixed by running it again.
 * With a DB connection everything happens in ONE transaction.
 *
 * Upserts are keyed on the stable `key` (and (entity, locale) for
 * translations); translations that are not in the seed are left alone.
 * With a DB connection a row that is already identical is not written at
 * all, so its `updated_at` keeps the date its content last changed (the
 * sitemap's lastmod and JSON-LD dateModified) instead of the seed run's.
 * The REST writer cannot skip them: prefer a DB connection.
 */
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";
import type { ContentLocale } from "@/content/common";
import { CONTENT_LOCALES } from "@/content/common";
import type { SeedBundle } from "@/content/seed";
import { loadSeedBundle } from "@/server/data/seed-bundle";

type Row = Record<string, unknown>;

/** What the seed needs from a database. */
export interface Writer {
  /** Upsert rows; returns `{ id, key }` of base rows when `returnIds`. */
  upsert(
    table: string,
    rows: Row[],
    conflict: string[],
    returnIds?: boolean,
  ): Promise<Row[]>;
  /** Deletes rows of `table` whose `column` is not in `keep`. */
  prune(table: string, column: string, keep: string[]): Promise<number>;
}

const snake = (s: string) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const snakeKeys = (o: object): Row =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [snake(k), v]));

type Translated = {
  key: string;
  translations: Partial<Record<ContentLocale, object>>;
};

/** Translation rows for `entities`, linked through `fk` to their base ids. */
function translationRows(
  entities: Translated[],
  ids: Map<string, string>,
  fk: string,
): Row[] {
  return entities.flatMap((e) =>
    CONTENT_LOCALES.flatMap((locale) => {
      const t = e.translations[locale];
      const id = ids.get(e.key);
      if (!t) return [];
      if (!id) throw new Error(`no id for ${e.key}`);
      return [{ [fk]: id, locale, ...snakeKeys(t) }];
    }),
  );
}

async function baseRows(
  w: Writer,
  table: string,
  rows: Row[],
): Promise<Map<string, string>> {
  const out = await w.upsert(table, rows, ["key"], true);
  const ids = new Map(out.map((r) => [String(r.key), String(r.id)]));
  for (const r of rows) {
    if (!ids.has(String(r.key)))
      throw new Error(`${table}: no id returned for ${String(r.key)}`);
  }
  return ids;
}

/** The whole seed, in foreign-key order. */
export async function writeSeed(
  w: Writer,
  b: SeedBundle,
  { prune = false } = {},
) {
  await w.upsert(
    "site_profile",
    [{ id: 1, cv_path: b.profile.cvPath }],
    ["id"],
  );
  await w.upsert(
    "site_profile_translations",
    translationRows(
      [{ key: "profile", ...b.profile }],
      new Map([["profile", "1"]]),
      "profile_id",
    ).map((r) => ({ ...r, profile_id: 1 })),
    ["profile_id", "locale"],
  );

  const links = await baseRows(
    w,
    "links",
    b.links.map((l) => ({
      key: l.key,
      kind: l.kind,
      url: l.url,
      icon: l.icon,
      status: l.status,
      sort_order: l.sortOrder,
    })),
  );
  await w.upsert(
    "link_translations",
    translationRows(b.links, links, "link_id"),
    ["link_id", "locale"],
  );

  const quests = await baseRows(
    w,
    "quests",
    b.quests.map((q) => ({
      key: q.key,
      status: q.status,
      sort_order: q.sortOrder,
      icon: q.icon,
      accent: q.accent,
      room_span: q.roomSpan,
      demo_key: q.demoKey,
      is_secret: q.isSecret,
    })),
  );
  await w.upsert(
    "quest_translations",
    translationRows(b.quests, quests, "quest_id"),
    ["quest_id", "locale"],
  );

  const loot = await baseRows(
    w,
    "loot_items",
    b.loot.map((l) => {
      const questId = l.questKey === null ? null : quests.get(l.questKey);
      if (questId === undefined)
        throw new Error(`loot ${l.key}: unknown quest ${l.questKey}`);
      return {
        key: l.key,
        status: l.status,
        sort_order: l.sortOrder,
        kind: l.kind,
        tier: l.tier,
        trigger: l.trigger,
        quest_id: questId,
        icon: l.icon,
      };
    }),
  );
  await w.upsert(
    "loot_item_translations",
    translationRows(b.loot, loot, "loot_item_id"),
    ["loot_item_id", "locale"],
  );

  const timeline = await baseRows(
    w,
    "timeline_entries",
    b.timeline.map((e) => ({
      key: e.key,
      kind: e.kind,
      status: e.status,
      sort_order: e.sortOrder,
    })),
  );
  await w.upsert(
    "timeline_entry_translations",
    translationRows(b.timeline, timeline, "entry_id"),
    ["entry_id", "locale"],
  );

  const skills = await baseRows(
    w,
    "skills",
    b.skills.map((s) => ({
      key: s.key,
      status: s.status,
      sort_order: s.sortOrder,
    })),
  );
  await w.upsert(
    "skill_translations",
    translationRows(b.skills, skills, "skill_id"),
    ["skill_id", "locale"],
  );

  const posts = await baseRows(
    w,
    "posts",
    b.posts.map((p) => ({
      key: p.key,
      kind: p.kind,
      status: p.status,
      sort_order: p.sortOrder,
      dated: p.dated,
      cover_path: p.coverPath,
    })),
  );
  await w.upsert(
    "post_translations",
    translationRows(b.posts, posts, "post_id"),
    ["post_id", "locale"],
  );

  await w.upsert(
    "content_blocks",
    Object.entries(b.blocks).flatMap(([key, byLocale]) =>
      CONTENT_LOCALES.flatMap((locale) =>
        byLocale[locale] === undefined
          ? []
          : [{ key, locale, data: byLocale[locale] }],
      ),
    ),
    ["key", "locale"],
  );

  if (prune) {
    // Children first; translations go with their base rows (ON DELETE CASCADE).
    await w.prune(
      "loot_items",
      "key",
      b.loot.map((l) => l.key),
    );
    await w.prune(
      "quests",
      "key",
      b.quests.map((q) => q.key),
    );
    await w.prune(
      "links",
      "key",
      b.links.map((l) => l.key),
    );
    await w.prune(
      "timeline_entries",
      "key",
      b.timeline.map((e) => e.key),
    );
    await w.prune(
      "skills",
      "key",
      b.skills.map((s) => s.key),
    );
    await w.prune(
      "posts",
      "key",
      b.posts.map((p) => p.key),
    );
    await w.prune("content_blocks", "key", Object.keys(b.blocks));
  }
}

/* ── writers ─────────────────────────────────────────────────────────────── */

const ident = (s: string) => {
  if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw new Error(`bad identifier ${s}`);
  return `"${s}"`;
};

/** Prints what would happen. Ids are placeholders. */
export function dryRunWriter(log: (line: string) => void): Writer {
  return {
    async upsert(table, rows, conflict, returnIds) {
      const locales = new Set(rows.map((r) => r.locale).filter(Boolean));
      log(
        `upsert ${table.padEnd(28)} ${String(rows.length).padStart(3)} rows on (${conflict.join(", ")})` +
          (locales.size ? `  [${[...locales].join(", ")}]` : ""),
      );
      return returnIds
        ? rows.map((r) => ({ id: `dry-${String(r.key)}`, key: r.key }))
        : [];
    },
    async prune(table, column, keep) {
      log(
        `prune  ${table.padEnd(28)} rows whose ${column} is not one of ${keep.length}`,
      );
      return 0;
    },
  };
}

/**
 * One row's upsert. The update only runs when a seeded column differs
 * (`is distinct from` also compares nulls), so the `touch_row` trigger
 * never stamps an unchanged row with the seed run's time.
 */
export function upsertSql(
  table: string,
  cols: readonly string[],
  conflict: readonly string[],
  returnIds = false,
): string {
  const updates = cols.filter((c) => !conflict.includes(c));
  const list = (prefix: string) =>
    updates.map((c) => `${prefix}${ident(c)}`).join(", ");
  return (
    `insert into public.${ident(table)} as cur (${cols.map(ident).join(", ")}) ` +
    `values (${cols.map((_, i) => `$${i + 1}`).join(", ")}) ` +
    `on conflict (${conflict.map(ident).join(", ")}) do ` +
    (updates.length
      ? `update set ${updates.map((c) => `${ident(c)} = excluded.${ident(c)}`).join(", ")} ` +
        `where (${list("cur.")}) is distinct from (${list("excluded.")})`
      : "nothing") +
    (returnIds ? " returning id, key" : "")
  );
}

/** The id of a row the upsert left alone (an unchanged row returns none). */
export function idSql(table: string, conflict: readonly string[]): string {
  return (
    `select id, key from public.${ident(table)} where ` +
    conflict.map((c, i) => `${ident(c)} = $${i + 1}`).join(" and ")
  );
}

function pgWriter(sql: postgres.TransactionSql): Writer {
  return {
    async upsert(table, rows, conflict, returnIds) {
      const out: Row[] = [];
      for (const row of rows) {
        const cols = Object.keys(row);
        // Parameter types come from the server (jsonb, text[], …), and
        // postgres.js serialises each value for its type.
        const values = cols.map((c) => row[c]);
        const res = await sql.unsafe(
          upsertSql(table, cols, conflict, returnIds),
          values as postgres.ParameterOrJSON<never>[],
        );
        if (returnIds && !res.length) {
          const keys = conflict.map((c) => row[c]);
          out.push(
            ...(await sql.unsafe(
              idSql(table, conflict),
              keys as postgres.ParameterOrJSON<never>[],
            )),
          );
        } else {
          out.push(...res);
        }
      }
      return out;
    },
    async prune(table, column, keep) {
      const res = await sql.unsafe(
        `delete from public.${ident(table)} where not (${ident(column)} = any($1::text[]))`,
        [keep],
      );
      return res.count;
    },
  };
}

function restWriter(url: string, secret: string): Writer {
  const db = createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return {
    async upsert(table, rows, conflict, returnIds) {
      if (!rows.length) return [];
      const q = db.from(table).upsert(rows, { onConflict: conflict.join(",") });
      const { data, error } = returnIds ? await q.select("id, key") : await q;
      if (error) throw new Error(`${table}: ${error.message}`);
      return (data ?? []) as Row[];
    },
    async prune(table, column, keep) {
      const list = `(${keep.map((k) => `"${k.replace(/"/g, "")}"`).join(",")})`;
      const { error, count } = await db
        .from(table)
        .delete({ count: "exact" })
        .not(column, "in", list);
      if (error) throw new Error(`${table}: ${error.message}`);
      return count ?? 0;
    },
  };
}

/** postgres://… for SUPABASE_DB_URL or a direct connection built from the password. */
export function databaseUrl(env: NodeJS.ProcessEnv): string | null {
  if (env.SUPABASE_DB_URL) return env.SUPABASE_DB_URL;
  if (!env.SUPABASE_DB_PASSWORD) return null;
  const ref = /^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/.exec(
    env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  )?.[1];
  if (!ref)
    throw new Error(
      "SUPABASE_DB_PASSWORD needs NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co",
    );
  return `postgresql://postgres:${encodeURIComponent(env.SUPABASE_DB_PASSWORD)}@db.${ref}.supabase.co:5432/postgres`;
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const prune = args.has("--prune");
  const bundle = await loadSeedBundle(); // throws on any schema error
  const counts = (n: Translated[]) =>
    CONTENT_LOCALES.map(
      (l) => `${l} ${n.filter((e) => e.translations[l]).length}`,
    ).join(", ");
  console.log(
    `seed is valid: ${bundle.quests.length} quests (${counts(bundle.quests)}), ` +
      `${bundle.loot.length} loot, ${bundle.posts.length} posts (${counts(bundle.posts)}), ` +
      `${Object.keys(bundle.blocks).length} blocks`,
  );

  if (args.has("--dry-run")) {
    await writeSeed(dryRunWriter(console.log), bundle, { prune });
    console.log("dry run: nothing was written");
    return;
  }

  const url = databaseUrl(process.env);
  if (url) {
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    const sql = postgres(url, {
      ssl: local ? false : "require",
      max: 1,
      onnotice: () => {},
    });
    try {
      await sql.begin(async (tx) => {
        // Supabase CLI temporary login roles must assume the owner role.
        const role = process.env.SUPABASE_DB_ROLE;
        if (role) {
          if (!/^[a-z_][a-z0-9_]*$/.test(role)) {
            throw new Error(`invalid SUPABASE_DB_ROLE: ${role}`);
          }
          await tx.unsafe(`set local role ${role}`);
        }
        await writeSeed(pgWriter(tx), bundle, { prune });
      });
    } finally {
      await sql.end();
    }
    console.log(`written in one transaction to ${new URL(url).host}`);
    return;
  }

  const secret = process.env.SUPABASE_SECRET_KEY;
  const api = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (secret && api) {
    await writeSeed(restWriter(api, secret), bundle, { prune });
    console.log(`written through the REST API of ${new URL(api).host}`);
    return;
  }
  throw new Error(
    "no connection: set SUPABASE_DB_URL, SUPABASE_DB_PASSWORD or SUPABASE_SECRET_KEY (or use --dry-run)",
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
