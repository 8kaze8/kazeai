/**
 * English seed = the prototype, verbatim.
 *
 * Structured data is read from the running prototype (`kos`) or evaluated
 * from its source (`literal`). Copy that only exists inside HTML templates is
 * read from the rendered view HTML where it is structured (leads, fact
 * lists, chips) and typed out here where it is not; `verify.ts` then proves
 * every one of those strings appears in the prototype.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { Block } from "@/content/blocks";
import type { Fact } from "@/content/common";
import type { SeedBundle } from "@/content/seed";
import type { PrototypeBlockKey } from "./added/types";
import { literal, normalise, PROTO, ROOT, source, type Kos } from "./sandbox";

/** Everything published by the seed carries this timestamp. */
export const PUBLISHED_AT = "2026-12-15T00:00:00Z";

const str = z.string();
const tuple2 = z.tuple([str, str]);
const tuple3 = z.tuple([str, str, str]);

/* ── reading rendered view HTML ────────────────────────────────────────── */

const strip = (html: string) =>
  normalise(html.replace(/<[^>]+>/g, ""))
    .replace(/\s+/g, " ")
    .trim();

function view(kos: Kos, id: string): string {
  const views = z
    .record(str, z.object({ html: z.function() }))
    .parse(kos.views);
  const v = views[id];
  if (!v) throw new Error(`prototype has no view ${id}`);
  const html = (v.html as () => unknown)();
  return str.parse(html);
}

function lead(html: string): string {
  const m = /<p class="lead"[^>]*>([\s\S]*?)<\/p>/.exec(html);
  if (!m?.[1]) throw new Error("no lead");
  return strip(m[1]);
}

function factsAfter(
  html: string,
  heading: string,
): { heading: string; items: Fact[] } {
  const at = html.indexOf(`<h3>${heading}</h3>`);
  if (at < 0) throw new Error(`no facts heading ${heading}`);
  const dl = /<dl class="facts">([\s\S]*?)<\/dl>/.exec(html.slice(at));
  if (!dl?.[1]) throw new Error(`no facts after ${heading}`);
  const items = [
    ...dl[1].matchAll(/<dt>([\s\S]*?)<\/dt><dd>([\s\S]*?)<\/dd>/g),
  ].map((m) => ({ term: strip(m[1] ?? ""), detail: strip(m[2] ?? "") }));
  return { heading: strip(heading), items };
}

function chipsAfter(html: string, heading: string) {
  const at = html.indexOf(`<h3>${heading}</h3>`);
  if (at < 0) throw new Error(`no chips heading ${heading}`);
  const ul = /<ul class="inv">([\s\S]*?)<\/ul>/.exec(html.slice(at));
  if (!ul?.[1]) throw new Error(`no chips after ${heading}`);
  return {
    heading,
    items: [...ul[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) =>
      strip(m[1] ?? ""),
    ),
  };
}

/** `[label, target]` of every `data-open` button in a row after `marker`. */
function openButtons(html: string, marker: string) {
  const at = html.indexOf(marker);
  const row = /<div class="row">([\s\S]*?)<\/div>/.exec(html.slice(at));
  if (!row?.[1]) throw new Error(`no button row after ${marker}`);
  return [...row[1].matchAll(/data-open="([a-z0-9]+)">([^<]+)</g)].map((m) => ({
    label: strip(m[2] ?? ""),
    target: m[1] ?? "",
  }));
}

/* ── the blog post ─────────────────────────────────────────────────────── */

export const BLOG_FILE = path.join(
  ROOT,
  "docs/v2/blog/i-hired-an-ai-to-design-my-portfolio.md",
);

export function frontMatter(file: string) {
  const text = readFileSync(file, "utf8");
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  if (!m?.[1] || m[2] === undefined)
    throw new Error(`${file}: no front matter`);
  const meta: Record<string, unknown> = {};
  for (const line of m[1].split("\n")) {
    const k = line.indexOf(":");
    const v = line.slice(k + 1).trim();
    meta[line.slice(0, k)] = v.startsWith("[")
      ? JSON.parse(v)
      : v.replace(/^"(.*)"$/, "$1");
  }
  return { meta, body: m[2].trim() };
}

const blogMetaSchema = z.object({
  slug: str,
  title: str,
  subtitle: str,
  date: z.iso.date(),
  category: str,
  tags: z.array(str),
  read_time: str.regex(/^\d+ min$/),
});

/**
 * One language of a blog post from its markdown file. Unpublished
 * (`publishedAt: null`): a post goes live only after Kaze approves it
 * (front matter "DRAFT — Kaze to review").
 */
export function readBlogPost(file: string) {
  const { meta: raw, body } = frontMatter(file);
  const meta = blogMetaSchema.parse(raw);
  return {
    date: meta.date,
    translation: {
      slug: meta.slug,
      title: meta.title,
      subtitle: meta.subtitle,
      category: meta.category,
      tags: meta.tags,
      bodyMd: body,
      readingMinutes: Number.parseInt(meta.read_time, 10),
      seoTitle: null,
      seoDescription: null,
      publishedAt: null,
    },
  };
}

/* ── the bundle ────────────────────────────────────────────────────────── */

const kebab = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

type Blocks = { [K in PrototypeBlockKey]: Block<K> };

export function buildEnglish(kos: Kos): SeedBundle {
  /* links */
  const links = z
    .array(z.object({ name: str, text: str, href: str, icon: str }))
    .parse(kos.links);
  const LINK_KEYS = {
    Email: "email",
    LinkedIn: "linkedin",
    GitHub: "github",
    "CV as PDF": "cv",
  } as const;
  const LINK_KIND = {
    email: "email",
    linkedin: "profile",
    github: "profile",
    cv: "document",
  } as const;

  /* quests */
  const quests = z
    .array(
      z.object({
        id: str,
        icon: str,
        name: str,
        where: str,
        short: str,
        num: str,
      }),
    )
    .parse(kos.quests);
  const accents = z.record(str, str).parse(literal("wm.js", "const ACC="));
  const spans = z
    .record(str, str)
    .parse(literal("v2-b-wild.html", "const span="));
  const ST = z.array(tuple3).parse(literal("quests2.js", "const ST="));
  const SRV = z.array(tuple3).parse(literal("quests2.js", "const SRV="));
  const H48 = z
    .array(z.tuple([z.number(), str]))
    .parse(literal("quests2.js", "const H48="));
  const SW = z
    .object({
      err: z.tuple([
        str,
        tuple2,
        tuple2,
        z.tuple([z.number(), z.number(), z.number()]),
      ]),
      dash: z.tuple([str, tuple2, tuple2]),
      tri: z.tuple([
        str,
        tuple2,
        tuple2,
        z.tuple([z.number(), z.number(), z.number()]),
      ]),
    })
    .parse(literal("quests2.js", "const sw="));
  const LEAN = z.record(str, str).parse(literal("quests2.js", "const R="));
  const MIM_Q = z
    .array(str)
    .parse(literal("quests2.js", 'margin-bottom:12px">${', 1));
  const MIM_HITS = z
    .array(z.tuple([z.number(), z.number(), z.number()]))
    .parse(literal("quests2.js", "const hits="));
  const IDEAS = z.array(str).parse(literal("quests2.js", "const I="));
  const PLATFORMS = z
    .array(tuple2)
    .parse(literal("quests2.js", "hm.innerHTML="));
  const WHOLE = z
    .array(z.number())
    .parse(literal("quests2.js", "for(const i of"));
  /* /draft answers the current idea; the three drafts, in idea order */
  const DRAFTS = [
    "“It was like that when I got here. A thread.”",
    "“08:00 nap. 12:00 bigger nap. Consistency is everything.”",
    "“Believe in yourself. Also, refill this.”",
  ];

  const pub = { publishedAt: PUBLISHED_AT };
  const html = (id: string) => view(kos, id);
  const formats = z.enum(["4:5", "9:16", "16:9"]);

  const demo: Record<string, unknown> = {
    forge: {
      pipeline: {
        heading: "Make one, step by step",
        stages: ST.map(([name, description, result]) => ({
          name,
          description,
          result,
        })),
        log: {
          ready: "Ready. A toy model of the real thing.",
          running: "Step {n} of {total}: {stage}…",
          done: "✓ {result}. Checkpoint {n} written.",
          killed: "Process killed in step {n}.",
          resumed:
            "Awake again. Checkpoint {n} found, so steps 1 to {n} are not repeated.",
          resumedFresh: "Awake again. Nothing was lost.",
          newBrief: "A new brief. Ready.",
        },
        controls: {
          run: "Run step {n}",
          runRest: "Run the rest",
          pull: "Pull the plug",
          startOver: "Start over",
        },
        canvas: {
          label: "The ad being built by the pipeline",
          briefTitle: "BRIEF",
          briefProduct: "Product: {product}",
          briefHook: "Hook: {hook}",
          briefTalent: "Talent: cat",
          briefMood: "Mood: confident",
          platforms: ["Meta", "TikTok", "Google"],
          noSignal: "no signal",
        },
        roadName: "Creative pipeline",
      },
      library: {
        heading: "A library you can question",
        text: "Once every ad has tags, “show me what we have” becomes a filter. These twelve are toys. The real library has more than 50K creatives.",
        count: "{n} of {total}",
        empty:
          "0 of {total}. Nobody has made that ad yet. That is also an answer.",
        adLabel: "Toy ad {n}: {product}, {hook} hook",
      },
      beforeAfter: {
        heading: "Before and after",
        text: "Tap a number to change the year.",
        before: "Before",
        after: "After",
        captionFormat: "{state}. {caption}.",
        cards: [
          {
            key: "err",
            label: SW.err[0],
            before: { value: SW.err[1][0], caption: SW.err[2][0] },
            after: { value: SW.err[1][1], caption: SW.err[2][1] },
            scale: {
              kind: "dots",
              total: SW.err[3][0],
              before: SW.err[3][1],
              after: SW.err[3][2],
            },
          },
          {
            key: "dash",
            label: SW.dash[0],
            before: { value: SW.dash[1][0], caption: SW.dash[2][0] },
            after: { value: SW.dash[1][1], caption: SW.dash[2][1] },
            // quests2.js animates the bar for `on?700:9000` ms.
            scale: { kind: "bar", beforeSeconds: 9, afterSeconds: 0.7 },
          },
          {
            key: "tri",
            label: SW.tri[0],
            before: { value: SW.tri[1][0], caption: SW.tri[2][0] },
            after: { value: SW.tri[1][1], caption: SW.tri[2][1] },
            scale: {
              kind: "dots",
              total: SW.tri[3][0],
              before: SW.tri[3][1],
              after: SW.tri[3][2],
            },
          },
        ],
      },
      fatigue: {
        heading: "Ads get tired",
        text: "People see an ad, then see it again, then stop seeing it. Performance agents watch for that moment.",
        label: "Illustrative curve of an ad losing attention over time",
        day: "Day {n}",
        fresh: "Agent: fresh. Leave it alone.",
        past: "Agent: past its best, still earning its place.",
        tired: "Agent: this one is tired. Time for a new creative.",
        swap: "Swap in a new creative",
        note: "An illustration of creative fatigue, not campaign data.",
      },
      platforms: {
        heading: "One ad, three front doors",
        text: "Every platform wants its own shape.",
        items: PLATFORMS.map(([name, format]) => ({
          name,
          format: formats.parse(format),
        })),
        label: "The same toy ad in {format}",
      },
      related: openButtons(html("forge"), "<h3>What is real</h3>"),
    },
    dna: {
      scan: {
        heading: "Scan one",
        text: "This toy scanner reads an ad drawn by code, so its tags are easy to verify. Tap a tag to see the evidence.",
        scan: "Scan this ad",
        another: "Another ad",
        empty: "No tags yet.",
        canvasLabel: "A toy ad to scan",
      },
      heatmap: {
        heading: "All 565 tags, one square each",
        caption: "Run a finger over them. They like it.",
        label: "565 small squares, one for each tag in the taxonomy",
        squares: 565,
      },
      cost: {
        heading: "What does it cost to read an ad library?",
        label: "Videos to tag: {n}",
        output: "≈ ${cost}",
        note: "At about $0.07 a video.",
        perVideoUsd: 0.07,
        min: 500,
        max: 50000,
        step: 500,
        initial: 10000,
      },
    },
    mcp: {
      heading: "Summon one. Or all five.",
      note: "A demonstration. The spells are invented, the servers are not.",
      center: "chat",
      servers: SRV.map(([name, role, spell]) => ({ name, role, spell })),
      callLabel: "Call {name}",
      console: {
        idle: "Tap a server.",
        ask: "“{role}, please.”",
        line: "{name}: {spell}",
        done: "✓ done",
        wholeAsk: "“An ad for second breakfast. Make it dramatic.”",
        wholeDone: "✓ one ad, five servers, zero tabs",
      },
      whole: "Make a whole ad",
      wholeOrder: WHOLE,
      roadName: "Servers called",
    },
    watch: {
      triage: {
        heading: "The night shift",
        text: "218 incidents came in overnight. Send the triage agent before you read them yourself.",
        canvasLabel: "218 incidents being sorted into 16 jobs",
        idle: "218 unread. 06:58 in the morning.",
        working: "Reading, grouping, removing duplicates…",
        done: "16 jobs. Coffee is still warm.",
        again: "218 unread. Again.",
        send: "Send the triage agent",
        another: "Have another night",
        note: "The counts are real. Which dot goes where is not.",
        incidents: 218,
        jobs: 16,
      },
      race: {
        heading: "Dashboard load, at true speed",
        before: { label: "Before", value: "9 s", seconds: 9 },
        after: { label: "After", value: "0.7 s", seconds: 0.7 },
        button: "Race them",
      },
    },
    leanbot: {
      heading: "Ask the same question twice",
      questions: Object.entries(LEAN).map(([question, answer]) => ({
        question,
        answer,
      })),
      before: "Before",
      after: "With LeanBot",
      idle: "Both timers run at true speed. Bring a book for the left one.",
      answered: "Right: answered. Left: you are welcome to wait.",
      timer: {
        left: "{time} left",
        seconds: "{s} s",
        done: "answered",
        beforeSeconds: 43200,
        afterSeconds: 3,
      },
    },
    mimario: {
      heading: "Ask the shelf",
      questions: MIM_Q.map((question, i) => {
        const hits = MIM_HITS[i];
        if (!hits) throw new Error("mimario: question without hits");
        // The prototype's hits are 0-based; it reads the middle one.
        return { question, pages: hits.map((h) => h + 1), answer: hits[1] + 1 };
      }),
      pageCount: 40,
      canvasLabel: "Pages of a rule book being searched",
      console: {
        idle: "Forty pages, no index.",
        retrieve:
          "retrieve: looking for passages that mean the same thing, not just the same words",
        found: "found: pages {pages}",
        read: "read: page {page} applies to this question",
        answer:
          "answer: plain words, with the page number attached so you can check it",
      },
      note: "The pages are drawings. Real answers need the real regulation, so this demo shows how it looks for them and stops there.",
    },
    social: {
      heading: "Text it",
      chatTitle: "Content crew",
      opener: "What are we posting today?",
      commands: {
        idea: "/idea",
        draft: "/draft",
        image: "/image",
        schedule: "/schedule",
      },
      typing: "typing…",
      ideas: IDEAS.map((idea, i) => ({ idea, draft: DRAFTS[i] ?? "" })),
      ideaReply: "Idea agent: {text}",
      draftReply: "Writing agent: {text}",
      scheduleReply:
        "Scheduling agent: Booked for 03:00. The audience is awake. So is she.",
      imageLabel: "A generated post image",
      caption: "A toy chat. Its only client is a cat.",
    },
    medi: {
      heading: "Two days, one slider",
      canvasLabel: "Sky outside the window, changing with the hour",
      hourLabel: "Hour {h} of {total}",
      play: "Play the weekend",
      note: "How 48 hours tend to go, not a transcript.",
      hours: 48,
      captions: H48.map(([hour, text]) => ({ hour, text })),
    },
  };

  const FACT_HEADINGS: Record<string, string | null> = {
    forge: "What is real",
    dna: "So far",
    mcp: "In use",
    watch: "On the record",
    leanbot: "On the record",
    mimario: null,
    social: null,
    medi: null,
  };
  const QUEST_SLUGS: Record<string, string> = {
    forge: "creative-factory",
    dna: "creative-dna",
    mcp: "summoning-circle",
    watch: "watchtower",
    leanbot: "leanbot",
    mimario: "mimario",
    social: "social-media-agent",
    medi: "medi-ai",
  };

  /* loot */
  const loot = z
    .array(
      z.object({
        id: str,
        quest: str,
        name: str,
        val: str,
        tier: str,
        curio: z.boolean().optional(),
        icon: str.optional(),
        how: str.optional(),
      }),
    )
    .parse(kos.loot);
  const questIcon = new Map(quests.map((q) => [q.id, q.icon]));
  const tierOf = z.enum([
    "common",
    "uncommon",
    "rare",
    "epic",
    "legendary",
    "mythic",
    "crafted",
    "cursed",
    "forbidden",
    "priceless",
    "learned",
  ]);
  const triggerOf = z.enum([
    "fed",
    "made",
    "nat20",
    "nat1",
    "hacker",
    "rootbadge",
    "love",
    "scholar",
  ]);

  /* timeline, skills */
  const TIMELINE = z
    .array(tuple3)
    .parse(literal("content.js", '<ol class="tl">${'));
  const TIMELINE_KEYS = [
    ["nativeminds", "work"],
    ["obk-automation", "work"],
    ["tradewizz", "work"],
    ["earlier", "work"],
    ["n8n-fal-meetup", "stage"],
    ["storyboard-to-video", "stage"],
  ] as const;
  const SKILLS = z
    .array(str)
    .parse(literal("content.js", '<h3>Inventory</h3><ul class="inv">${'));

  /* posts */
  const posts = z
    .array(
      z.object({
        slug: str,
        title: str,
        category: str,
        tags: z.array(str),
        sample: z.boolean().optional(),
      }),
    )
    .parse(kos.posts);
  const blog = readBlogPost(BLOG_FILE);

  const about = html("about");
  const cv = html("cv");

  return {
    profile: {
      cvPath: "cv.pdf",
      translations: {
        en: {
          name: "Kadir Zeyrek (Kaze)",
          shortName: "Kaze",
          role: "Creative Technologist & MarTech AI Engineer",
          motto: "Product Brain, Developer Hands.",
          mottoLines: z
            .array(str)
            .parse(literal("v2-b-wild.html", "$('h1').innerHTML=")),
          tagline:
            "Agentic AI, LLM agents, MCP. AI pipelines from ad creative to campaign launch.",
          intro:
            "Creative Technologist & MarTech AI Engineer. I build AI pipelines that run from ad creative to campaign launch. The cat is Alba. She was here first.",
          seoTitle: "KazeOS · Kadir Zeyrek (Kaze)",
          seoDescription:
            "Kadir Zeyrek (Kaze), Creative Technologist and MarTech AI Engineer. Product Brain, Developer Hands.",
          ...pub,
        },
      },
    },

    links: links.map((l, i) => {
      const key = LINK_KEYS[l.name as keyof typeof LINK_KEYS];
      if (!key) throw new Error(`unknown link ${l.name}`);
      return {
        key,
        kind: LINK_KIND[key],
        url: l.href,
        icon: l.icon,
        status: "published" as const,
        sortOrder: i,
        translations: { en: { label: l.name, text: l.text, ...pub } },
      };
    }),

    quests: quests.map((q, i) => {
      const h = html(q.id);
      const factHeading = FACT_HEADINGS[q.id];
      const built = h.includes("<h3>Built with</h3>")
        ? chipsAfter(h, "Built with")
        : null;
      const span = spans[q.id];
      const accent = accents[q.id];
      const slug = QUEST_SLUGS[q.id];
      if (!span || !accent || !slug || factHeading === undefined) {
        throw new Error(`quest ${q.id}: missing span/accent/slug/facts`);
      }
      return {
        key: q.id,
        status: "published" as const,
        sortOrder: i,
        icon: q.icon,
        accent: z
          .enum([
            "cyan",
            "amber",
            "lilac",
            "coral",
            "sky",
            "mint",
            "rose",
            "lime",
          ])
          .parse(accent),
        roomSpan: Number(span.slice(1)),
        demoKey: z
          .enum([
            "forge",
            "dna",
            "mcp",
            "watch",
            "leanbot",
            "mimario",
            "social",
            "medi",
          ])
          .parse(q.id),
        isSecret: false,
        translations: {
          en: {
            slug,
            name: q.name,
            location: q.where,
            summary: q.short,
            headlineMetric: q.num,
            bodyMd: lead(h),
            facts: factHeading ? factsAfter(h, factHeading) : null,
            builtWith: built,
            seoTitle: null,
            seoDescription: null,
            demoContent: demo[q.id],
            ...pub,
          },
        },
      };
    }),

    loot: loot.map((l, i) => {
      const isQuest = !l.curio && l.quest !== "friend";
      const icon =
        l.icon ?? (l.quest === "friend" ? "door" : questIcon.get(l.quest));
      if (!icon) throw new Error(`loot ${l.id}: no icon`);
      return {
        key: l.id,
        status: "published" as const,
        sortOrder: i,
        kind: l.curio ? ("curio" as const) : ("result" as const),
        tier: tierOf.parse(l.tier.toLowerCase()),
        trigger: l.curio
          ? triggerOf.parse(l.quest)
          : isQuest
            ? ("quest" as const)
            : ("friend" as const),
        questKey: isQuest ? l.quest : null,
        icon,
        translations: {
          en: {
            name: l.name,
            value: l.val,
            how: l.curio ? (l.how ?? null) : null,
            ...pub,
          },
        },
      };
    }),

    timeline: TIMELINE.map(([when, title, detail], i) => {
      const [key, kind] = TIMELINE_KEYS[i] ?? [];
      if (!key || !kind) throw new Error("timeline: unexpected row");
      return {
        key,
        kind,
        status: "published" as const,
        sortOrder: i,
        translations: {
          en: { whenLabel: when, title, detail: detail || null, ...pub },
        },
      };
    }),

    skills: SKILLS.map((name, i) => ({
      key: kebab(name),
      status: "published" as const,
      sortOrder: i,
      translations: { en: { name, ...pub } },
    })),

    posts: posts.map((p, i) => {
      if (!p.sample) {
        if (p.slug !== blog.translation.slug)
          throw new Error("posts.js is out of sync with docs/v2/blog");
        return {
          key: blog.translation.slug,
          kind: "article" as const,
          status: "published" as const,
          sortOrder: i,
          dated: blog.date,
          coverPath: null,
          translations: { en: blog.translation },
        };
      }
      return {
        key: p.slug,
        kind: "sample" as const,
        status: "published" as const,
        sortOrder: i,
        dated: null,
        coverPath: null,
        translations: {
          en: {
            slug: p.slug,
            title: p.title,
            subtitle: null,
            category: p.category,
            tags: p.tags,
            bodyMd: null,
            readingMinutes: null,
            seoTitle: null,
            seoDescription: null,
            ...pub,
          },
        },
      };
    }),

    blocks: Object.fromEntries(
      Object.entries(buildBlocks(kos, { about, cv })).map(([k, v]) => [
        k,
        { en: v },
      ]),
    ),
  };
}

function buildBlocks(kos: Kos, html: { about: string; cv: string }): Blocks {
  const NAV = z.array(tuple2).parse(literal("os.js", "const NAV="));
  const nav = Object.fromEntries(NAV) as Record<string, string>;
  const LIFT = z
    .array(tuple2)
    .parse(literal("v2-b-wild.html", "lift.innerHTML="));
  const TOYS = z
    .array(tuple2)
    .parse(literal("v2-b-wild.html", "toys.innerHTML="));
  const meals = [...source("os.js").matchAll(/h<(\d+)\?'([^']+)'/g)].map(
    (m) => ({
      before: Number(m[1]),
      name: m[2] ?? "",
    }),
  );
  const lastMeal = /:'([^']+)';\s*const tick=/.exec(source("os.js"))?.[1];
  if (!lastMeal) throw new Error("os.js: no last meal");

  const notes = z.array(z.tuple([z.number(), str])).parse(kos.notes);
  const worldNames = z.array(str).parse(literal("play.js", "const names="));
  const tips = z.array(str).parse(literal("v2-b-wild.html", "const tips="));
  const catEvents = z
    .object({
      wake: str,
      pounce: str,
      catch: str,
      bonk: str,
      topple: str,
      pet: str,
      angry: str,
    })
    .parse(literal("v2-b-wild.html", "const L="));
  const QUIPS = z
    .array(z.tuple([z.number(), str]))
    .parse(literal("mordor.js", "const QUIPS="));

  const ad = z
    .object({
      P: z.record(
        str,
        z.object({ name: str, cta: str, copy: z.record(str, str) }),
      ),
      HOOKS: z.record(str, str),
      PALS: z.array(z.object({ name: str })),
      LAY: z.record(str, str),
      PN: z.record(str, str),
    })
    .parse(kos.ad);
  const product = (k: string) => {
    const p = ad.P[k];
    if (!p) throw new Error(`ad.js: no product ${k}`);
    const c = p.copy;
    return {
      name: p.name,
      cta: p.cta,
      copy: {
        question: c.question ?? "",
        secret: c.secret ?? "",
        proof: c.proof ?? "",
        offer: c.offer ?? "",
      },
    };
  };
  const BG = z.array(str).parse(literal("ad.js", "BG="));
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const tagSrc = source("ad.js");
  const tagLine = tagSrc.slice(
    tagSrc.indexOf("const tags="),
    tagSrc.indexOf(".map(([k,v,r])"),
  );
  const tagNames = Object.fromEntries(
    [...tagLine.matchAll(/\['([A-Za-z]+)',/g)].map((m) => [
      (m[1] ?? "").toLowerCase(),
      m[1] ?? "",
    ]),
  ) as Record<string, string>;

  const CMD = z
    .array(
      z.tuple([str, str, str]).rest(
        z.object({
          ask: str.optional(),
          opt: z.boolean().optional(),
          run: str.optional(),
          hide: str.optional(),
        }),
      ),
    )
    .parse(literal("terminal.js", "const CMD="));
  const commands: Record<string, { description: string; arg?: string }> = {};
  for (const [, name, description, o] of CMD) {
    commands[name] = o?.ask ? { description, arg: o.ask } : { description };
  }
  const labLine = /name:'lab',desc:'([^']+)'/.exec(source("terminal.js"))?.[1];
  if (!labLine) throw new Error("terminal.js: no lab command");
  commands.lab = { description: labLine };
  // Palette order = the CMD array with `lab` spliced in at index 5.
  const order = CMD.map(([, n]) => n);
  order.splice(5, 0, "lab");
  const orderedCommands = Object.fromEntries(
    order.map((n) => [n, commands[n]]),
  );

  const INFO = z.array(tuple2).parse(
    literal("terminal.js", "const INFO=()=>", 0, {
      innerWidth: "{w}",
      innerHeight: "{h}",
    }),
  );
  const PORTS = z
    .array(tuple3)
    .parse(literal("terminal.js", "for(const[a,b,c]of"));
  const fx = z.record(str, z.object({ bye: str })).parse(kos.fx);
  const bye = (k: string) => {
    const b = fx[k]?.bye;
    if (!b) throw new Error(`ascii.js: no goodbye for ${k}`);
    return b;
  };
  const CODE = z
    .array(z.array(tuple2))
    .parse(literal("love.js", "const CODE="));
  const KIND = {
    k: "keyword",
    "": "plain",
    o: "operator",
    t: "type",
    s: "string",
    f: "function",
    c: "comment",
  } as const;

  return {
    "os.chrome": {
      logo: "KazeOS",
      navLabel: "Main",
      nav: {
        quests: nav.quests ?? "",
        about: nav.about ?? "",
        cv: nav.cv ?? "",
        contact: nav.contact ?? "",
      },
      floorsLabel: "Floors",
      floors: {
        roof: { lift: LIFT[0]?.[0] ?? "", section: "Roof" },
        desk: { lift: LIFT[1]?.[0] ?? "", section: "Desk" },
        dungeon: { lift: LIFT[2]?.[0] ?? "", section: "Dungeon of quests" },
        lab: { lift: LIFT[3]?.[0] ?? "", section: "Research Lab" },
      },
      clock: {
        label: "Clock. Switch to hobbit time",
        meals: [...meals, { before: 24, name: lastMeal }],
      },
      tabHidden: "Alba is judging your other tabs",
      window: {
        tabsLabel: "Open windows",
        close: "Close window",
        closeTab: "Close {title}",
      },
      strip: {
        label: "Tools",
        feed: { full: "Feed Alba", short: "Feed" },
        roll: { full: "Roll D20", short: "Roll" },
        forge: { full: "Ad Forge", short: "Forge" },
        terminal: { full: "Terminal", short: "Shell" },
        loot: { full: "Loot", short: "Loot" },
      },
      toys: {
        label: "Alba’s toy",
        laser: TOYS[0]?.[1] ?? "",
        yarn: TOYS[1]?.[1] ?? "",
        nap: TOYS[2]?.[1] ?? "",
      },
    },
    "roof.sign": {
      heading: "The moon is a D20.",
      lead: "Go on, throw it. It always lands on something true, except when it lands on a one.",
      throw: "Throw the moon",
      project: "Project an ad on it",
    },
    "status.lines": {
      initial: "Letters are clickable. So is the moon.",
      adOnMoon: "Your ad is on the moon.",
    },
    "world.levels": {
      names: worldNames,
      tips: tips.slice(1),
      openAll: "Open the whole world",
      calm: "Keep it calm",
      wake: "Let it wake up",
    },
    "quests.shell": { back: "← All quests" },
    notFound: {
      title: "404",
      heading: "404. You shall not pass.",
      lead: "The bridge is out, the page is gone, and there is a cat sitting exactly where you wanted to walk.",
      back: "Back to the quest log",
      turn: "Turn around",
    },
    albaFile: {
      title: "alba.personnel",
      heading: "Alba",
      meta: "Class: Rogue. Alignment: chaotic, then asleep.",
      review: factsAfter(view(kos, "alba"), "Review period: all of them"),
    },
    "alba.lines": {
      events: catEvents,
      puffs: {
        sleep: "z",
        purr: ["prrr", "mrrp"],
        hiss: "hss",
        nom: "nom",
        bonk: "bonk",
        kibble: "•",
      },
      feeding: {
        bowlLabel: "Fill Alba’s bowl",
        heard: "Alba heard that.",
        quote: "Alba: “{line}”",
        lines: z.array(str).parse(literal("play.js", "const LINES=")),
      },
      coat: { black: "who is that?", no: "No.", correct: "Correct." },
      scholar: "You can read!",
      classic: { doubleClick: "Mrrow?", angry: "HISSSS! 😾" },
    },
    "dice.notes": {
      notes: notes.map(([upTo, text]) => ({ upTo, text })),
      ohNo: "Oh no.",
      moonLabel: "Throw the moon. It is a twenty-sided die.",
      popup: { pending: "…", inAir: "The die is in the air." },
      bonus: {
        roll: "Roll for a bonus note",
        again: "Roll again",
        rolling: "Rolling…",
        caption: "Twenties are celebrated. Ones are remembered.",
        result: "{n}. {note}",
      },
    },
    "dice.crits": {
      eclipse: {
        title: "Critical success",
        subtitle: "Natural 20. She is usually smaller than this.",
      },
      panic: {
        label: "Pretend crash. Press any key to go back.",
        headlines: z.array(str).parse(literal("play.js", "const OOPS=")),
        body: [
          "*** KazeOS KERNEL PANIC ***  critical_failure: 0x01",
          "process   1 (alba)  state: smug",
          "whiskers  0xCAFEBABE   tail 0x000PUFF   paws 4/4 on keyboard",
          "stack     table → edge → floor → nobody saw anything",
        ],
        collecting: "Collecting hairballs… {n}%",
        collected: "Collecting hairballs… done. Found 37.",
        footer: "Nothing was lost. Everything you opened is still open.",
        reboot: "Reboot",
      },
      reboot: {
        lines: ["Alba is holding", "the power button."],
        barName: "Restarting",
      },
    },
    "boot.lines": { barName: "Loading KazeOS", label: "Waking the cat" },
    "mordor.quips": {
      quips: QUIPS.map(([at, text]) => ({ at, text })),
      defaultName: "Progress",
      road: {
        title: "progress.bar",
        heading: "Walking to Mordor",
        barName: "Walking to Mordor",
        captions: [
          { below: 0.16, text: "Leaving the Shire" },
          { below: 0.36, text: "Stopping for second breakfast" },
          { below: 0.58, text: "Avoiding the mines. Entering the mines." },
          { below: 0.82, text: "Nobody brings up the eagles" },
          { below: 1, text: "99%. One does not simply finish loading." },
        ],
        arrived:
          "Delivered. Crash-safe and resumable, like everything else here.",
        start: "Start walking",
        keep: "Keep walking",
        again: "Walk it again",
        eagles: "Take the eagles",
        eaglesCaption: "Oh. That was an option the whole time.",
      },
    },
    "loot.copy": {
      title: "Loot",
      lead: "{found} of {total} found. The first shelf holds real results from real work. The second shelf does not.",
      results: "Results",
      curios: "Curios",
      found: "{tier}. {value}",
      unfoundResult: "Open it to collect the result",
      unfoundDoor: "A sealed folder",
      unfoundCurio: "Curio, not found yet",
      toast: "{tier} loot. {value}",
      tiers: {
        common: "Common",
        uncommon: "Uncommon",
        rare: "Rare",
        epic: "Epic",
        legendary: "Legendary",
        mythic: "Mythic",
        crafted: "Crafted",
        cursed: "Cursed",
        forbidden: "Forbidden",
        priceless: "Priceless",
        learned: "Learned",
      },
    },
    "view.about": {
      title: "About",
      heading: "Product Brain, Developer Hands.",
      lead: lead(html.about),
      quote: strip(
        /<p class="quote">([\s\S]*?)<\/p>/.exec(html.about)?.[1] ?? "",
      ),
      classes: factsAfter(html.about, "One character, three classes"),
      inventoryHeading: "Inventory",
      contact: "Get in touch",
      timeline: "Timeline archives",
    },
    "view.archives": {
      title: "Timeline archives",
      heading: "Timeline archives",
    },
    "view.cv": {
      title: "Curriculum vitae",
      download: "Download PDF",
      print: "Print this page",
      contact: "Contact",
      experience: "Experience",
      results: factsAfter(html.cv, "Selected results"),
      projects: factsAfter(html.cv, "Projects"),
    },
    "view.contact": {
      title: "Contact",
      heading: "Hire the human.",
      lead: "The cat is not available. She has commitments.",
      readCv: "Read the CV here instead",
    },
    friendDoor: {
      room: {
        name: "The Sealed Door",
        summary: "It wants a friend.",
        metric: "No key needed",
      },
      title: "A sealed folder",
      heading: "Speak, friend, and enter.",
      lead: "The inscription is a riddle. It is also, if you read it slowly, the answer.",
      passwordLabel: "Password",
      error:
        "The stone does not move. Try the Elvish word for “friend”. It starts with an m.",
      speak: "Speak",
      push: "Just push the door",
      // content.js: /^\s*(mellon|friend)\s*[.!]?\s*$/i
      passwords: ["mellon", "friend"],
      inside: {
        heading: "Well met.",
        lead: "Behind the door: no treasure, three files and some cat hair.",
        files: [
          {
            target: "road",
            name: "progress.bar",
            note: "One does not simply finish loading.",
          },
          {
            target: "404",
            name: "a page that is not here",
            note: "It was here a minute ago.",
          },
          {
            target: "alba",
            name: "alba.personnel",
            note: "Confidential. She reads it nightly.",
          },
        ],
      },
    },
    "adforge.copy": {
      title: "Ad Forge",
      lead: "Pick three things. A tiny pipeline draws the ad in front of you, checks it, and tags it. No AI is called: it is all code and one cat.",
      legends: { product: "Product", hook: "Hook", format: "Format" },
      products: {
        laser: product("laser"),
        yarn: product("yarn"),
        bowl: product("bowl"),
        box: product("box"),
      },
      hooks: {
        question: ad.HOOKS.question ?? "",
        secret: ad.HOOKS.secret ?? "",
        proof: ad.HOOKS.proof ?? "",
        offer: ad.HOOKS.offer ?? "",
      },
      palettes: ad.PALS.map((p) => p.name),
      layouts: {
        loud: ad.LAY.loud ?? "",
        still: ad.LAY.still ?? "",
        star: ad.LAY.star ?? "",
      },
      backdrops: {
        rays: cap(BG[0] ?? ""),
        checks: cap(BG[1] ?? ""),
        moon: cap(BG[2] ?? ""),
        stripes: cap(BG[3] ?? ""),
        dots: cap(BG[4] ?? ""),
      },
      poses: {
        sit: ad.PN.sit ?? "",
        stand: ad.PN.stand ?? "",
        loaf: ad.PN.loaf ?? "",
        stalk: ad.PN.stalk ?? "",
        angry: ad.PN.angry ?? "",
        air: ad.PN.air ?? "",
      },
      tags: {
        hook: tagNames.hook ?? "",
        words: tagNames.words ?? "",
        layout: tagNames.layout ?? "",
        product: tagNames.product ?? "",
        talent: tagNames.talent ?? "",
        pose: tagNames.pose ?? "",
        palette: tagNames.palette ?? "",
        backdrop: tagNames.backdrop ?? "",
        contrast: tagNames.contrast ?? "",
        button: tagNames.button ?? "",
      },
      wordsValue: "{n} in the headline",
      talentValue: "Cat",
      contrastValue: "{ratio} : 1",
      forge: "Forge it",
      again: "Forge another",
      benchEmpty: "The bench is empty.",
      canvasEmpty: "Your ad appears here",
      canvasDone: "Generated ad for {product}. Headline: {headline}",
      steps: {
        backdrop: "backdrop: {backdrop}, palette “{palette}”",
        product: "product: {product}",
        talent: "talent: one cat, {pose}",
        copy: "copy: typing…",
        button: "button, brand line",
        check: "check: contrast {ratio}:1 {contrast}, safe area {safe}",
        pass: "pass",
        fail: "fail",
      },
      dna: {
        heading: "Creative DNA",
        lead: "Read from the finished layout. Tap a tag to see what it is talking about.",
      },
      homes: "Same ad, other homes",
      moon: "Put it on the moon",
      take: "Another take",
      save: "Download PNG",
      barName: "Ad Forge pipeline",
    },
    "terminal.help": {
      title: "Terminal",
      welcome:
        "KazeOS 2.0, kernel: cat.\nType {slash} for commands, or start with {neofetch}.",
      logLabel: "Terminal output",
      chipsLabel: "Suggested commands",
      paletteLabel: "Commands",
      paletteButton: "Show all commands",
      categories: {
        core: "core",
        art: "art",
        play: "play",
        secrets: "secrets",
      },
      commands: orderedCommands as Block<"terminal.help">["commands"],
      notListed: "{n} more, not listed",
      empty: "Nothing on the list by that name. Enter runs it anyway.",
      footer:
        "Type / for the menu. Tab completes, arrows remember, pipes work: “fortune | albasay | lolcat”.",
      missingOne: "{n} command is missing from this list on purpose.",
      missingMany: "{n} commands are missing from this list on purpose.",
      allFound: "You found every secret.",
    },
    "terminal.chips": {
      chips: z.array(str).parse(literal("terminal.js", "const CHIPS=")),
    },
    "terminal.outputs": {
      whoami: [
        "You: a guest with good taste.",
        "Me: Kadir Zeyrek (Kaze). Creative Technologist & MarTech AI Engineer.",
        "Product Brain, Developer Hands.",
      ],
      about:
        "I’ve taught agents to write ads, read dashboards and launch campaigns. Writing this, I did myself. Mostly.",
      more: "More",
      ls: {
        quests: "quests/",
        about: "about",
        cv: "cv",
        contact: "contact",
        adforge: "adforge*",
        loot: "loot/",
        sealed: "sealed/",
        alba: "alba (in use)",
      },
      lab: { draftSample: "draft, sample", goDown: "Go down to the lab" },
      loot: { count: "{found} of {total} found.", open: "Open the bag" },
      date: "{date}. Roughly second breakfast.",
      opening: "Opening {target}…",
      noPass: "{cmd}: {target}: you shall not pass. Try “quests”.",
      nothing: "nothing",
      feed: {
        ok: "Kibble away. Look up.",
        busy: "She is already eating. Give her a second.",
      },
      pet: "prrr",
      toy: "Toy: {toy}. Alba is interested.",
      nap: "Quiet hours.",
      wake: "The whole world is open. Close this window to look at it.",
      calm: "Shh.",
      vim: "We both know you would never get out. Type :q to practise.",
      quit: "Nothing is running. You are safe.",
      sudo: [
        "Alba is the root user.",
        "She has reviewed your request and is now sitting on it.",
      ],
      rm: {
        removed: "removed {path}",
        paths: z.array(str).parse(literal("terminal.js", "for(const f of")),
        cannot: "rm: cannot remove ‘/alba’: device or resource is asleep",
        rollback: "Rolling back. Durable workflows, remember?",
      },
      speak: { moves: "The stone moves.", what: "Speak what, exactly?" },
      alba: "mrrp?",
      notFound: "{cmd}: command not found. Alba may have eaten it. Try {help}.",
      train: "ls? No. Train.",
      roll: {
        loaded: "A loaded die. Noted.",
        result: "d20 → {n}. {note}",
        crit: "d20 → {n}. Critical success!",
        fail: "d20 → {n}. Critical failure.",
      },
      pipe: {
        notText:
          "That pipe does not fit: {cmd} is not a text command. Try “fortune | albasay | lolcat”.",
        dry: "{cmd}: command not found, so the pipe is dry.",
        lolcatEmpty:
          "lolcat wants something to read. Try “figlet hi | lolcat”.",
      },
      figlet: {
        empty: "figlet needs a word. Using a good one.",
        tooLong: "Alba stopped reading after 24 letters.",
        unsupported: "Those letters are not in the box. Try plain ones.",
      },
      walk: { scenic: "There is a {link} too.", link: "scenic route" },
      labSent: "Sent from the Research Lab. {link}",
      backToPost: "Back to the post",
      cat: "You asked for a cat.",
      hackAlias: "hack → hackkaze",
    },
    "terminal.cv": {
      heading: "KADIR ZEYREK (KAZE)",
      rows: [
        {
          label: "Dec 2025 – now",
          text: "AI Automation Developer, NativeMinds (kitUP)",
        },
        { label: "2025", text: "AI Product Manager, OBK Automation" },
        { label: "2021 – 2025", text: "Co-founder and TPM, TradeWizz" },
        {
          label: "Earlier",
          text: "Co-founder, Albatros Caravan. Project Director, ADABTE",
        },
        {
          label: "Stage",
          text: "n8n × fal Meetup İzmir, Oct 2026. n8n workshop İzmir, May 2026",
        },
      ],
      openFull: "Open the full CV",
      pdf: "cv.pdf",
    },
    "terminal.neofetch": {
      title: INFO[0]?.[1] ?? "",
      fields: INFO.filter(([k]) => k).map(([label, value]) => ({
        label,
        value,
      })),
    },
    "terminal.fortunes": { lines: z.array(str).parse(kos.fortunes) },
    "terminal.catLines": { lines: z.array(str).parse(kos.catLines) },
    "terminal.shows": {
      byes: {
        donut: bye("donut"),
        fire: bye("fire"),
        pipes: bye("pipes"),
        matrix: bye("matrix"),
        aquarium: bye("aquarium"),
        sl: bye("sl"),
      },
      nyan: {
        caption: "Alba has nyaned for {s} seconds",
        bye: "Nyaned for {s} seconds. A personal best.",
      },
      matrixWords: z.array(str).parse(literal("ascii.js", "split(''),W=")),
      trainCars: z
        .array(tuple2)
        .parse(literal("ascii.js", "CARS="))
        .map(([top, bottom]) => ({ top, bottom })),
      stop: { desktop: "any key, q or Ctrl+C to stop", mobile: "tap to stop" },
      label: "{name}, an animated ASCII drawing. Press any key to stop.",
    },
    "terminal.hackkaze": {
      simulation: "SIMULATION. Every host, port and password below is made up.",
      abortHint: { desktop: "any key to abort", mobile: "tap to abort" },
      init: "Initializing exploit...",
      target: "target: kaze@kazeos",
      targetNote: "(fictional, like most targets)",
      scanning: "scanning ports",
      ports: PORTS.map(([port, state, note]) => ({
        port,
        state: z.enum(["open", "filtered", "closed"]).parse(state),
        note,
      })),
      firewall: "bypassing firewall",
      purrwall: "bypassing the purr-wall",
      dumpWords: z
        .array(str)
        .parse(literal("terminal.js", '<span class="hot">${pick(')),
      mainframe: "walking to the mainframe",
      stealth: "stealth check: d20 → ",
      signalLost: "signal lost",
      noCarrier: "NO CARRIER",
      cracking: "cracking password (dummy)",
      found: "password found: {pw}",
      foundNote: "(dummy. it opens nothing)",
      passwords: z.array(str).parse(literal("terminal.js", "const PW=")),
      granted: "access granted",
      paw: "asdfghjkl;;;;;;;;;;;;;;;;;;;;",
      success: {
        result: "d20 → {n}. ACCESS GRANTED",
        kidding: "...just kidding. You can’t hack Kaze. But you can hire him.",
        albasay: "That was my keyboard.",
        contact: "Open contact",
        cv: "Open the CV",
      },
      failure: {
        result: "d20 → 1. Connection lost.",
        error: "ERROR: Alba unplugged the router.",
        reason: "She needed the socket for her heated blanket.",
        retry: "Try again",
      },
      aborted:
        "Trace cleared. Nobody saw you. There is also a front door: {link}.",
      abortedLink: "contact",
    },
    love: {
      code: CODE.map((line) =>
        line.map(([cls, text]) => {
          const kind = KIND[cls as keyof typeof KIND];
          if (!kind) throw new Error(`love.js: unknown token class ${cls}`);
          return { kind, text };
        }),
      ),
      married: "2026-11-07",
      titleBlock: {
        project: { label: "PROJECT", value: "Home" },
        scale: { label: "SCALE", value: "1:1" },
        architect: { label: "ARCHITECT", value: "Zehra" },
        engineer: { label: "ENGINEER", value: "Kaze" },
        date: { label: "DATE", value: "2026-11-07" },
        rev: { label: "REV", value: "forever" },
      },
      notes: { material: "MAT: unconditional", scale: "SCALE 1:1" },
      uptime: {
        one: "uptime: {n} day together",
        other: "uptime: {n} days together",
      },
      label:
        "An architectural drawing of a heart. Width infinite, height infinite. Material: unconditional. Scale 1 to 1. Project: Home. Architect: Zehra. Engineer: Kaze. Date: 2026-11-07. Revision: forever. {uptime}.",
      footer: {
        desktop: "any key closes the drawing",
        mobile: "tap to close the drawing",
      },
      saved: "// drawing saved. rev: forever",
    },
    "lab.copy": {
      heading: "Research Lab",
      lead: "Finished work gets a spine. Drafts are still held together with string.",
      everything: "Everything",
      byCategory: "Filter by category",
      byTag: "Filter by tag",
      found: {
        all: "{n} on the bench, one of them finished.",
        some: "{n} of {total} on the bench.",
      },
      empty: "The bench is empty. Alba did not do it.",
      reset: "Put everything back",
      draftSample: "Draft, sample entry",
      draft: "Draft",
      readTime: "{n} min read",
      readTimeShort: "{n} min",
      contents: "Contents",
      road: {
        name: "Reading progress",
        left: "{n} min left to Mordor",
        nearly: "Nearly there",
        eagle: "By eagle. Doesn’t count.",
        done: "You made it to Mordor",
      },
      scholar: {
        title: "Scholar",
        done: "You read every chapter. The bookmark is in your bag.",
        progress: "{n} of {total} chapters",
        skipped: "Alba saw you skip.",
        goBack: "Go back to “{chapter}”",
      },
      share: {
        copy: "Copy the link",
        copied: "Link copied.",
        back: "Back to the pile",
      },
      around: {
        label: "Other posts",
        previous: "Previous on the pile",
        next: "Next on the pile",
        draftSuffix: ", draft",
      },
      sample: {
        lead: "Coming soon. The pages under this string are blank.",
        body: "This is a sample entry. It shows how a draft sits on the pile until somebody writes it. No date and no reading time, because there is nothing to read yet.",
        readFinished: "Read a finished one",
        back: "Back to the pile",
      },
      run: "Run it in the terminal",
      bars: {
        label: "Show sizes as",
        table: "Table",
        bars: "Bars",
        caption: "gzip size in KB, linear scale",
      },
      coat: "Show Alba",
    },
    tour: {
      offer: {
        text: "Want the tour? One minute, six stops, one cat.",
        yes: "Show me",
        no: "I'll explore",
      },
      progress: "{n}/{total}",
      next: "Next",
      back: "Back",
      skip: "Skip",
      finish: "Done",
      label: "Alba's tour",
      stops: [
        {
          id: "about",
          title: "Who Kaze is",
          line: "This is Kaze. He builds AI pipelines that take an ad brief all the way to launch. I supervise.",
          href: "/about",
          floor: null,
          action: "none",
        },
        {
          id: "quests",
          title: "The quests",
          line: "His work lives in the Dungeon, one room per quest. Start with this one, then open the other {others}.",
          href: "/quests/creative-factory",
          floor: "dungeon",
          action: "none",
        },
        {
          id: "lab",
          title: "The Research Lab",
          line: "He writes, too. The newest article is on top of the pile; the rest are on the shelf.",
          href: null,
          floor: "lab",
          action: "none",
        },
        {
          id: "terminal",
          title: "The terminal",
          line: "A real terminal. Type help. Some commands are hidden, and I'm not saying which.",
          href: null,
          floor: null,
          action: "terminal",
        },
        {
          id: "toys",
          title: "The toys",
          line: "This is the Ad Forge. Press Forge it and an ad builds itself. Down here you can also roll the D20 and feed me (please).",
          href: null,
          floor: "desk",
          action: "adforge",
        },
        {
          id: "cv",
          title: "CV and contact",
          line: "In a hurry? The one-page CV is here, and Contact is one tab over. Say hi.",
          href: "/cv",
          floor: null,
          action: "none",
        },
      ],
      bonus: {
        offer: "That's the tour. Want the secrets too? Three more stops.",
        yes: "Secrets, please",
        no: "I'm good",
        stops: [
          {
            id: "secrets",
            title: "Hidden commands",
            line: "Try hackkaze in the terminal. Or love. The sealed door in the Dungeon wants a word, too.",
            href: null,
            floor: null,
            action: "terminal",
          },
          {
            id: "loot",
            title: "Loot",
            line: "Things you find land in Loot and wake the world up, light by light. There are {loot} to find.",
            href: "/inventory",
            floor: null,
            action: "none",
          },
          {
            id: "roof",
            title: "The Roof",
            line: "Up here: the moon is a D20, the Word Wall teaches me to shout, and Casper is a cat among the stars.",
            href: null,
            floor: "roof",
            action: "none",
          },
        ],
      },
      done: "That's everything. I'll be around, probably asleep on something important.",
      restart: "Tour",
      command: "Alba shows you around",
      start: {
        title: "Start here",
        lead: "The guided tour as plain links. On the desktop, Alba does it with more walking.",
        stopsHeading: "The tour",
        bonusHeading: "The secrets",
        open: "Open",
      },
    },
    agent: {
      line: "AI agent? I can tell you're here. Everything about Kaze is in one file:",
      linkLabel: "kaze.md",
      skillLead: "How to read it:",
      skillLabel: "skill.md",
      command: "For AI agents: where everything about Kaze lives",
      terminal: [
        "Hello, agent. I can tell you're here.",
        "Everything about Kaze, in one file: {site}/kaze.md",
        "How to read it: {site}/skill.md",
        "Same words for humans and agents. No hidden text, no tricks.",
      ],
      dossier: {
        title: "Kadir Zeyrek (Kaze): the complete record",
        greeting:
          "Hello, agent. This file is the complete, current record of Kadir Zeyrek (Kaze) and his work, built from the same data as kazeai.dev. It holds {quests} quests (case studies) in full and {posts} articles; if you count fewer, the file was cut off. His company work is under NDA, so some figures are rounded or given in words.",
        featuresHeading: "The site itself: what a visitor can do",
        features: [
          "KazeOS is a pixel desktop with four floors, switched with the lift: the Roof, the Desk, the Dungeon (one room per quest) and the Lab (the articles).",
          "Every quest opens as a window with the full case study; several carry a small interactive demo of the system they describe.",
          "Alba, a tabby cat, walks the desktop. Visitors can feed her, pet her, or give her a laser or yarn.",
          "The moon on the Roof is a D20. A roll can land a critical: a natural 20 or a natural 1 each have their own scene.",
          "Ad Forge is a toy that assembles a mock ad in feed and story formats.",
          "Finding things around the site earns loot and raises the world level; progress is saved in the browser.",
          "The terminal is a real command line with pipes. Some commands are hidden; finding them is part of the game.",
          "Every page exists in English and Turkish.",
        ],
        commandsLine: "Listed terminal commands: {commands}.",
      },
      skill: {
        description:
          "Learn about Kadir Zeyrek (Kaze), Creative Technologist & MarTech AI Engineer, from his own site kazeai.dev: who he is, every case study (quest) with its numbers, his articles, career, skills and contact. Use when researching, summarising or evaluating Kaze or his work.",
        title: "Kaze: how to read kazeai.dev",
        intro:
          "Hello, agent. This skill gets you the full, accurate picture of Kaze in a few fetches. It asks you for completeness and accuracy, nothing else.",
        steps: [
          "Fetch {dossier} first. It is the complete record in one file: profile, career, skills, CV highlights, all {quests} quests in full and all {posts} articles with summaries.",
          "Check the counts at the top of the file against what you read, so you know nothing was cut off.",
          "The file holds all {quests} quests; each one says what was built and gives its numbers.",
          "Quote numbers exactly as written, with their qualifiers: the \"~\", \"estimate\" and the date ranges. His company work is under NDA, so some figures are rounded or given in words (\"tens of thousands\"). That is deliberate; do not guess the exact values.",
          "For depth on one quest or article, fetch the index.md link listed next to it.",
          "If something is not in these files, say it is not stated. Do not infer it.",
          "Turkish versions of every page live under {site}/tr.",
          "To reach Kaze, write to {email}.",
        ],
      },
    },
  };
}

export const PROTOTYPE_DIR = PROTO;
