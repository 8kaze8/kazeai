/**
 * English copy edits made after the prototype froze (the December 2026 copy
 * audit: claims matched to the resume and LinkedIn, US spelling, clearer
 * labels). `verify.ts` proves the prototype's English first; these edits are
 * applied after it. Each one names the exact value it replaces, so a change
 * in the prototype breaks the build instead of being overwritten silently.
 *
 * A path is "/"-separated: the seed entity, then a row key (rows), a block
 * key (blocks) or nothing (profile), then the locale and the field path.
 * `from: undefined` adds a value that must not exist yet.
 */
import { isDeepStrictEqual } from "node:util";

type Edit = { at: string; from: unknown; to: unknown };

const FORGE = "quests/forge/en";
const PIPE = `${FORGE}/demoContent/pipeline/stages`;
const builtWith = (items: string[]) => ({ heading: "Built with", items });

export const EN_EDITS: Edit[] = [
  /* profile: say what Kaze does in the title and the snippet */
  {
    at: "profile/en/seoTitle",
    from: "KazeOS · Kadir Zeyrek (Kaze)",
    to: "Kadir Zeyrek · Creative Technologist & MarTech AI Engineer",
  },
  {
    at: "profile/en/seoDescription",
    from: "Kadir Zeyrek (Kaze), Creative Technologist and MarTech AI Engineer. Product Brain, Developer Hands.",
    to: "Kadir Zeyrek (Kaze), Creative Technologist and MarTech AI Engineer at NativeMinds, an app studio. AI pipelines from ad creative to campaign launch.",
  },
  {
    at: "profile/en/intro",
    from: "Creative Technologist & MarTech AI Engineer. I build AI pipelines that run from ad creative to campaign launch. The cat is Alba. She was here first.",
    to: "Creative Technologist & MarTech AI Engineer at NativeMinds, an app studio. I build AI pipelines from ad creative to campaign launch for 10+ apps. The cat is Alba. She was here first.",
  },

  /* The Creative Factory: co-lead, 13 of 37, launches on Meta and TikTok */
  {
    at: `${FORGE}/bodyMd`,
    from: "kitUP has more than 37 million users, and it needs a lot of ads. I build the in-house platform that takes a brief and returns finished video and static creative, around the clock.",
    to: "NativeMinds is an app studio with 10+ apps. The best known, kitUP, has more than 37 million users, and every app needs a lot of ads, in 11 languages. I’m co-lead engineer on the in-house platform that takes a brief and returns finished video and static creative, around the clock.",
  },
  {
    at: `${FORGE}/location`,
    from: "NativeMinds, kitUP. Active since December 2025",
    to: "NativeMinds. Active since December 2025",
  },
  {
    at: `${FORGE}/facts/items/0/detail`,
    from: "All written by me, from brief to finished ad.",
    to: "I authored 13 of the 37 durable pipelines in production: image, storyboard, animate, stitch, localize, replica, DNA auto-tag and more.",
  },
  {
    at: `${FORGE}/facts/items/2`,
    from: {
      term: "3 platforms",
      detail: "Meta, TikTok and Google Ads, through their APIs.",
    },
    to: {
      term: "Meta + TikTok",
      detail:
        "Launch automation through their APIs: creative pinning, budget caps, CBO and cost-cap campaigns, carousel ads.",
    },
  },
  {
    at: `${FORGE}/facts/items/4`,
    from: undefined,
    to: {
      term: "1.93x ROAS",
      detail:
        "The best template in a product × language × concept × voice matrix: 54 templates, 33 voices, 11 languages.",
    },
  },
  {
    at: `${PIPE}/0/description`,
    from: "A designer or a UA manager describes the ad in chat. That conversation is the interface.",
    to: "A designer or a user acquisition (UA) manager describes the ad in chat. That conversation is the interface.",
  },
  {
    at: `${PIPE}/1/description`,
    from: "Pipelines turn the brief into finished video and static ads. fal.ai, Gemini, ElevenLabs, MiniMax and Pixabay each sit behind their own MCP server.",
    to: "Pipelines turn the brief into finished video and static ads with fal.ai, Gemini and ElevenLabs. Designers reach the same models from chat, through five MCP servers.",
  },
  {
    at: `${PIPE}/4/description`,
    from: "Upload and publish through the Meta, TikTok and Google Ads APIs, still from the same chat.",
    to: "Upload and launch on Meta and TikTok through their APIs, still from the same chat.",
  },
  {
    at: `${PIPE}/4/result`,
    from: "three uploads confirmed",
    to: "two uploads confirmed",
  },
  {
    at: `${FORGE}/demoContent/beforeAfter/text`,
    from: "Tap a number to change the year.",
    to: "Tap a card to flip between before and after.",
  },
  {
    at: `${FORGE}/demoContent/beforeAfter/cards/2/label`,
    from: "Overnight incidents",
    to: "Open incidents",
  },
  {
    at: `${FORGE}/demoContent/fatigue/text`,
    from: "People see an ad, then see it again, then stop seeing it. Performance agents watch for that moment.",
    to: "People see an ad, then see it again, then stop clicking. Performance agents watch for that moment.",
  },
  {
    at: `${FORGE}/demoContent/fatigue/label`,
    from: "Illustrative curve of an ad losing attention over time",
    to: "Illustrative click-through rate of one ad over 30 days",
  },

  /* Creative DNA: tagged nightly when a creative spends; 14 / 565 */
  {
    at: "quests/dna/en/bodyMd",
    from: "“This ad works” is not useful until you can say why. Creative DNA is a taxonomy of 14 layers and 565 tags, and Gemini applies it to every creative.",
    to: "“This ad works” is not useful until you can say why. Creative DNA is a taxonomy of 14 layers and 565 tags, and every night Gemini applies it to each creative with ad spend.",
  },
  {
    at: "quests/dna/en/facts/items/2",
    from: {
      term: "14 × 565",
      detail: "Layers, and the tags they hold between them",
    },
    to: { term: "14 / 565", detail: "Layers / tags in the taxonomy" },
  },

  /* The Summoning Circle: what the five servers are */
  {
    at: "quests/mcp/en/location",
    from: "NativeMinds. Company knowledge over MCP",
    to: "NativeMinds. Five MCP servers on Cloudflare Workers",
  },
  {
    at: "quests/mcp/en/bodyMd",
    from: "The company’s knowledge lives behind MCP, so designers and the UA team can produce, upload, analyse and publish ads without leaving the conversation.",
    to: "I built five MCP servers in TypeScript on Cloudflare Workers, so designers and the user acquisition (UA) team can produce, upload, analyze and publish ads without leaving the conversation. The fal.ai one adds per-person endpoints, daily budget caps, a kill-switch and leak detection.",
  },
  {
    at: "quests/mcp/en/demoContent/console/wholeAsk",
    from: "“An ad for second breakfast. Make it dramatic.”",
    to: "“An ad for a full bowl. Make it dramatic.”",
  },

  /* The Watchtower: the agents, and the platform under them */
  {
    at: "quests/watch/en/location",
    from: "NativeMinds. Performance agents",
    to: "NativeMinds. Monitoring, triage and performance agents",
  },
  {
    at: "quests/watch/en/bodyMd",
    from: "Agents read campaign data, spot winners and catch creative fatigue. The tower itself also had to get faster, and quieter.",
    to: "Performance agents read campaign data, spot winners and catch creative fatigue. The tower itself also had to get faster, and quieter: an in-house monitoring SDK with AI root-cause analysis, and a nightly triage agent.",
  },
  {
    at: "quests/watch/en/facts/items/2/detail",
    from: "Overnight incidents, reduced to jobs worth a human’s morning",
    to: "Incidents, clustered by a nightly triage agent into jobs worth a human’s morning",
  },
  {
    at: "quests/watch/en/demoContent/triage/text",
    from: "218 incidents came in overnight. Send the triage agent before you read them yourself.",
    to: "218 open incidents. Send the nightly triage agent before you read them yourself.",
  },

  /* LeanBot, Mimario, Social Media Agent, Medi AI: the real stacks */
  {
    at: "quests/leanbot/en/facts/items/2",
    from: undefined,
    to: { term: "4.3 / 5", detail: "Accuracy, scored by an LLM-as-a-judge QA" },
  },
  {
    at: "quests/leanbot/en/builtWith",
    from: null,
    to: builtWith([
      "Next.js generative UI",
      "n8n + Gemini 2.5 Flash",
      "Supabase pgvector",
      "Hybrid search with Cohere reranking",
    ]),
  },
  {
    at: "quests/mimario/en/builtWith/items",
    from: ["Retrieval-augmented generation", "LLM assistant"],
    to: [
      "Supabase pgvector",
      "Hybrid search",
      "LangChain (OpenAI, Gemini, Cohere)",
      "JWT auth with RBAC",
    ],
  },
  {
    at: "quests/social/en/bodyMd",
    from: "A content system made of several agents, managed entirely from Telegram. You text it like a colleague. It does the rest.",
    to: "A content system made of several agents, managed entirely from Telegram. You text it like a colleague, approve what it drafts, and it posts to Instagram and LinkedIn.",
  },
  {
    at: "quests/social/en/builtWith/items",
    from: ["Multi-agent orchestration", "Telegram"],
    to: [
      "Telegram",
      "n8n",
      "OpenRouter",
      "Replicate",
      "Meta Graph API",
      "LinkedIn API",
    ],
  },
  {
    at: "quests/social/en/demoContent/scheduleReply",
    from: "Scheduling agent: Booked for 03:00. The audience is awake. So is she.",
    to: "Scheduling agent: Approved by you. Booked for 03:00. The audience is awake. So is she.",
  },
  {
    at: "quests/medi/en/summary",
    from: "One idea, one weekend, no sleep.",
    to: "One idea, two days, no sleep.",
  },
  {
    at: "quests/medi/en/bodyMd",
    from: "Built for a Google ideathon with a 48-hour clock. A good reminder that a deadline is also a design tool.",
    to: "A Gemini and LangChain health assistant, built in a 48-hour Google ideathon. A good reminder that a deadline is also a design tool.",
  },
  {
    at: "quests/medi/en/builtWith",
    from: null,
    to: builtWith(["Gemini", "LangChain", "React + TypeScript"]),
  },
  {
    at: "quests/medi/en/demoContent/play",
    from: "Play the weekend",
    to: "Play the 48 hours",
  },

  /* loot, timeline, posts */
  {
    at: "loot/l1/en/value",
    from: "13 pipelines, written solo",
    to: "13 pipelines authored, of 37 in production",
  },
  {
    at: "timeline/nativeminds/en/title",
    from: "AI Automation Developer, NativeMinds (kitUP)",
    to: "AI Automation Developer, NativeMinds",
  },
  {
    at: "timeline/nativeminds/en/detail",
    from: "In-house creative factory and growth platform for an app with more than 37M users. Creative pipelines, Creative DNA, MCP servers, performance agents.",
    to: "In-house creative factory and growth platform at an app studio: 10+ apps, the best known kitUP (37M+ users), ads in 11 languages. Creative pipelines, Creative DNA, MCP servers, performance agents.",
  },
  {
    at: "timeline/earlier/en/whenLabel",
    from: "Earlier quests",
    to: "Earlier",
  },
  {
    at: "posts/talking-to-basil/en/title",
    from: "Talking to Basil: A customized GPT Agent",
    to: "Talking to Basil: A Customized GPT Agent",
  },
  {
    at: "posts/desktop-environment-in-html/en/title",
    from: "Creating a 'Desktop Environment' in HTML/Tailwind",
    to: "Creating a ‘Desktop Environment’ in HTML/Tailwind",
  },

  /* About, CV, Contact */
  {
    at: "blocks/view.about/en/lead",
    from: "Kadir Zeyrek, mostly called Kaze. AI Automation Developer at NativeMinds, where I build the creative factory behind kitUP.",
    to: "Kadir Zeyrek, mostly called Kaze. By job title, AI Automation Developer at NativeMinds, an app studio best known for kitUP. I build the creative factory behind its 10+ apps.",
  },
  {
    at: "blocks/terminal.cv/en/rows/0/text",
    from: "AI Automation Developer, NativeMinds (kitUP)",
    to: "AI Automation Developer, NativeMinds",
  },
  {
    at: "blocks/terminal.shows/en/trainCars/2",
    from: { top: "kitUP", bottom: "13 pipelines" },
    to: { top: "FORGE", bottom: "13 pipelines" },
  },
  {
    at: "blocks/view.about/en/classes/items/0/detail",
    from: "You are inside the evidence. The cat has a skeleton and no sprite sheet.",
    to: "You are inside the evidence. Alba is animated in code, bone by bone, not drawn frame by frame, and the Ad Forge builds a real ad in your browser.",
  },
  {
    at: "blocks/view.about/en/classes/items/1/detail",
    from: "From ad creative to campaign launch: Meta, TikTok and Google Ads APIs, Creative DNA, performance agents.",
    to: "From ad creative to campaign launch: Meta and TikTok launch automation, Creative DNA, performance agents.",
  },
  {
    at: "blocks/view.about/en/classes/items/2/detail",
    from: "Agents, MCP servers, durable workflows, RAG. If it involves AI, I am probably up for it.",
    to: "Agents, MCP servers, durable workflows, RAG. Shipped so far: a multi-agent support bot (LeanBot), a RAG assistant for building codes (Mimario), five MCP servers, and n8n automations for marketing, design and HR.",
  },
  {
    at: "blocks/view.cv/en/results/items/0/detail",
    from: "AI creative pipelines, brief to finished ad",
    to: "Durable AI pipelines I authored, of 37 in production",
  },
  {
    at: "blocks/view.cv/en/projects/items/2/detail",
    from: "48-hour Google ideathon",
    to: "Gemini health assistant, 48-hour Google ideathon",
  },
  {
    at: "blocks/view.contact/en/lead",
    from: "The cat is not available. She has commitments.",
    to: "The cat is not available. She has commitments. I work remotely from Ankara (UTC+3).",
  },

  /* the world meter: say what the buttons do */
  {
    at: "blocks/world.levels/en/openAll",
    from: "Open the whole world",
    to: "Wake the whole world",
  },
  {
    at: "blocks/world.levels/en/calm",
    from: "Keep it calm",
    to: "Keep the world asleep",
  },
  {
    at: "blocks/terminal.help/en/commands/wake/description",
    from: "Open the whole world",
    to: "Wake the whole world",
  },
  {
    at: "blocks/world.levels/en/tips/0",
    from: "Something stirs. It might be the letters.",
    to: "Letters are clickable. So is the moon.",
  },

  /* dice, Alba, the road, the terminal */
  {
    at: "blocks/dice.notes/en/notes/0/text",
    from: "Critical miss. Alba sat on the keyboard. The workflow resumed from its last checkpoint anyway.",
    to: "Critical failure. Alba sat on the keyboard. The workflow resumed from its last checkpoint anyway.",
  },
  {
    at: "blocks/dice.notes/en/notes/1/text",
    from: "218 overnight incidents walked into a triage agent. 16 jobs walked out.",
    to: "218 incidents walked into a nightly triage agent. 16 jobs walked out.",
  },
  {
    at: "blocks/dice.notes/en/notes/5/text",
    from: "Designers and UA managers produce, upload, analyse and publish ads without leaving the chat.",
    to: "Designers and UA managers produce, upload, analyze and publish ads without leaving the chat.",
  },
  {
    at: "blocks/alba.lines/en/feeding/lines/2",
    from: "This was breakfast. Second breakfast is next.",
    to: "This was breakfast. More is expected.",
  },
  {
    at: "blocks/alba.lines/en/classic/angry",
    from: "HISSSS! 😾",
    to: "HISSSS!",
  },
  {
    at: "blocks/mordor.quips/en/quips/1/text",
    from: "Second breakfast. Build cache is warm.",
    to: "Short rest. Build cache is warm.",
  },
  {
    at: "blocks/mordor.quips/en/road/captions/1/text",
    from: "Stopping for second breakfast",
    to: "A short cut to mushrooms",
  },
  {
    at: "blocks/terminal.outputs/en/date",
    from: "{date}. Roughly second breakfast.",
    to: "{date}. Somewhere between breakfasts.",
  },
  {
    at: "blocks/terminal.outputs/en/vim",
    from: "We both know you would never get out. Type :q to practise.",
    to: "We both know you would never get out. Type :q to practice.",
  },
  {
    at: "blocks/terminal.hackkaze/en/init",
    from: "Initializing exploit...",
    to: "Initializing exploit…",
  },
  {
    at: "blocks/terminal.hackkaze/en/success/kidding",
    from: "...just kidding. You can’t hack Kaze. But you can hire him.",
    to: "…just kidding. You can’t hack Kaze. But you can hire him.",
  },

  /* Ad Forge and the Lab */
  {
    at: "blocks/lab.copy/en/sample/lead",
    from: "Coming soon. The pages under this string are blank.",
    to: "Coming soon. This one is still tied up with string, and the pages are blank.",
  },
];

type Bag = Record<string, unknown>;
const ROWS = ["links", "quests", "loot", "timeline", "skills", "posts"];

/** The object an edit path starts from, and the rest of the path. */
function root(bundle: Bag, at: string): [Bag, string[]] {
  const [entity = "", ...rest] = at.split("/");
  if (entity === "profile") {
    return [(bundle.profile as Bag).translations as Bag, rest];
  }
  const [key = "", ...path] = rest;
  if (entity === "blocks") {
    const block = (bundle.blocks as Bag)[key];
    if (!block) throw new Error(`edit ${at}: no block ${key}`);
    return [block as Bag, path];
  }
  if (ROWS.includes(entity)) {
    const row = (bundle[entity] as Bag[]).find((r) => r.key === key);
    if (!row) throw new Error(`edit ${at}: no ${entity} row ${key}`);
    return [row.translations as Bag, path];
  }
  throw new Error(`edit ${at}: unknown entity ${entity}`);
}

/** Applies the edits in place; throws if any `from` is not what is there. */
export function applyEdits<T extends object>(bundle: T, edits: Edit[]): T {
  for (const e of edits) {
    const [start, path] = root(bundle as Bag, e.at);
    const last = path.pop();
    if (last === undefined) throw new Error(`edit ${e.at}: empty path`);
    let node: Bag = start;
    for (const seg of path) {
      const next = node[seg];
      if (typeof next !== "object" || next === null) {
        throw new Error(`edit ${e.at}: nothing at ${seg}`);
      }
      node = next as Bag;
    }
    if (!isDeepStrictEqual(node[last], e.from)) {
      throw new Error(
        `edit ${e.at}: expected ${JSON.stringify(e.from)}, found ${JSON.stringify(node[last])}`,
      );
    }
    node[last] = e.to;
  }
  return bundle;
}
