import type { Metadata } from "next";
import { Link } from "@/i18n/link";
import { isExternalUrl } from "@/content/link";
import { samePathEverywhere } from "@/lib/seo/pageMeta";
import { getBlock, getLinks } from "@/server/data";
import { SectionJsonLd } from "@/server/seo/PageJsonLd";
import { PixelIcon } from "@/features/os/ui/PixelIcon";
import { Pane } from "@/features/windows/ui/Pane";
import { pageLocale } from "../locale";
import { routeMeta } from "../meta";
import { sectionSeo } from "@/server/seo/pages";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const locale = await pageLocale(params);
  const v = await getBlock(locale, "view.contact");
  return routeMeta(locale, {
    paths: samePathEverywhere("/contact"),
    title: v.title,
    // the same words as the sitemap, JSON-LD and OG card (server/seo)
    description: (await sectionSeo(locale, "/contact")).description,
  });
}

/** Contact (content.js `V.contact`, P-VIEW-10). */
export default async function ContactPage({
  params,
}: PageProps<"/[locale]/contact">) {
  const locale = await pageLocale(params);
  const [v, links] = await Promise.all([
    getBlock(locale, "view.contact"),
    getLinks(locale),
  ]);
  return (
    <Pane id="contact">
      <SectionJsonLd locale={locale} path="/contact" />
      <h1 tabIndex={-1}>{v.heading}</h1>
      <p className="lead">{v.lead}</p>
      <div className="reach">
        {links.map((l) => (
          <a
            key={l.key}
            href={l.url}
            {...(isExternalUrl(l.url)
              ? { target: "_blank", rel: "noopener" }
              : null)}
          >
            <PixelIcon name={l.icon} />
            <span>
              <b>{l.label}</b>
              <small>{l.text}</small>
            </span>
          </a>
        ))}
      </div>
      <div className="row">
        <Link className="btn" href="/cv">
          {v.readCv}
        </Link>
      </div>
    </Pane>
  );
}
