"use server";

import { z } from "zod";
import {
  postKindIssues,
  postKindSchema,
  postTranslationSchema,
} from "@/content/post";
import { snakeKeys } from "@/features/admin/model/entities";
import {
  fail,
  invalid,
  type ActionResult,
} from "@/features/admin/model/result";
import {
  idInput,
  idSchema,
  postBaseForm,
  postTranslationForm,
  reorderInput,
  translationRef,
  withLocale,
} from "@/features/admin/model/schemas";
import { requireAdmin } from "@/server/auth/admin";
import { readColumn, readTranslations } from "./lib/db";
import * as ops from "./lib/ops";

const create = z.strictObject({ base: postBaseForm });
const update = z.strictObject({ id: idSchema, base: postBaseForm });
const translation = withLocale(postTranslationSchema);

export async function createPost(
  input: z.input<typeof create>,
): Promise<ActionResult<{ id: string }>> {
  const { supabase } = await requireAdmin();
  const p = create.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.createRow(supabase, "posts", snakeKeys(p.data.base));
}

/**
 * A kind change must keep every translation valid: articles have a
 * subtitle, a body and a reading time; samples have none of them.
 */
export async function updatePost(
  input: z.input<typeof update>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = update.safeParse(input);
  if (!p.success) return invalid(p.error);
  const { id, base } = p.data;

  const kind = await readColumn(supabase, "posts", id, "kind", postKindSchema);
  if (kind === null) return fail("Not found (or not allowed).");
  if (kind !== base.kind) {
    const rows = await readTranslations(
      supabase,
      "posts",
      id,
      "subtitle, body_md, reading_minutes",
    );
    const misfits = rows.filter(
      (r) =>
        postKindIssues({
          kind: base.kind,
          subtitle: typeof r.subtitle === "string" ? r.subtitle : null,
          bodyMd: typeof r.body_md === "string" ? r.body_md : null,
          readingMinutes:
            typeof r.reading_minutes === "number" ? r.reading_minutes : null,
        }).length > 0,
    );
    if (misfits.length > 0) {
      const locales = misfits.map((r) => String(r.locale)).join(", ");
      return fail(
        `Update the ${locales} translation first: articles need a ` +
          "subtitle, body and reading time; samples have none.",
        { "base.kind": "Translations do not fit this kind yet." },
      );
    }
  }
  return ops.updateRow(supabase, "posts", id, snakeKeys(base));
}

export async function deletePost(
  input: z.input<typeof idInput>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = idInput.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.deleteRow(supabase, "posts", p.data.id);
}

export async function reorderPosts(
  input: z.input<typeof reorderInput>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = reorderInput.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.reorder(supabase, "posts", p.data.ids);
}

/** Checked against the post's stored kind. */
export async function savePostTranslation(
  input: z.input<typeof translation>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = translation.safeParse(input);
  if (!p.success) return invalid(p.error);
  const { id, locale } = p.data;

  const kind = await readColumn(supabase, "posts", id, "kind", postKindSchema);
  if (kind === null) return fail("Not found (or not allowed).");
  const t = postTranslationForm(kind).safeParse(p.data.translation);
  if (!t.success) return invalid(t.error, "translation");
  return ops.saveTranslation(supabase, "posts", id, locale, t.data);
}

export async function deletePostTranslation(
  input: z.input<typeof translationRef>,
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const p = translationRef.safeParse(input);
  if (!p.success) return invalid(p.error);
  return ops.removeTranslation(supabase, "posts", p.data.id, p.data.locale);
}
