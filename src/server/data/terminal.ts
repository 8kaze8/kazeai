import "server-only";
import { fill } from "@/content/fill";
import { env } from "@/lib/env";
import type { ContentLocale } from "@/content/common";
import type { TerminalData } from "@/features/terminal/model/data";
import { getBlock, getLinks, getPosts, getQuests } from "./index";

/**
 * The terminal's copy and the little content it lists (quests, posts,
 * contact links) for one locale. Every read is a cached data-layer call.
 */
export async function getTerminalData(
  locale: ContentLocale,
): Promise<TerminalData> {
  const [
    help,
    chips,
    outputs,
    cv,
    neofetch,
    fortunes,
    catLines,
    shows,
    hackkaze,
    love,
    wall,
    casper,
    agent,
    tour,
    mordor,
    lab,
    links,
    quests,
    posts,
  ] = await Promise.all([
    getBlock(locale, "terminal.help"),
    getBlock(locale, "terminal.chips"),
    getBlock(locale, "terminal.outputs"),
    getBlock(locale, "terminal.cv"),
    getBlock(locale, "terminal.neofetch"),
    getBlock(locale, "terminal.fortunes"),
    getBlock(locale, "terminal.catLines"),
    getBlock(locale, "terminal.shows"),
    getBlock(locale, "terminal.hackkaze"),
    getBlock(locale, "love"),
    getBlock(locale, "roof.wall"),
    getBlock(locale, "roof.casper"),
    getBlock(locale, "agent"),
    getBlock(locale, "tour"),
    getBlock(locale, "mordor.quips"),
    getBlock(locale, "lab.copy"),
    getLinks(locale),
    getQuests(locale),
    getPosts(locale),
  ]);
  return {
    help,
    chips: chips.chips,
    outputs,
    cv,
    neofetch,
    fortunes: fortunes.lines,
    catLines: catLines.lines,
    shows,
    hackkaze,
    love,
    shout: wall.terminal,
    casper,
    agent: {
      description: agent.command,
      lines: agent.terminal.map((l) =>
        fill(l, { site: env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "") }),
      ),
    },
    tour: { description: tour.command, label: tour.label },
    quips: mordor.quips.map((q) => [q.at, q.text]),
    links: links.map((l) => ({ label: l.label, text: l.text, href: l.url })),
    quests: quests.map((q) => ({
      id: q.key,
      name: q.name,
      num: q.headlineMetric,
      href: `/quests/${q.slug}`,
    })),
    posts: posts.map((p) => ({
      title: p.title,
      href: `/research/${p.slug}`,
      meta:
        p.kind === "sample" || p.readingMinutes === null
          ? outputs.lab.draftSample
          : fill(lab.readTimeShort, { n: p.readingMinutes }),
    })),
  };
}
