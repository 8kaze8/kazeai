"use server";

import { z } from "zod";
import { demoContentSchemas, demoKeySchema } from "@/content/demo";
import { snakeKeys } from "@/features/admin/model/entities";
import {
  fail,
  invalid,
  type ActionResult,
} from "@/features/admin/model/result";
import {
  idInput,
  idSchema,
  questBaseForm,
  questTranslationAny,
  reorderInput,
  translationRef,
  withLocale,
} from "@/features/admin/model/schemas";
import { requireAdmin } from "@/server/auth/admin";
import { readColumn, readTranslations } from "./lib/db";
import * as ops from "./lib/ops";

const create = z.strictObject({ base: questBaseForm });
const update = z.strictObject({ id: idSchema, base: questBaseForm });
const translation = withLocale(questTranslationAny);

export async function createQuest(
  input: z.input<typeof create>,
): Promise<ActionResult<{ id: string }>> {
  const { supabase } = await requireAdmin();
  const p = create.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.createRow(supabase, "quests", snakeKeys(p.data.base));
}

/**
 * Changing the demo is allowed only while every existing translation's demo
 * copy also fits the new demo (the public read would reject it otherwise).
 */
export async function updateQuest(
  input: z.input<typeof update>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = update.safeParse(input);
  if (!p.success) return invalid(p.error);
  const { id, base } = p.data;

  const current = await readColumn(
    supabase,
    "quests",
    id,
    "demo_key",
    demoKeySchema,
  );
  if (current === null) return fail("Not found (or not allowed).");
  if (current !== base.demoKey) {
    const rows = await readTranslations(supabase, "quests", id, "demo_content");
    const misfits = rows.filter(
      (r) =>
        !demoContentSchemas[base.demoKey].safeParse(r.demo_content).success,
    );
    if (misfits.length > 0) {
      const locales = misfits.map((r) => String(r.locale)).join(", ");
      return fail(
        `The demo copy in ${locales} does not fit the "${base.demoKey}" ` +
          "demo. Delete those translations first, or keep the demo.",
        { "base.demoKey": "Existing demo copy does not fit this demo." },
      );
    }
  }
  return ops.updateRow(supabase, "quests", id, snakeKeys(base));
}

export async function deleteQuest(
  input: z.input<typeof idInput>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = idInput.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.deleteRow(supabase, "quests", p.data.id);
}

export async function reorderQuests(
  input: z.input<typeof reorderInput>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = reorderInput.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.reorder(supabase, "quests", p.data.ids);
}

/** Demo copy is validated against the quest's stored demo key. */
export async function saveQuestTranslation(
  input: z.input<typeof translation>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = translation.safeParse(input);
  if (!p.success) return invalid(p.error);
  const { id, locale } = p.data;

  const demoKey = await readColumn(
    supabase,
    "quests",
    id,
    "demo_key",
    demoKeySchema,
  );
  if (demoKey === null) return fail("Not found (or not allowed).");
  const demo = demoContentSchemas[demoKey].safeParse(
    p.data.translation.demoContent,
  );
  if (!demo.success) return invalid(demo.error, "translation.demoContent");

  return ops.saveTranslation(supabase, "quests", id, locale, {
    ...p.data.translation,
    demoContent: demo.data,
  });
}

export async function deleteQuestTranslation(
  input: z.input<typeof translationRef>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = translationRef.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.removeTranslation(supabase, "quests", p.data.id, p.data.locale);
}
