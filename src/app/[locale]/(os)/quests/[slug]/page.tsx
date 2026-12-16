import type { Metadata } from "next";
import { Link } from "@/i18n/link";
import { pathsFromAlternates } from "@/lib/seo/pageMeta";
import { getAlternates, getBlock, getQuest, getQuests } from "@/server/data";
import { proseLabels, renderQuestBody } from "@/server/markdown";
import { QuestJsonLd } from "@/server/seo/PageJsonLd";
import { Facts } from "@/features/windows/ui/Facts";
import { NotFoundWindow } from "@/features/windows/ui/NotFoundWindow";
import { Pane } from "@/features/windows/ui/Pane";
import { BonusDie } from "@/features/quests/ui/BonusDie";
import { QuestDemo } from "@/features/quests/ui/QuestDemo";
import { RelatedRow, type RelatedItem } from "@/features/quests/ui/RelatedRow";
import { isAppId } from "@/features/windows/model/views";
import type { ViewLink } from "@/content/common";
import type { Locale } from "@/i18n/locales";
import { pageLocale } from "../../locale";
import { routeMeta } from "../../meta";
import { questHref } from "../../shell-data";

/**
 * An unknown slug must render completely before the response starts (that
 * is what makes its 404 real), so navigating to one is allowed to block.
 * Known slugs are prerendered and stay instant.
 */
export const instant = false;

const notFoundMeta: Metadata = { title: "404", robots: { index: false } };

/**
 * Every published quest in this language is built ahead of time. Any other
 * slug renders (and is stored) on its first request; with the layout's
 * `ensureStatic = "navigation"` that render finishes before the response
 * starts, so an unknown slug gets a real 404 with the 404 window
 * server-rendered (see NotFoundWindow for why it is not a bare notFound()).
 */
export async function generateStaticParams({
  params,
}: {
  params: { locale: string };
}) {
  const quests = await getQuests(params.locale === "tr" ? "tr" : "en");
  return quests.map((q) => ({ slug: q.slug }));
}

async function load(params: PageProps<"/[locale]/quests/[slug]">["params"]) {
  const locale = await pageLocale(params);
  const { slug } = await params;
  return { locale, quest: await getQuest(locale, slug) };
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/quests/[slug]">): Promise<Metadata> {
  const { locale, quest } = await load(params);
  if (!quest) return notFoundMeta;
  const alternates = await getAlternates("quest", quest.key);
  return routeMeta(locale, {
    paths: pathsFromAlternates("/quests", alternates),
    title: quest.seoTitle ?? quest.name,
    description: quest.seoDescription ?? quest.summary,
    type: "article",
    markdownTwin: true,
  });
}

/** Where a demo's "related" buttons go: an app window, a quest by key, or
 *  a window route (`about`, `cv`, …). */
async function relatedItems(
  locale: Locale,
  links: readonly ViewLink[],
): Promise<RelatedItem[]> {
  if (!links.length) return [];
  const quests = await getQuests(locale);
  return links.map((l): RelatedItem => {
    if (isAppId(l.target)) return { label: l.label, app: l.target };
    const q = quests.find((x) => x.key === l.target);
    return { label: l.label, href: q ? `/quests/${q.slug}` : `/${l.target}` };
  });
}

/** A quest window (quests2.js `head` … `roll`, P-Q-06/07). */
export default async function QuestPage({
  params,
}: PageProps<"/[locale]/quests/[slug]">) {
  const { locale, quest } = await load(params);
  if (!quest) return <NotFoundWindow locale={locale} />;
  const [shell, dice, lab, related] = await Promise.all([
    getBlock(locale, "quests.shell"),
    getBlock(locale, "dice.notes"),
    getBlock(locale, "lab.copy"),
    relatedItems(
      locale,
      quest.demo.demoKey === "forge" ? quest.demo.content.related : [],
    ),
  ]);
  const body = await renderQuestBody(
    locale,
    quest.slug,
    quest.bodyMd,
    proseLabels(lab),
    { href: questHref(quest), title: quest.name },
  );
  return (
    <Pane id={quest.key}>
      <QuestJsonLd locale={locale} quest={quest} />
      <Link className="back noprint" href="/quests">
        {shell.back}
      </Link>
      <h1 tabIndex={-1}>{quest.name}</h1>
      <p className="meta">{quest.location}</p>
      {body}
      <QuestDemo demo={quest.demo} />
      {quest.facts ? (
        <>
          <h2 className="h3">{quest.facts.heading}</h2>
          <Facts items={quest.facts.items} />
        </>
      ) : null}
      <RelatedRow items={related} />
      {quest.builtWith ? (
        <>
          <h2 className="h3">{quest.builtWith.heading}</h2>
          <ul className="inv">
            {quest.builtWith.items.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </>
      ) : null}
      <BonusDie copy={dice} />
    </Pane>
  );
}
