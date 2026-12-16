"use server";

import { z } from "zod";
import { contentTags } from "@/server/data/tags";
import { snakeKeys } from "@/features/admin/model/entities";
import {
  fail,
  invalid,
  ok,
  type ActionResult,
} from "@/features/admin/model/result";
import {
  profileBaseInput,
  profileTranslationInput,
} from "@/features/admin/model/schemas";
import { requireAdmin } from "@/server/auth/admin";
import { dbFail } from "./lib/db";
import { invalidate } from "./lib/invalidate";
import { plan } from "./lib/tags";

/** `site_profile` is a singleton row with id 1. */
const PROFILE_ID = 1;

export async function saveProfileBase(
  input: z.input<typeof profileBaseInput>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = profileBaseInput.safeParse(input);
  if (!p.success) return invalid(p.error, "base");
  const { data, error } = await supabase
    .from("site_profile")
    .update({ cv_path: p.data.cvPath })
    .eq("id", PROFILE_ID)
    .select("id");
  if (error) return dbFail(error);
  if (z.array(z.unknown()).parse(data ?? []).length !== 1) {
    return fail("Not found (or not allowed).");
  }
  invalidate([contentTags.entity("profile")]);
  return ok();
}

export async function saveProfileTranslation(
  input: z.input<typeof profileTranslationInput>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = profileTranslationInput.safeParse(input);
  if (!p.success) return invalid(p.error);
  const { locale, translation } = p.data;
  const { data, error } = await supabase
    .from("site_profile_translations")
    .upsert(
      { ...snakeKeys(translation), profile_id: PROFILE_ID, locale },
      { onConflict: "profile_id,locale" },
    )
    .select("profile_id");
  if (error) return dbFail(error);
  if (z.array(z.unknown()).parse(data ?? []).length !== 1) {
    return fail("Not allowed.");
  }
  invalidate(plan.translation("profile", locale));
  return ok();
}
