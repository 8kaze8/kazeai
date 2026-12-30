import "server-only";
import { getTranslations } from "next-intl/server";
import type { Post } from "@/content/post";
import type { Quest } from "@/content/quest";
import type { TourStop } from "@/content/blocks/tour";
import type { Locale } from "@/i18n/locales";
import { fill } from "@/content/fill";
import { env } from "@/lib/env";
import type { LootCard, Room, ShellCopy } from "@/features/os/model/copy";
import type { DiceCopy } from "@/features/dice/model/copy";
import { VIEW_ACCENT, type ViewRegistry } from "@/features/windows/model/views";
import {
  getAlternates,
  getBlock,
  getLoot,
  getPosts,
  getProfile,
  getQuests,
} from "@/server/data";

export const questHref = (q: Pick<Quest, "slug">) => `/quests/${q.slug}`;
export const postHref = (p: Pick<Post, "slug">) => `/research/${p.slug}`;
export const postViewId = (p: Pick<Post, "key">) => `post-${p.key}`;

/** The profile is a singleton; a missing row is a deploy bug. */
export async function requireProfile(locale: Locale) {
  const profile = await getProfile(locale);
  if (!profile) throw new Error(`profile is missing for "${locale}"`);
  return profile;
}

/** Dice copy for the moon, the popup die, the eclipse and the panic. */
async function diceCopy(locale: Locale): Promise<DiceCopy> {
  const [notes, crits] = await Promise.all([
    getBlock(locale, "dice.notes"),
    getBlock(locale, "dice.crits"),
  ]);
  return {
    notes: notes.notes.map((n) => [n.upTo, n.text] as const),
    moonLabel: notes.moonLabel,
    ohNo: notes.ohNo,
    inTheAir: notes.popup.inAir,
    eclipseTitle: crits.eclipse.title,
    eclipseSmall: crits.eclipse.subtitle,
    panicLabel: crits.panic.label,
    panicLines: crits.panic.headlines,
    panicBody: crits.panic.body.join("\n"),
    panicCounting: crits.panic.collecting,
    panicDone: crits.panic.collected,
    panicFooter: crits.panic.footer,
    reboot: crits.panic.reboot,
  };
}

/**
 * Everything the persistent shell needs for one locale. Every read is a
 * cached data-layer call, so the layout stays static.
 */
export async function loadShell(locale: Locale) {
  const [
    profile,
    quests,
    posts,
    loot,
    chrome,
    roof,
    wall,
    casper,
    status,
    world,
    alba,
    crits,
    boot,
    lootCopy,
    friend,
    albaFile,
    mordor,
    notFound,
    about,
    archives,
    cv,
    contact,
    help,
    adforge,
    agent,
    tour,
    dice,
    t,
    fix,
  ] = await Promise.all([
    requireProfile(locale),
    getQuests(locale),
    getPosts(locale),
    getLoot(locale),
    getBlock(locale, "os.chrome"),
    getBlock(locale, "roof.sign"),
    getBlock(locale, "roof.wall"),
    getBlock(locale, "roof.casper"),
    getBlock(locale, "status.lines"),
    getBlock(locale, "world.levels"),
    getBlock(locale, "alba.lines"),
    getBlock(locale, "dice.crits"),
    getBlock(locale, "boot.lines"),
    getBlock(locale, "loot.copy"),
    getBlock(locale, "friendDoor"),
    getBlock(locale, "albaFile"),
    getBlock(locale, "mordor.quips"),
    getBlock(locale, "notFound"),
    getBlock(locale, "view.about"),
    getBlock(locale, "view.archives"),
    getBlock(locale, "view.cv"),
    getBlock(locale, "view.contact"),
    getBlock(locale, "terminal.help"),
    getBlock(locale, "adforge.copy"),
    getBlock(locale, "agent"),
    getBlock(locale, "tour"),
    diceCopy(locale),
    getTranslations({ locale, namespace: "shell" }),
    getTranslations({ locale, namespace: "a11yfix" }),
  ]);

  // Alba's tour: lines filled, the Lab stop opens the newest article (as on
  // /start); with no article it just takes the lift to the Lab.
  const newest = posts.find((p) => p.kind === "article");
  const tourValues = {
    others: Math.max(0, quests.length - 1),
    loot: loot.length,
  };
  const tourStop = (s: TourStop): TourStop => ({
    ...s,
    line: fill(s.line, tourValues),
    href: s.href ?? (s.id === "lab" && newest ? postHref(newest) : null),
  });

  const copy: ShellCopy = {
    chrome,
    roof,
    wall,
    casper,
    status,
    world,
    alba,
    feeding: {
      heard: alba.feeding.heard,
      lines: alba.feeding.lines,
      said: alba.feeding.quote,
    },
    dice,
    boot,
    reboot: {
      line1: crits.reboot.lines[0] ?? "",
      line2: crits.reboot.lines[1] ?? "",
      name: crits.reboot.barName,
    },
    loot: lootCopy,
    friend,
    albaFile,
    road: mordor.road,
    adforge,
    agent: {
      terminal: agent.terminal.map((l) =>
        fill(l, { site: env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "") }),
      ),
    },
    startLabel: tour.start.title,
    tour: {
      offer: tour.offer,
      progress: tour.progress,
      next: tour.next,
      back: tour.back,
      skip: tour.skip,
      finish: tour.finish,
      label: tour.label,
      done: tour.done,
      restart: tour.restart,
      stops: tour.stops.map(tourStop),
      bonus: { ...tour.bonus, stops: tour.bonus.stops.map(tourStop) },
      // next-intl would read {n} and {total} as its own arguments
      step: fix.raw("tour.step") as string,
    },
    profile: {
      name: profile.name,
      intro: profile.intro,
      motto: profile.motto,
      mottoLines: profile.mottoLines,
    },
    dungeonHeading: chrome.floors.dungeon.section,
    ui: {
      language: t("language"),
      reset: {
        heading: t("reset.heading"),
        lead: t("reset.lead"),
        button: t("reset.button"),
        confirm: t("reset.confirm"),
        cancel: t("reset.cancel"),
        done: t("reset.done"),
      },
      soon: t("soon"),
      phone: {
        more: t("phone.more"),
        close: t("phone.close"),
        floors: t("phone.floors"),
        tools: t("phone.tools"),
        settings: t("phone.settings"),
        blog: t("phone.blog"),
        intro: t("phone.intro"),
        tapAlba: t("phone.tapAlba"),
        albaToys: t("phone.albaToys"),
      },
      world: {
        label: fix("world.label"),
        openAllHint: fix("world.openAllHint"),
        calmHint: fix("world.calmHint"),
      },
      // next-intl would read {i} and {n} as its own arguments: raw template
      resultOf: fix.raw("loot.resultOf") as string,
      adFormats: {
        "4:5": fix("adforge.formats.feed"),
        "9:16": fix("adforge.formats.story"),
        "1:1": fix("adforge.formats.square"),
      },
    },
  };

  const privacy = await getTranslations({ locale, namespace: "privacy" });
  const views: ViewRegistry = {
    routes: {
      "/about": {
        id: "about",
        title: about.title,
        icon: "about",
        accent: "cyan",
        nav: "about",
      },
      "/cv": {
        id: "cv",
        title: cv.title,
        icon: "cv",
        accent: "cyan",
        nav: "cv",
      },
      "/contact": {
        id: "contact",
        title: contact.title,
        icon: "contact",
        accent: "cyan",
        nav: "contact",
      },
      "/archives": {
        id: "archives",
        title: archives.title,
        icon: "cv",
        accent: "cyan",
      },
      "/inventory": {
        id: "inventory",
        title: lootCopy.title,
        icon: "loot",
        accent: "amber",
      },
      "/privacy": {
        id: "privacy",
        title: privacy("title"),
        icon: "folder",
        accent: "cyan",
      },
    },
    apps: {
      terminal: {
        id: "terminal",
        title: help.title,
        icon: "terminal",
        accent: "mint",
      },
      adforge: {
        id: "adforge",
        title: adforge.title,
        icon: "adforge",
        accent: "amber",
      },
      alba: {
        id: "alba",
        title: albaFile.title,
        icon: "about",
        accent: "rose",
      },
      road: {
        id: "road",
        title: mordor.road.title,
        icon: "watch",
        accent: "coral",
      },
      friend: {
        id: "friend",
        title: friend.title,
        icon: "door",
        accent: "lilac",
      },
    },
    notFound: {
      id: "404",
      title: notFound.title,
      icon: "x",
      accent: VIEW_ACCENT["404"] ?? "coral",
    },
  };
  for (const q of quests) {
    views.routes[questHref(q)] = {
      id: q.key,
      title: q.name,
      icon: q.icon,
      accent: q.accent,
      quest: true,
      nav: "quests",
    };
  }
  for (const p of posts) {
    const article = p.kind === "article";
    views.routes[postHref(p)] = {
      id: postViewId(p),
      title: p.title,
      icon: article ? "flask" : "quests",
      accent: article ? "amber" : "lilac",
      read: article,
    };
  }

  const rooms: Room[] = [
    ...quests.map((q) => ({
      key: q.key,
      name: q.name,
      summary: q.summary,
      metric: q.headlineMetric,
      icon: q.icon,
      span: q.roomSpan,
      href: questHref(q),
    })),
    {
      key: "friend",
      name: friend.room.name,
      summary: friend.room.summary,
      metric: friend.room.metric,
      icon: "door",
      span: 3,
      href: null,
    },
  ];

  const byQuest = new Map(quests.map((q) => [q.key, q]));
  const lootCards: LootCard[] = loot.map((l) => {
    const q = l.questKey ? byQuest.get(l.questKey) : undefined;
    return {
      key: l.key,
      kind: l.kind,
      tier: l.tier,
      trigger: l.trigger,
      questKey: l.questKey,
      questHref: q ? questHref(q) : null,
      questName: q?.name ?? null,
      icon: l.icon,
      name: l.name,
      value: l.value,
      how: l.how,
    };
  });

  // Where each quest/post lives in every published language (locale switch).
  const localeLinks: Record<string, Partial<Record<Locale, string>>> = {};
  const [questAlts, postAlts] = await Promise.all([
    Promise.all(quests.map((q) => getAlternates("quest", q.key))),
    Promise.all(posts.map((p) => getAlternates("post", p.key))),
  ]);
  quests.forEach((q, i) => {
    localeLinks[questHref(q)] = Object.fromEntries(
      (questAlts[i] ?? []).map((a) => [a.locale, `/quests/${a.slug}`]),
    );
  });
  posts.forEach((p, i) => {
    localeLinks[postHref(p)] = Object.fromEntries(
      (postAlts[i] ?? []).map((a) => [a.locale, `/research/${a.slug}`]),
    );
  });

  return { profile, quests, posts, copy, views, rooms, lootCards, localeLinks };
}
