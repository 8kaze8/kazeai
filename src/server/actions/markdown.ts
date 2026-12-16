"use server";

import type { ReactNode } from "react";
import { z } from "zod";
import { localeSchema } from "@/content/common";
import { previewComponents } from "@/features/admin/ui/markdown/previewComponents";
import { requireAdmin } from "@/server/auth/admin";
import { getBlock } from "@/server/data";
import { proseLabels, renderMarkdown } from "@/server/markdown";

const input = z.strictObject({
  source: z.string().max(200_000),
  locale: localeSchema,
});

export type PreviewResult =
  | {
      ok: true;
      body: ReactNode;
      words: number;
      /** Estimated reading time (words / 200). */
      minutes: number;
      chapters: number;
    }
  | { ok: false; error: string };

/**
 * The admin's markdown preview: the site's own pipeline (sanitizer,
 * directives, code colours), rendered on the server. Admins only.
 */
export async function previewMarkdown(
  raw: z.input<typeof input>,
): Promise<PreviewResult> {
  await requireAdmin();
  const p = input.safeParse(raw);
  if (!p.success) return { ok: false, error: "Nothing to preview." };
  const { source, locale } = p.data;
  const lab = await getBlock(locale, "lab.copy");
  const r = await renderMarkdown(source, {
    locale,
    labels: proseLabels(lab),
    components: previewComponents,
  });
  return {
    ok: true,
    body: r.body,
    words: r.words,
    minutes: r.minutes,
    chapters: r.toc.length,
  };
}
