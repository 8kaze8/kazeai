"use server";

import { z } from "zod";
import {
  lootHowIssue,
  lootKindSchema,
  lootTranslationSchema,
} from "@/content/loot";
import { snakeKeys } from "@/features/admin/model/entities";
import {
  fail,
  invalid,
  ok,
  type ActionResult,
} from "@/features/admin/model/result";
import {
  idInput,
  idSchema,
  lootBaseForm,
  lootTranslationForm,
  reorderInput,
  translationRef,
  withLocale,
} from "@/features/admin/model/schemas";
import { requireAdmin } from "@/server/auth/admin";
import { readColumn, readTranslations, type Db } from "./lib/db";
import * as ops from "./lib/ops";

const create = z.strictObject({ base: lootBaseForm });
const update = z.strictObject({ id: idSchema, base: lootBaseForm });
const translation = withLocale(lootTranslationSchema);

type LootBase = z.infer<typeof lootBaseForm>;

/** The base row with `questKey` resolved to the quest's id. */
async function toRow(
  db: Db,
  base: LootBase,
): Promise<ActionResult<Record<string, unknown>>> {
  const { questKey, ...rest } = base;
  let questId: string | null = null;
  if (questKey !== null) {
    const { data, error } = await db
      .from("quests")
      .select("id")
      .eq("key", questKey);
    if (error) return fail(`Database error: ${error.message}`);
    const found = z.array(z.object({ id: z.string() })).parse(data ?? [])[0];
    if (!found) {
      return fail("That quest does not exist.", {
        "base.questKey": "No quest with this key.",
      });
    }
    questId = found.id;
  }
  return ok({ ...snakeKeys(rest), quest_id: questId });
}

export async function createLootItem(
  input: z.input<typeof create>,
): Promise<ActionResult<{ id: string }>> {
  const { supabase } = await requireAdmin();
  const p = create.safeParse(input);
  if (!p.success) return invalid(p.error);
  const row = await toRow(supabase, p.data.base);
  if (!row.ok) return row;
  return ops.createRow(supabase, "loot", row.data);
}

/**
 * A kind change must keep every translation valid: curios say how to find
 * them, results do not.
 */
export async function updateLootItem(
  input: z.input<typeof update>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = update.safeParse(input);
  if (!p.success) return invalid(p.error);
  const { id, base } = p.data;

  const kind = await readColumn(
    supabase,
    "loot_items",
    id,
    "kind",
    lootKindSchema,
  );
  if (kind === null) return fail("Not found (or not allowed).");
  if (kind !== base.kind) {
    const rows = await readTranslations(supabase, "loot", id, "how");
    const misfits = rows.filter((r) =>
      lootHowIssue(base.kind, typeof r.how === "string" ? r.how : null),
    );
    if (misfits.length > 0) {
      const locales = misfits.map((r) => String(r.locale)).join(", ");
      return fail(
        `Update "How to find" in ${locales} first: curios need it, ` +
          "results must not have it.",
        { "base.kind": "Translations do not fit this kind yet." },
      );
    }
  }
  const row = await toRow(supabase, base);
  if (!row.ok) return row;
  return ops.updateRow(supabase, "loot", id, row.data);
}

export async function deleteLootItem(
  input: z.input<typeof idInput>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = idInput.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.deleteRow(supabase, "loot", p.data.id);
}

export async function reorderLootItems(
  input: z.input<typeof reorderInput>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = reorderInput.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.reorder(supabase, "loot", p.data.ids);
}

/** Checked against the item's stored kind (the `how` rule). */
export async function saveLootItemTranslation(
  input: z.input<typeof translation>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = translation.safeParse(input);
  if (!p.success) return invalid(p.error);
  const { id, locale } = p.data;

  const kind = await readColumn(
    supabase,
    "loot_items",
    id,
    "kind",
    lootKindSchema,
  );
  if (kind === null) return fail("Not found (or not allowed).");
  const t = lootTranslationForm(kind).safeParse(p.data.translation);
  if (!t.success) return invalid(t.error, "translation");
  return ops.saveTranslation(supabase, "loot", id, locale, t.data);
}

export async function deleteLootItemTranslation(
  input: z.input<typeof translationRef>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = translationRef.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.removeTranslation(supabase, "loot", p.data.id, p.data.locale);
}
