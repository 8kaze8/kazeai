import type { Metadata } from "next";
import { samePathEverywhere } from "@/lib/seo/pageMeta";
import { getBlock, getTimeline } from "@/server/data";
import { SectionJsonLd } from "@/server/seo/PageJsonLd";
import { Pane } from "@/features/windows/ui/Pane";
import { TimelineWithTalks } from "@/features/windows/ui/Timeline";
import { getTranslations } from "next-intl/server";
import { pageLocale } from "../locale";
import { routeMeta } from "../meta";
import { sectionSeo } from "@/server/seo/pages";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/archives">): Promise<Metadata> {
  const locale = await pageLocale(params);
  const v = await getBlock(locale, "view.archives");
  return routeMeta(locale, {
    paths: samePathEverywhere("/archives"),
    title: v.title,
    // the same words as the sitemap, JSON-LD and OG card (server/seo)
    description: (await sectionSeo(locale, "/archives")).description,
  });
}

/** Timeline archives (content.js `V.archives`, P-VIEW-05). */
export default async function ArchivesPage({
  params,
}: PageProps<"/[locale]/archives">) {
  const locale = await pageLocale(params);
  const [v, entries, fix] = await Promise.all([
    getBlock(locale, "view.archives"),
    getTimeline(locale),
    getTranslations({ locale, namespace: "a11yfix" }),
  ]);
  return (
    <Pane id="archives">
      <SectionJsonLd locale={locale} path="/archives" />
      <h1 tabIndex={-1}>{v.heading}</h1>
      <TimelineWithTalks entries={entries} talks={fix("timeline.talks")} />
    </Pane>
  );
}
