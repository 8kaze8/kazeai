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
import { stampPublishedAt } from "./lib/publish";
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
  // A new name: the current PDF is copied there first, so /cv.pdf never
  // points at a missing file (the old one stays; Media can delete it).
  const { data: current } = await supabase
    .from("site_profile")
    .select("cv_path")
    .eq("id", PROFILE_ID);
  const from = z
    .array(z.object({ cv_path: z.string() }))
    .parse(current ?? [])[0]?.cv_path;
  if (from && from !== p.data.cvPath) {
    const copied = await supabase.storage
      .from("documents")
      .copy(from, p.data.cvPath);
    // Already there (a re-upload) or nothing to copy: the path still saves.
    if (copied.error && !/exist|not.?found/i.test(copied.error.message)) {
      return fail("Could not copy the CV to its new name.");
    }
  }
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

/**
 * Every page of a language needs its profile, so a profile translation is
 * always published: a draft (null) or a future time is refused. The admin
 * shows no publish controls for it; "now" is stamped by the server clock.
 */
export async function saveProfileTranslation(
  input: z.input<typeof profileTranslationInput>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = profileTranslationInput.safeParse(input);
  if (!p.success) return invalid(p.error);
  const { locale, translation } = p.data;
  const now = Date.now();
  const publishedAt = stampPublishedAt(translation.publishedAt, now);
  if (publishedAt === null || Date.parse(publishedAt) > now) {
    return fail("The profile is always published.", {
      "translation.publishedAt":
        "The profile cannot be a draft or scheduled. Leave it published.",
    });
  }
  const { data, error } = await supabase
    .from("site_profile_translations")
    .upsert(
      {
        ...snakeKeys({ ...translation, publishedAt }),
        profile_id: PROFILE_ID,
        locale,
      },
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
