import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { ContentLocale } from "@/content/common";
import { postBaseSchema, postTranslationSchema } from "@/content/post";
import type { PostSeed } from "@/content/seed";

/**
 * Unfinished posts in `content/drafts/<key>.<locale>.md`, for reading them in
 * the real site with `CONTENT_PREVIEW_DRAFTS=1` (refused in production).
 * They never reach `supabase/seed`: to publish, a post moves to
 * `content/blog/` with both languages, where the bilingual rule applies.
 */
const FILE = /^([a-z0-9-]+)\.(en|tr)\.md$/;
const FRONT_MATTER = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;

export function parseDraft(file: string, source: string): PostSeed {
  const name = FILE.exec(file);
  const parts = FRONT_MATTER.exec(source);
  if (!name || !parts) throw new Error(`content/drafts/${file}: not a draft`);
  const meta: Record<string, string> = {};
  for (const line of (parts[1] ?? "").split("\n")) {
    const i = line.indexOf(":");
    if (i > 0)
      meta[line.slice(0, i)] = line
        .slice(i + 1)
        .trim()
        .replace(/^"(.*)"$/, "$1");
  }
  const translation = postTranslationSchema.parse({
    slug: meta.slug,
    title: meta.title,
    subtitle: meta.subtitle,
    category: meta.category,
    tags: JSON.parse(meta.tags ?? "[]") as unknown,
    bodyMd: (parts[2] ?? "").trim(),
    readingMinutes: Number.parseInt(meta.read_time ?? "", 10),
    seoTitle: meta.seo_title,
    seoDescription: meta.seo_description,
    publishedAt: null,
  });
  return {
    ...postBaseSchema.parse({
      key: name[1],
      kind: "article",
      status: "draft",
      sortOrder: 0,
      dated: meta.date,
      coverPath: null,
    }),
    translations: { [name[2] as ContentLocale]: translation },
  };
}

export async function loadLocalDrafts(): Promise<PostSeed[]> {
  const dir = path.join(process.cwd(), "content/drafts");
  const files = await readdir(dir).catch(() => []);
  const drafts = await Promise.all(
    files
      .filter((f) => FILE.test(f))
      .map(async (f) =>
        parseDraft(f, await readFile(path.join(dir, f), "utf8")),
      ),
  );
  return mergeDrafts(drafts);
}

/** One post per key: a draft's two languages are two files. */
export function mergeDrafts(drafts: PostSeed[]): PostSeed[] {
  const byKey = new Map<string, PostSeed>();
  for (const d of drafts) {
    const same = byKey.get(d.key);
    byKey.set(
      d.key,
      same
        ? { ...same, translations: { ...same.translations, ...d.translations } }
        : d,
    );
  }
  return [...byKey.values()];
}
