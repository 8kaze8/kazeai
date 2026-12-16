/**
 * Builds the complete seed bundle: English from the prototype (en.ts) with
 * the later copy edits (edits.ts), plus the hand-written Turkish (tr.ts),
 * validated against src/content.
 */
import { BLOCK_KEYS } from "@/content/blocks";
import { seedBundleSchema, type SeedBundle } from "@/content/seed";
import { withAddedLoot, withAddedQuests } from "./added/merge";
import { withAddedPosts } from "./added/posts";
import { CASPER_BLOCKS } from "./added/casper";
import { ADDED_BLOCKS } from "./added/shout";
import { applyEdits, EN_EDITS } from "./edits";
import { applyRewrites } from "./rewrites";
import { buildEnglish } from "./en";
import { loadPrototype, type Kos } from "./sandbox";
import { POST_SEO, QUEST_SEO, withSeo } from "./seo";
import { tr } from "./tr";
import { verifyEnglish, type Mismatch } from "./verify";

type WithTranslations = { key: string; translations: Record<string, unknown> };

function mergeRows<T extends WithTranslations>(
  entity: string,
  rows: T[],
  extra: Record<string, unknown>,
): T[] {
  const known = new Set(rows.map((r) => r.key));
  for (const k of Object.keys(extra)) {
    if (!known.has(k))
      throw new Error(`tr.${entity}.${k}: no such ${entity} in the prototype`);
  }
  return rows.map((r) => {
    const t = extra[r.key];
    return t === undefined
      ? r
      : { ...r, translations: { ...r.translations, tr: t } };
  });
}

export function renderedViews(kos: Kos): string[] {
  const views = kos.views as Record<string, { html: () => string }>;
  return Object.values(views).map((v) => v.html());
}

export function buildSeed(): {
  bundle: SeedBundle;
  mismatches: Mismatch[];
} {
  const kos = loadPrototype();
  const en = buildEnglish(kos);
  const mismatches = verifyEnglish(en, renderedViews(kos));
  applyEdits(en, EN_EDITS);
  applyRewrites(en);

  for (const k of Object.keys(tr.blocks)) {
    if (!(BLOCK_KEYS as string[]).includes(k))
      throw new Error(`tr.blocks.${k}: unknown block`);
  }
  const merged = {
    profile: {
      ...en.profile,
      translations: {
        ...en.profile.translations,
        ...(tr.profile ? { tr: tr.profile } : {}),
      },
    },
    links: mergeRows("links", en.links, tr.links),
    quests: withAddedQuests(
      withSeo("quests", mergeRows("quests", en.quests, tr.quests), QUEST_SEO),
    ),
    loot: withAddedLoot(mergeRows("loot", en.loot, tr.loot)),
    timeline: mergeRows("timeline", en.timeline, tr.timeline),
    skills: mergeRows("skills", en.skills, tr.skills),
    posts: withAddedPosts(
      withSeo("posts", mergeRows("posts", en.posts, tr.posts), POST_SEO),
    ),
    blocks: {
      ...Object.fromEntries(
        Object.entries(en.blocks).map(([k, v]) => [
          k,
          {
            ...v,
            ...(k in tr.blocks
              ? { tr: tr.blocks[k as keyof typeof tr.blocks] }
              : {}),
          },
        ]),
      ),
      ...ADDED_BLOCKS,
      ...CASPER_BLOCKS,
    },
  };
  return { bundle: seedBundleSchema.parse(merged), mismatches };
}
