import type { Metadata } from "next";
import { Link } from "@/i18n/link";
import { samePathEverywhere } from "@/lib/seo/pageMeta";
import { getBlock, getLinks, getTimeline } from "@/server/data";
import { SectionJsonLd } from "@/server/seo/PageJsonLd";
import { PrintButton } from "@/features/windows/ui/buttons";
import { Facts } from "@/features/windows/ui/Facts";
import { Pane } from "@/features/windows/ui/Pane";
import { TimelineWithTalks } from "@/features/windows/ui/Timeline";
import { getTranslations } from "next-intl/server";
import { pageLocale } from "../locale";
import { routeMeta } from "../meta";
import { requireProfile } from "../shell-data";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/cv">): Promise<Metadata> {
  const locale = await pageLocale(params);
  const [v, profile] = await Promise.all([
    getBlock(locale, "view.cv"),
    requireProfile(locale),
  ]);
  return routeMeta(locale, {
    paths: samePathEverywhere("/cv"),
    title: v.title,
    description: `${profile.name}. ${profile.role}. ${profile.tagline}`,
    type: "profile",
    // the full record of Kaze, for agents (same words as the site)
    markdownTwin: "/kaze.md",
  });
}

/** Curriculum vitae (content.js `V.cv`, P-VIEW-06…09). Printable. */
export default async function CvPage({ params }: PageProps<"/[locale]/cv">) {
  const locale = await pageLocale(params);
  const [v, profile, links, entries, fix] = await Promise.all([
    getBlock(locale, "view.cv"),
    requireProfile(locale),
    getLinks(locale),
    getTimeline(locale),
    getTranslations({ locale, namespace: "a11yfix" }),
  ]);
  const reach = links
    .filter((l) => l.kind !== "document")
    .map((l) => l.text)
    .join(" · ");
  return (
    <Pane id="cv">
      <SectionJsonLd locale={locale} path="/cv" />
      <h1 tabIndex={-1}>{profile.name}</h1>
      <p className="lead">{profile.role}</p>
      <p className="meta">{profile.tagline}</p>
      <div className="row noprint">
        <a className="btn main" href="/cv.pdf">
          {v.download}
        </a>
        <PrintButton label={v.print} />
        <Link className="btn" href="/contact">
          {v.contact}
        </Link>
      </div>
      <p className="meta cvlinks">{reach}</p>
      <h2 className="h3">{v.experience}</h2>
      <TimelineWithTalks entries={entries} talks={fix("timeline.talks")} />
      <h2 className="h3">{v.results.heading}</h2>
      <Facts items={v.results.items} />
      <h2 className="h3">{v.projects.heading}</h2>
      <Facts items={v.projects.items} />
    </Pane>
  );
}
