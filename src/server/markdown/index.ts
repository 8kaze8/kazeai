import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { ReactNode } from "react";
import type { Block } from "@/content/blocks";
import type { ContentLocale } from "@/content/common";
import { readingMinutes } from "@/features/research/model/reading";
import { questComponents } from "@/features/quests/ui/body";
import { siteComponents } from "@/features/research/ui/prose/components";
import { env } from "@/lib/env";
import { tagsFor } from "@/server/data/tags";
import {
  storageImagePrefix,
  type ProseLabels,
  type ProseOrigin,
  type TocEntry,
} from "./enhance";
import { processMarkdown } from "./pipeline";
import {
  toReact,
  type DirectiveComponents,
  type ProseComponents,
} from "./render";

/*
 * The markdown pipeline's public surface (server only):
 *   renderPostBody   a post's body for the reading view, cached per post;
 *   renderQuestBody  a quest's body for its window, cached per quest;
 *   renderMarkdown   any text, uncached (the admin preview).
 * Both run the same pipeline (./pipeline.ts) and return React elements.
 */

export type {
  DirectiveComponents,
  ProseComponents,
  ProseLabels,
  ProseOrigin,
  TocEntry,
};

export interface RenderedMarkdown {
  body: ReactNode;
  /** One entry per `##` chapter. */
  toc: TocEntry[];
  words: number;
  /** Estimated reading time (the post's own `readingMinutes` wins). */
  minutes: number;
}

/** The directive labels, from the Lab's copy block. */
export function proseLabels(lab: Block<"lab.copy">): ProseLabels {
  return {
    run: lab.run,
    coat: lab.coat,
    chart: {
      label: lab.bars.label,
      table: lab.bars.table,
      bars: lab.bars.bars,
      caption: lab.bars.caption,
    },
  };
}

export async function renderMarkdown(
  source: string,
  o: {
    locale: ContentLocale;
    labels: ProseLabels;
    components: ProseComponents;
    origin?: ProseOrigin;
  },
): Promise<RenderedMarkdown> {
  const { tree, toc, words } = await processMarkdown(source, {
    ...o,
    images: [storageImagePrefix(env.NEXT_PUBLIC_SUPABASE_URL)],
  });
  return {
    body: toReact(tree, o.components),
    toc,
    words,
    minutes: readingMinutes(words),
  };
}

/**
 * A post body, rendered once and kept until the post (or its language) is
 * edited: tagged like `getPost` (`posts:<locale>:<slug>` and up), so the
 * admin's `updateTag` after a save refreshes it with the post.
 */
export async function renderPostBody(
  locale: ContentLocale,
  slug: string,
  source: string,
  labels: ProseLabels,
  origin: ProseOrigin,
): Promise<RenderedMarkdown> {
  "use cache";
  cacheLife("max");
  cacheTag(...tagsFor("posts", locale, slug));
  return renderMarkdown(source, {
    locale,
    labels,
    origin,
    components: siteComponents,
  });
}

/**
 * A quest body, rendered once and kept until the quest (or its language) is
 * edited: tagged like `getQuest` (`quests:<locale>:<slug>` and up).
 * Paragraphs are the window's leads; the quest window has no contents list.
 */
export async function renderQuestBody(
  locale: ContentLocale,
  slug: string,
  source: string,
  labels: ProseLabels,
  origin: ProseOrigin,
): Promise<ReactNode> {
  "use cache";
  cacheLife("max");
  cacheTag(...tagsFor("quests", locale, slug));
  const { body } = await renderMarkdown(source, {
    locale,
    labels,
    origin,
    components: questComponents,
  });
  return body;
}
