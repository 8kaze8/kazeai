import type { Metadata } from "next";
import { samePathEverywhere } from "@/lib/seo/pageMeta";
import { SectionJsonLd } from "@/server/seo/PageJsonLd";
import { pageLocale } from "./locale";
import { routeMeta } from "./meta";
import { requireProfile } from "./shell-data";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]">): Promise<Metadata> {
  const locale = await pageLocale(params);
  const profile = await requireProfile(locale);
  return routeMeta(locale, {
    paths: samePathEverywhere("/"),
    absoluteTitle: profile.seoTitle ?? profile.name,
    // the full record of Kaze, for agents (same words as the site)
    markdownTwin: "/kaze.md",
  });
}

/** The Desk with no window open. Its h1 is the motto, in the shell. */
export default async function DeskPage({ params }: PageProps<"/[locale]">) {
  return <SectionJsonLd locale={await pageLocale(params)} path="/" />;
}
