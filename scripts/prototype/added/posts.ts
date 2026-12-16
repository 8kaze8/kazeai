/**
 * Research Lab articles written after the prototype (December 2026), one
 * markdown file per language in `content/blog/`: `<key>.md` (English) and
 * `<key>.tr.md` (Turkish). They are published on their date. Once real
 * posts exist they replace the prototype's pile: its "Draft, sample entry"
 * placeholders and its unpublished first post are removed (Kaze, 2026-12-16;
 * the draft's markdown stays in docs/v2/blog/).
 */
import { readdirSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { frontMatter } from "../en";

const DIR = path.resolve(import.meta.dirname, "../../../content/blog");

const str = z.string().min(1);
const metaSchema = z.strictObject({
  key: str,
  slug: str,
  title: str,
  subtitle: str,
  date: z.iso.date(),
  category: str,
  tags: z.array(str),
  read_time: str.regex(/^\d+ min$/),
  seo_title: str.max(60),
  seo_description: str.max(160),
});

function read(file: string) {
  const { meta, body } = frontMatter(path.join(DIR, file));
  const m = metaSchema.parse(meta);
  return {
    key: m.key,
    date: m.date,
    translation: {
      slug: m.slug,
      title: m.title,
      subtitle: m.subtitle,
      category: m.category,
      tags: m.tags,
      bodyMd: body,
      readingMinutes: Number.parseInt(m.read_time, 10),
      seoTitle: m.seo_title,
      seoDescription: m.seo_description,
      publishedAt: `${m.date}T09:00:00Z`,
    },
  };
}

type Row = { key: string; kind: string } & Record<string, unknown>;

export function withAddedPosts<P extends Row>(posts: P[]): P[] {
  const files = readdirSync(DIR)
    .filter((f) => f.endsWith(".md"))
    .sort();
  const en = files.filter((f) => !f.endsWith(".tr.md")).map(read);
  const tr = new Map(
    files
      .filter((f) => f.endsWith(".tr.md"))
      .map((f) => {
        const p = read(f);
        return [p.key, p] as const;
      }),
  );
  if (tr.size !== en.length)
    throw new Error("content/blog: every post needs both .md and .tr.md");
  const added = en
    .sort((a, b) => b.date.localeCompare(a.date) || a.key.localeCompare(b.key))
    .map((p, i) => {
      const t = tr.get(p.key);
      if (!t || t.date !== p.date)
        throw new Error(
          `content/blog/${p.key}: Turkish file missing or dated differently`,
        );
      return {
        key: p.key,
        kind: "article",
        status: "published",
        sortOrder: 10 + i,
        dated: p.date,
        coverPath: null,
        translations: { en: p.translation, tr: t.translation },
      };
    }) as unknown as P[];
  return added.length ? added : posts;
}
