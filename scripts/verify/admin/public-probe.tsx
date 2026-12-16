// Public read probe for admin e2e. NEVER commit it under src/app: copy it to
// src/app/[locale]/(os)/zz-verify/page.tsx for a local build only. Prints what the cached
// public data layer returns, so admin writes can be seen on the public side.
import { isLocale } from "@/i18n/locales";
import {
  getAlternates,
  getBlock,
  getLinks,
  getLoot,
  getPosts,
  getPostsMissingIn,
  getProfile,
  getQuest,
  getQuests,
  getSkills,
  getTimeline,
} from "@/server/data";

export default async function Verify({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) return null;
  const quests = await getQuests(locale);
  const first = quests[0];
  const data = {
    profile: (await getProfile(locale))?.intro ?? null,
    quests: quests.map((q) => [q.key, q.slug, q.name]),
    quest: first ? (await getQuest(locale, first.slug))?.name : null,
    alternates: await getAlternates("quest", "forge"),
    skills: (await getSkills(locale)).map((s) => s.name),
    links: (await getLinks(locale)).map((l) => l.label),
    timeline: (await getTimeline(locale)).map((t) => t.title),
    loot: (await getLoot(locale)).map((l) => l.key),
    posts: (await getPosts(locale)).map((p) => [p.key, p.slug, p.title]),
    postsMissing: await getPostsMissingIn(locale),
    notFound: (await getBlock(locale, "notFound")).heading,
  };
  return <pre id="verify">{JSON.stringify(data, null, 1)}</pre>;
}
