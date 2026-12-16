"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  fail,
  invalid,
  ok,
  type ActionResult,
} from "@/features/admin/model/result";
import {
  cvUploadInput,
  mediaObjectName,
  mediaPathInput,
  mediaUploadInput,
} from "@/features/admin/model/schemas";
import { requireAdmin } from "@/server/auth/admin";

/*
 * Uploads go from the browser straight to Supabase Storage with a signed
 * upload URL minted here: file bodies never pass through a Server Action
 * (1 MB action limit; ~4.5 MB function body limit on Vercel). Minting the
 * URL is an authenticated Storage call, so the bucket's `is_admin()`
 * policies are checked too. Bucket size/type limits apply on upload.
 *
 * No cache tags change: no cached content read lists the buckets, and the
 * CV keeps its path (`site_profile.cv_path`).
 */

export type UploadTarget = { signedUrl: string; path: string };

export async function createMediaUpload(
  input: z.input<typeof mediaUploadInput>,
): Promise<ActionResult<UploadTarget>> {
  const { supabase } = await requireAdmin();
  const p = mediaUploadInput.safeParse(input);
  if (!p.success) return invalid(p.error);
  const path = mediaObjectName(
    p.data.fileName,
    p.data.contentType,
    randomUUID(),
  );
  const { data, error } = await supabase.storage
    .from("media")
    .createSignedUploadUrl(path);
  if (error || !data) {
    return fail(`Storage refused the upload: ${error?.message ?? "no URL"}`);
  }
  return ok({ signedUrl: data.signedUrl, path: data.path });
}

/** Refuses to delete an image a post still uses as its cover. */
export async function deleteMedia(
  input: z.input<typeof mediaPathInput>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = mediaPathInput.safeParse(input);
  if (!p.success) return invalid(p.error);
  const { path } = p.data;

  const { data: users, error: usersError } = await supabase
    .from("posts")
    .select("key")
    .eq("cover_path", path);
  if (usersError) return fail(`Database error: ${usersError.message}`);
  const keys = z
    .array(z.object({ key: z.string() }))
    .parse(users ?? [])
    .map((r) => r.key);
  if (keys.length > 0) {
    return fail(`Used as the cover of: ${keys.join(", ")}. Change that first.`);
  }

  const { data, error } = await supabase.storage.from("media").remove([path]);
  if (error) return fail(`Storage error: ${error.message}`);
  return (data ?? []).length === 1 ? ok() : fail("Not found (or not allowed).");
}

/** Replaces the CV at `site_profile.cv_path` in the `documents` bucket. */
export async function createCvUpload(
  input: z.input<typeof cvUploadInput>,
): Promise<ActionResult<UploadTarget>> {
  const { supabase } = await requireAdmin();
  const p = cvUploadInput.safeParse(input);
  if (!p.success) return invalid(p.error);

  const { data: profile, error: profileError } = await supabase
    .from("site_profile")
    .select("cv_path")
    .eq("id", 1);
  if (profileError) return fail(`Database error: ${profileError.message}`);
  const cvPath = z
    .array(z.object({ cv_path: z.string() }))
    .parse(profile ?? [])[0]?.cv_path;
  if (!cvPath) return fail("The profile row is missing.");

  const { data, error } = await supabase.storage
    .from("documents")
    .createSignedUploadUrl(cvPath, { upsert: true });
  if (error || !data) {
    return fail(`Storage refused the upload: ${error?.message ?? "no URL"}`);
  }
  return ok({ signedUrl: data.signedUrl, path: data.path });
}
