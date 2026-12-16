import type { Metadata } from "next";
import { samePathEverywhere } from "@/lib/seo/pageMeta";
import { getBlock } from "@/server/data";
import { SectionJsonLd } from "@/server/seo/PageJsonLd";
import { pageLocale } from "../locale";
import { routeMeta } from "../meta";
import { sectionSeo } from "@/server/seo/pages";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/quests">): Promise<Metadata> {
  const locale = await pageLocale(params);
  const chrome = await getBlock(locale, "os.chrome");
  return routeMeta(locale, {
    paths: samePathEverywhere("/quests"),
    title: chrome.nav.quests,
    // the same words as the sitemap, JSON-LD and OG card (server/seo)
    description: (await sectionSeo(locale, "/quests")).description,
  });
}

/**
 * The Dungeon floor with no window open. The rooms (one real link per
 * quest) and this page's h1 are part of the shell.
 */
export default async function QuestsPage({
  params,
}: PageProps<"/[locale]/quests">) {
  return <SectionJsonLd locale={await pageLocale(params)} path="/quests" />;
}
