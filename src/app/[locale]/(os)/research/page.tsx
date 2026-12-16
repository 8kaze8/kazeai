import type { Metadata } from "next";
import { samePathEverywhere } from "@/lib/seo/pageMeta";
import { getBlock } from "@/server/data";
import { SectionJsonLd } from "@/server/seo/PageJsonLd";
import { pageLocale } from "../locale";
import { routeMeta } from "../meta";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/research">): Promise<Metadata> {
  const locale = await pageLocale(params);
  const lab = await getBlock(locale, "lab.copy");
  return routeMeta(locale, {
    paths: samePathEverywhere("/research"),
    title: lab.heading,
    description: lab.lead,
  });
}

/**
 * The Research Lab floor with no window open. The pile (one real link per
 * post) and this page's h1 are part of the shell (features/research).
 * TODO(P7): the Lab's filters and wall are built there, not here.
 */
export default async function ResearchPage({
  params,
}: PageProps<"/[locale]/research">) {
  return <SectionJsonLd locale={await pageLocale(params)} path="/research" />;
}
