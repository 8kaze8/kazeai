"use server";

import { z } from "zod";
import { snakeKeys } from "@/features/admin/model/entities";
import { invalid, type ActionResult } from "@/features/admin/model/result";
import {
  idInput,
  idSchema,
  linkBaseForm,
  linkTranslationForm,
  reorderInput,
  translationRef,
  withLocale,
} from "@/features/admin/model/schemas";
import { requireAdmin } from "@/server/auth/admin";
import * as ops from "./lib/ops";

const create = z.strictObject({ base: linkBaseForm });
const update = z.strictObject({ id: idSchema, base: linkBaseForm });
const translation = withLocale(linkTranslationForm);

export async function createLink(
  input: z.input<typeof create>,
): Promise<ActionResult<{ id: string }>> {
  const { supabase } = await requireAdmin();
  const p = create.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.createRow(supabase, "links", snakeKeys(p.data.base));
}

export async function updateLink(
  input: z.input<typeof update>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = update.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.updateRow(supabase, "links", p.data.id, snakeKeys(p.data.base));
}

export async function deleteLink(
  input: z.input<typeof idInput>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = idInput.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.deleteRow(supabase, "links", p.data.id);
}

export async function reorderLinks(
  input: z.input<typeof reorderInput>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = reorderInput.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.reorder(supabase, "links", p.data.ids);
}

export async function saveLinkTranslation(
  input: z.input<typeof translation>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = translation.safeParse(input);
  if (!p.success) return invalid(p.error);
  const { id, locale } = p.data;
  return ops.saveTranslation(supabase, "links", id, locale, p.data.translation);
}

export async function deleteLinkTranslation(
  input: z.input<typeof translationRef>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = translationRef.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.removeTranslation(supabase, "links", p.data.id, p.data.locale);
}
