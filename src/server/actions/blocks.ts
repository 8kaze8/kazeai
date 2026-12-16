"use server";

import { z } from "zod";
import { blockSchemas } from "@/content/blocks";
import { DEFAULT_CONTENT_LOCALE } from "@/features/admin/model/entities";
import {
  fail,
  invalid,
  ok,
  type ActionResult,
} from "@/features/admin/model/result";
import { blockInput, blockRef } from "@/features/admin/model/schemas";
import { requireAdmin } from "@/server/auth/admin";
import { dbFail } from "./lib/db";
import { invalidate } from "./lib/invalidate";
import { plan } from "./lib/tags";

/** Validates `data` against the block's own schema, then upserts it. */
export async function saveBlock(
  input: z.input<typeof blockInput>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = blockInput.safeParse(input);
  if (!p.success) return invalid(p.error);
  const { key, locale } = p.data;
  const data = blockSchemas[key].safeParse(p.data.data);
  if (!data.success) return invalid(data.error, "data");

  const { data: rows, error } = await supabase
    .from("content_blocks")
    .upsert({ key, locale, data: data.data }, { onConflict: "key,locale" })
    .select("key");
  if (error) return dbFail(error);
  if (z.array(z.unknown()).parse(rows ?? []).length !== 1) {
    return fail("Not allowed.");
  }
  invalidate(plan.block(key, locale));
  return ok();
}

/**
 * Removes a translation of a block, so that language falls back to English.
 * The English block is required (the site throws without it).
 */
export async function deleteBlock(
  input: z.input<typeof blockRef>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = blockRef.safeParse(input);
  if (!p.success) return invalid(p.error);
  const { key, locale } = p.data;
  if (locale === DEFAULT_CONTENT_LOCALE) {
    return fail("The English block is required and cannot be deleted.");
  }
  const { data, error } = await supabase
    .from("content_blocks")
    .delete()
    .eq("key", key)
    .eq("locale", locale)
    .select("key");
  if (error) return dbFail(error);
  if (z.array(z.unknown()).parse(data ?? []).length !== 1) {
    return fail("Not found (or not allowed).");
  }
  invalidate(plan.block(key, locale));
  return ok();
}
