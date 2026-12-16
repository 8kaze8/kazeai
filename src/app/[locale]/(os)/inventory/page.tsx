import type { Metadata } from "next";
import { samePathEverywhere } from "@/lib/seo/pageMeta";
import { getBlock } from "@/server/data";
import { SectionJsonLd } from "@/server/seo/PageJsonLd";
import { Inventory } from "@/features/loot/ui/Inventory";
import { Pane } from "@/features/windows/ui/Pane";
import { pageLocale } from "../locale";
import { routeMeta } from "../meta";
import { sectionSeo } from "@/server/seo/pages";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/inventory">): Promise<Metadata> {
  const locale = await pageLocale(params);
  const c = await getBlock(locale, "loot.copy");
  return routeMeta(locale, {
    paths: samePathEverywhere("/inventory"),
    title: c.title,
    // the same words as the sitemap, JSON-LD and OG card (server/seo)
    description: (await sectionSeo(locale, "/inventory")).description,
  });
}

/** The Loot window (P-LOOT-06…09). Its state lives in the browser. */
export default async function InventoryPage({
  params,
}: PageProps<"/[locale]/inventory">) {
  const locale = await pageLocale(params);
  return (
    <Pane id="inventory">
      <SectionJsonLd locale={locale} path="/inventory" />
      <Inventory />
    </Pane>
  );
}
