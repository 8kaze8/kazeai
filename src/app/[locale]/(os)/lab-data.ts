import "server-only";
import { getTranslations } from "next-intl/server";
import type { Post } from "@/content/post";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/locales";
import { finishedState, type PileEntry } from "@/features/research/model/pile";
import { getBlock, getPost, getPosts, getPostsMissingIn } from "@/server/data";
import { comparePosts } from "@/server/data/source";

/**
 * The Lab's pile in `locale`: its own posts, plus every post that is
 * published only in other languages (preferring English), in the Lab's
 * order.
 */
export async function loadPile(
  locale: Locale,
  posts?: readonly Post[],
): Promise<PileEntry[]> {
  const [own, missing] = await Promise.all([
    posts ?? getPosts(locale),
    getPostsMissingIn(locale),
  ]);
  const others = await Promise.all(
    missing.map(async (m) => {
      const alt =
        m.alternates.find((a) => a.locale === DEFAULT_LOCALE) ??
        m.alternates[0];
      return alt ? getPost(alt.locale, alt.slug) : null;
    }),
  );
  return [
    ...own.map((post) => ({ post, only: null })),
    ...others.flatMap((post) => (post ? [{ post, only: post.locale }] : [])),
  ].sort((a, b) => comparePosts(a.post, b.post));
}

/** Everything the Lab floor renders (features/research/ui/LabFloor). */
export async function loadLab(locale: Locale, posts?: readonly Post[]) {
  const [pile, copy, t] = await Promise.all([
    loadPile(locale, posts),
    getBlock(locale, "lab.copy"),
    getTranslations({ locale, namespace: "research" }),
  ]);
  const finished = pile.filter((e) => e.post.kind === "article").length;
  return {
    pile,
    copy,
    found: t("found", {
      total: pile.length,
      finished,
      state: finishedState(pile.length, finished),
    }),
    filter: t("filter"),
    onlyIn: { en: t("onlyIn.en"), tr: t("onlyIn.tr") },
  };
}

export type LabData = Awaited<ReturnType<typeof loadLab>>;
