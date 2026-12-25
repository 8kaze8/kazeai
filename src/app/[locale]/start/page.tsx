import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { fill } from "@/content/fill";
import type { TourStop } from "@/content/blocks/tour";
import { PrefsLink } from "@/features/analytics/ui/ConsentProvider";
import { Link } from "@/i18n/link";
import { routing } from "@/i18n/routing";
import { samePathEverywhere } from "@/lib/seo/pageMeta";
import { getBlock, getLoot, getPosts, getQuests } from "@/server/data";
import { SectionJsonLd } from "@/server/seo/PageJsonLd";
import { sectionSeo } from "@/server/seo/pages";
import { routeMeta } from "../(os)/meta";
import "@/styles/tokens.css";
import "@/styles/base.css";
import s from "./start.module.css";

/**
 * `/start`: Alba's tour as a plain server-rendered page, outside the
 * desktop, so people without the patience for a cat, and agents and
 * JS-free readers, get the same stops as real links. One stop list (the
 * `tour` block) feeds both.
 */
export async function generateMetadata({
  params,
}: PageProps<"/[locale]/start">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const [tour, seo] = await Promise.all([
    getBlock(locale, "tour"),
    sectionSeo(locale, "/start"),
  ]);
  return routeMeta(locale, {
    paths: samePathEverywhere("/start"),
    title: tour.start.title,
    description: seo.description,
  });
}

const FLOOR_PATH = {
  roof: "/",
  desk: "/",
  dungeon: "/quests",
  lab: "/research",
};

export default async function StartPage({
  params,
}: PageProps<"/[locale]/start">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const [tour, agent, quests, posts, loot] = await Promise.all([
    getBlock(locale, "tour"),
    getBlock(locale, "agent"),
    getQuests(locale),
    getPosts(locale),
    getLoot(locale),
  ]);
  const articles = posts.filter((p) => p.kind === "article");
  const newest = articles[0];
  const values = { others: Math.max(0, quests.length - 1), loot: loot.length };
  const hrefOf = (stop: TourStop) =>
    stop.href ??
    (stop.id === "lab" && newest
      ? `/research/${newest.slug}`
      : stop.floor
        ? FLOOR_PATH[stop.floor]
        : "/");
  const stop = (x: TourStop) => (
    <li key={x.id} className={s.stop}>
      <h3>{x.title}</h3>
      <p>{fill(x.line, values)}</p>
      <Link href={hrefOf(x)}>{tour.start.open} →</Link>
      {x.id === "quests" ? (
        <ul className={s.list}>
          {quests.map((q) => (
            <li key={q.key}>
              <Link href={`/quests/${q.slug}`}>{q.name}</Link>
            </li>
          ))}
        </ul>
      ) : null}
      {x.id === "lab" ? (
        <ul className={s.list}>
          {articles.map((p) => (
            <li key={p.slug}>
              <Link href={`/research/${p.slug}`}>{p.title}</Link>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
  return (
    <main className={s.page}>
      <SectionJsonLd locale={locale} path="/start" />
      <div className={s.inner}>
        <Link href="/" className={s.home}>
          KazeOS
        </Link>
        <h1 className={s.title}>{tour.start.title}</h1>
        <p className={s.lead}>{tour.start.lead}</p>
        <p className={s.agent}>
          {agent.line} <a href="/kaze.md">{agent.linkLabel}</a>.{" "}
          {agent.skillLead} <a href="/skill.md">{agent.skillLabel}</a>
        </p>
        <h2 className={s.h2}>{tour.start.stopsHeading}</h2>
        <ol className={s.stops}>{tour.stops.map(stop)}</ol>
        <h2 className={s.h2}>{tour.start.bonusHeading}</h2>
        <ol className={s.stops}>{tour.bonus.stops.map(stop)}</ol>
        <PrefsLink />
      </div>
    </main>
  );
}
