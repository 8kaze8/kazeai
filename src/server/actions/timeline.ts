"use server";

import { z } from "zod";
import { snakeKeys } from "@/features/admin/model/entities";
import { invalid, type ActionResult } from "@/features/admin/model/result";
import {
  idInput,
  idSchema,
  timelineBaseForm,
  timelineTranslationForm,
  reorderInput,
  translationRef,
  withLocale,
} from "@/features/admin/model/schemas";
import { requireAdmin } from "@/server/auth/admin";
import * as ops from "./lib/ops";

const create = z.strictObject({ base: timelineBaseForm });
const update = z.strictObject({ id: idSchema, base: timelineBaseForm });
const translation = withLocale(timelineTranslationForm);

export async function createTimelineEntry(
  input: z.input<typeof create>,
): Promise<ActionResult<{ id: string }>> {
  const { supabase } = await requireAdmin();
  const p = create.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.createRow(supabase, "timeline", snakeKeys(p.data.base));
}

export async function updateTimelineEntry(
  input: z.input<typeof update>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = update.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.updateRow(supabase, "timeline", p.data.id, snakeKeys(p.data.base));
}

export async function deleteTimelineEntry(
  input: z.input<typeof idInput>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = idInput.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.deleteRow(supabase, "timeline", p.data.id);
}

export async function reorderTimelineEntries(
  input: z.input<typeof reorderInput>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = reorderInput.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.reorder(supabase, "timeline", p.data.ids);
}

export async function saveTimelineEntryTranslation(
  input: z.input<typeof translation>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = translation.safeParse(input);
  if (!p.success) return invalid(p.error);
  const { id, locale } = p.data;
  return ops.saveTranslation(
    supabase,
    "timeline",
    id,
    locale,
    p.data.translation,
  );
}

export async function deleteTimelineEntryTranslation(
  input: z.input<typeof translationRef>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = translationRef.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.removeTranslation(supabase, "timeline", p.data.id, p.data.locale);
}
