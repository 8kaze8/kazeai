import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { ContentLocale } from "@/content/common";
import {
  DEFAULT_CONTENT_LOCALE,
  ENTITIES,
  type EntityName,
} from "@/features/admin/model/entities";
import { stampPublishedAt } from "./publish";
import {
  fail,
  ok,
  type ActionResult,
  type FieldErrors,
} from "@/features/admin/model/result";

/*
 * Database helpers for admin actions. Every write goes through the
 * cookie-bound client from `requireAdmin()`, so RLS (`is_admin()`) checks
 * it a second time. Rows read back are validated with zod: the client is
 * untyped and nothing from it is trusted as a type.
 */

export type Db = SupabaseClient;

type DbError = { code?: string; message: string; details?: string | null };

/** A Postgres/PostgREST error as an action result Kaze can act on. */
export function dbFail(
  error: DbError,
  fields: { slug?: string; key?: string } = {},
): ActionResult<never> {
  const text = `${error.message} ${error.details ?? ""}`;
  const fieldErrors: FieldErrors = {};
  switch (error.code) {
    case "23505":
      if (/slug/.test(text) && fields.slug) {
        fieldErrors[fields.slug] =
          "This slug is already used in this language.";
        return fail("That slug is taken.", fieldErrors);
      }
      if (/key/.test(text) && fields.key) {
        fieldErrors[fields.key] = "This key is already used.";
        return fail("That key is taken.", fieldErrors);
      }
      return fail("That value must be unique and is already used.");
    case "23503":
      return fail(
        "Other content still points at this row (for example loot that " +
          "belongs to a quest). Change or delete that first.",
      );
    case "23514":
      return fail(`The database rejected a value (${error.message}).`);
    case "42501":
      return fail("Not allowed. Sign in again as an admin.");
    default:
      return fail(`Database error: ${error.message}`);
  }
}

const idRows = z.array(z.object({ id: z.string() }));

/** The next sort position at the end of `table`. */
async function nextSortOrder(db: Db, table: string): Promise<number> {
  const { data, error } = await db
    .from(table)
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1);
  if (error) throw new Error(`${table}: ${error.message}`);
  const rows = z.array(z.object({ sort_order: z.number() })).parse(data ?? []);
  return (rows[0]?.sort_order ?? -1) + 1;
}

export async function insertBase(
  db: Db,
  entity: EntityName,
  row: Record<string, unknown>,
): Promise<ActionResult<{ id: string }>> {
  const { table } = ENTITIES[entity];
  const sort_order = await nextSortOrder(db, table);
  const { data, error } = await db
    .from(table)
    .insert({ ...row, sort_order })
    .select("id");
  if (error) return dbFail(error, { key: "base.key" });
  const id = idRows.parse(data ?? [])[0]?.id;
  return id ? ok({ id }) : fail("Not allowed.");
}

/** Updates one base row; 0 rows changed means missing OR refused by RLS. */
export async function updateBase(
  db: Db,
  entity: EntityName,
  id: string,
  row: Record<string, unknown>,
): Promise<ActionResult> {
  const { data, error } = await db
    .from(ENTITIES[entity].table)
    .update(row)
    .eq("id", id)
    .select("id");
  if (error) return dbFail(error);
  return idRows.parse(data ?? []).length === 1
    ? ok()
    : fail("Not found (or not allowed).");
}

export async function deleteBase(
  db: Db,
  entity: EntityName,
  id: string,
): Promise<ActionResult> {
  const { data, error } = await db
    .from(ENTITIES[entity].table)
    .delete()
    .eq("id", id)
    .select("id");
  if (error) return dbFail(error);
  return idRows.parse(data ?? []).length === 1
    ? ok()
    : fail("Not found (or not allowed).");
}

const routing = z.object({
  published_at: z.string().nullable(),
  slug: z.string().optional(),
});

const sameInstant = (a: string | null, b: string | null) =>
  a === b || (a !== null && b !== null && Date.parse(a) === Date.parse(b));

/**
 * Inserts or replaces the `locale` translation of one row. "Publish now"
 * is stamped with the server's clock (./publish.ts). Reports whether its
 * routing (slug or publication) changed, which decides how widely the
 * cache is expired (see ./tags.ts).
 */
export async function upsertTranslation(
  db: Db,
  entity: EntityName,
  id: string,
  locale: ContentLocale,
  row: Record<string, unknown>,
): Promise<ActionResult<{ routingChanged: boolean }>> {
  const { translations, fk, routed } = ENTITIES[entity];
  const { data: before, error: readError } = await db
    .from(translations)
    .select(routed ? "published_at, slug" : "published_at")
    .eq(fk, id)
    .eq("locale", locale);
  if (readError) return dbFail(readError);
  const prev = z.array(routing).parse(before ?? [])[0];
  const nextPublished = stampPublishedAt(
    z
      .string()
      .nullable()
      .parse(row.published_at ?? null),
  );

  const { data, error } = await db
    .from(translations)
    .upsert(
      { ...row, published_at: nextPublished, [fk]: id, locale },
      { onConflict: `${fk},locale` },
    )
    .select(fk);
  if (error) return dbFail(error, { slug: "translation.slug" });
  if (z.array(z.unknown()).parse(data ?? []).length !== 1) {
    return fail("Not allowed.");
  }
  const routingChanged =
    prev === undefined ||
    !sameInstant(prev.published_at, nextPublished) ||
    (routed && prev.slug !== row.slug);
  return ok({ routingChanged });
}

export async function deleteTranslation(
  db: Db,
  entity: EntityName,
  id: string,
  locale: ContentLocale,
): Promise<ActionResult> {
  if (locale === DEFAULT_CONTENT_LOCALE) {
    return fail(
      "The English version is required. Unpublish it instead, or delete " +
        "the whole item.",
    );
  }
  const { translations, fk } = ENTITIES[entity];
  const { data, error } = await db
    .from(translations)
    .delete()
    .eq(fk, id)
    .eq("locale", locale)
    .select(fk);
  if (error) return dbFail(error);
  return z.array(z.unknown()).parse(data ?? []).length === 1
    ? ok()
    : fail("Not found (or not allowed).");
}

/** Sets `sort_order` to the position of each id (admin-only RPC). */
export async function reorderRows(
  db: Db,
  entity: EntityName,
  ids: string[],
): Promise<ActionResult> {
  const { error } = await db.rpc("reorder", {
    p_table: ENTITIES[entity].table,
    p_ids: ids,
  });
  return error ? dbFail(error) : ok();
}

/** One column of one row, validated, or null when there is no such row. */
export async function readColumn<T extends z.ZodType>(
  db: Db,
  table: string,
  id: string,
  column: string,
  schema: T,
): Promise<z.infer<T> | null> {
  const { data, error } = await db.from(table).select(column).eq("id", id);
  if (error) throw new Error(`${table}: ${error.message}`);
  const rows = z.array(z.record(z.string(), z.unknown())).parse(data ?? []);
  const row = rows[0];
  return row === undefined ? null : schema.parse(row[column]);
}

/** Every translation row of one entity row (selected columns). */
export async function readTranslations(
  db: Db,
  entity: EntityName,
  id: string,
  columns: string,
): Promise<Record<string, unknown>[]> {
  const { translations, fk } = ENTITIES[entity];
  const { data, error } = await db
    .from(translations)
    .select(`locale, ${columns}`)
    .eq(fk, id);
  if (error) throw new Error(`${translations}: ${error.message}`);
  return z.array(z.record(z.string(), z.unknown())).parse(data ?? []);
}
