import "server-only";
import type { ContentLocale } from "@/content/common";
import {
  ENTITIES,
  cacheEntity,
  snakeKeys,
  type EntityName,
} from "@/features/admin/model/entities";
import type { ActionResult } from "@/features/admin/model/result";
import {
  deleteBase,
  deleteTranslation,
  insertBase,
  reorderRows,
  updateBase,
  upsertTranslation,
  type Db,
} from "./db";
import { invalidate } from "./invalidate";
import { plan } from "./tags";

/*
 * The write + invalidate steps shared by every entity. Callers (the
 * "use server" modules) have already called requireAdmin() and validated
 * the input; these only touch the database and, on success, the cache.
 */

type Row = Record<string, unknown>;

export async function createRow(
  db: Db,
  entity: EntityName,
  row: Row,
): Promise<ActionResult<{ id: string }>> {
  const result = await insertBase(db, entity, row);
  if (result.ok) invalidate(plan.base(cacheEntity(entity)));
  return result;
}

/** Keys are stable ids (game state, terminal, URLs): never updated. */
export async function updateRow(
  db: Db,
  entity: EntityName,
  id: string,
  row: Row,
): Promise<ActionResult> {
  const { key: _key, ...rest } = row;
  void _key;
  const result = await updateBase(db, entity, id, rest);
  if (result.ok) invalidate(plan.base(cacheEntity(entity)));
  return result;
}

export async function deleteRow(
  db: Db,
  entity: EntityName,
  id: string,
): Promise<ActionResult> {
  const result = await deleteBase(db, entity, id);
  if (result.ok) invalidate(plan.base(cacheEntity(entity)));
  return result;
}

export async function reorder(
  db: Db,
  entity: EntityName,
  ids: string[],
): Promise<ActionResult> {
  const result = await reorderRows(db, entity, ids);
  if (result.ok) invalidate(plan.base(cacheEntity(entity)));
  return result;
}

/** `translation` is in content (camelCase) form; top level is snake-cased. */
export async function saveTranslation(
  db: Db,
  entity: EntityName,
  id: string,
  locale: ContentLocale,
  translation: Row,
): Promise<ActionResult> {
  const result = await upsertTranslation(
    db,
    entity,
    id,
    locale,
    snakeKeys(translation),
  );
  if (!result.ok) return result;
  invalidate(
    plan.translation(
      cacheEntity(entity),
      locale,
      ENTITIES[entity].routed && result.data.routingChanged,
    ),
  );
  return { ok: true, data: null };
}

export async function removeTranslation(
  db: Db,
  entity: EntityName,
  id: string,
  locale: ContentLocale,
): Promise<ActionResult> {
  const result = await deleteTranslation(db, entity, id, locale);
  if (result.ok) {
    invalidate(
      plan.translationDeleted(
        cacheEntity(entity),
        locale,
        ENTITIES[entity].routed,
      ),
    );
  }
  return result;
}
