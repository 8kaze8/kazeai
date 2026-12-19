import type { Metadata } from "next";
import { Link } from "@/i18n/link";
import { samePathEverywhere } from "@/lib/seo/pageMeta";
import { getBlock, getSkills } from "@/server/data";
import { SectionJsonLd } from "@/server/seo/PageJsonLd";
import { Facts } from "@/features/windows/ui/Facts";
import { Pane } from "@/features/windows/ui/Pane";
import { pageLocale } from "../locale";
import { routeMeta } from "../meta";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/about">): Promise<Metadata> {
  const locale = await pageLocale(params);
  const v = await getBlock(locale, "view.about");
  return routeMeta(locale, {
    paths: samePathEverywhere("/about"),
    title: v.title,
    description: v.lead,
    type: "profile",
    // the full record of Kaze, for agents (same words as the site)
    markdownTwin: "/kaze.md",
  });
}

/** About (content.js `V.about`, P-VIEW-01…04). */
export default async function AboutPage({
  params,
}: PageProps<"/[locale]/about">) {
  const locale = await pageLocale(params);
  const [v, skills] = await Promise.all([
    getBlock(locale, "view.about"),
    getSkills(locale),
  ]);
  return (
    <Pane id="about">
      <SectionJsonLd locale={locale} path="/about" />
      <h1 tabIndex={-1}>{v.heading}</h1>
      <p className="lead">{v.lead}</p>
      <p className="quote">{v.quote}</p>
      <h2 className="h3">{v.classes.heading}</h2>
      <Facts items={v.classes.items} />
      <h2 className="h3">{v.inventoryHeading}</h2>
      <ul className="inv">
        {skills.map((s) => (
          <li key={s.key}>{s.name}</li>
        ))}
      </ul>
      <div className="row">
        <Link className="btn main" href="/contact">
          {v.contact}
        </Link>
        <Link className="btn" href="/archives">
          {v.timeline}
        </Link>
      </div>
    </Pane>
  );
}
