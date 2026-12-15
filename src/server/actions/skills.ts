"use server";

import { z } from "zod";
import { snakeKeys } from "@/features/admin/model/entities";
import { invalid, type ActionResult } from "@/features/admin/model/result";
import {
  idInput,
  idSchema,
  skillBaseForm,
  skillTranslationForm,
  reorderInput,
  translationRef,
  withLocale,
} from "@/features/admin/model/schemas";
import { requireAdmin } from "@/server/auth/admin";
import * as ops from "./lib/ops";

const create = z.strictObject({ base: skillBaseForm });
const update = z.strictObject({ id: idSchema, base: skillBaseForm });
const translation = withLocale(skillTranslationForm);

export async function createSkill(
  input: z.input<typeof create>,
): Promise<ActionResult<{ id: string }>> {
  const { supabase } = await requireAdmin();
  const p = create.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.createRow(supabase, "skills", snakeKeys(p.data.base));
}

export async function updateSkill(
  input: z.input<typeof update>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = update.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.updateRow(supabase, "skills", p.data.id, snakeKeys(p.data.base));
}

export async function deleteSkill(
  input: z.input<typeof idInput>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = idInput.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.deleteRow(supabase, "skills", p.data.id);
}

export async function reorderSkills(
  input: z.input<typeof reorderInput>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = reorderInput.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.reorder(supabase, "skills", p.data.ids);
}

export async function saveSkillTranslation(
  input: z.input<typeof translation>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = translation.safeParse(input);
  if (!p.success) return invalid(p.error);
  const { id, locale } = p.data;
  return ops.saveTranslation(
    supabase,
    "skills",
    id,
    locale,
    p.data.translation,
  );
}

export async function deleteSkillTranslation(
  input: z.input<typeof translationRef>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = translationRef.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.removeTranslation(supabase, "skills", p.data.id, p.data.locale);
}
