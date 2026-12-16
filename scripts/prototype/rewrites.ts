/**
 * Whole-field English rewrites for the prototype's NativeMinds quests and
 * their loot (December 2026 content round: numbers from the company's
 * verified "site content" sheet of 2026-12-16 and the resume). Unlike
 * `edits.ts`, a rewrite replaces the field outright; the prototype's text
 * for these fields is superseded, not corrected. Turkish lives in `tr.ts`.
 */
import type { DemoContent } from "@/content/demo";
import type { QuestTranslationFields } from "@/content/quest";

type QuestFields = Partial<
  Pick<
    QuestTranslationFields,
    "location" | "summary" | "headlineMetric" | "bodyMd" | "facts"
  >
> & { demoContent?: unknown };

/**
 * The Watchtower's demo after the December 2026 rework: the Sentinel's
 * board replaces the night triage (which moved to The Night Watch); the
 * dashboard race is the prototype's.
 */
const WATCH_DEMO: DemoContent<"watch"> = {
  sentinel: {
    heading: "The Sentinel's round",
    text: "Eight ad sets, three rules, five safeguards. Run the Sentinel: it reads, decides, logs, and only then acts.",
    money: "${n}",
    ratio: "{n}×",
    decimal: ".",
    target: { cpa: 10, roas: 1, label: "Target: CPA {cpa}, ROAS {roas}" },
    rules: {
      heading: "The rules, in plain words",
      pause: "IF CPA > {cpa} AND spend > {spend} THEN pause",
      scale: "IF ROAS > {roas} THEN suggest +20% budget",
      notify: "IF CPA > {cpa} OR ROAS < {roas} THEN notify",
    },
    cap: 2,
    sets: [
      { name: "Set A", cpa: 8, roas: 1.3, spend: 40, winner: false },
      { name: "Set B", cpa: 6, roas: 1.9, spend: 60, winner: false },
      { name: "Set C", cpa: 16, roas: 0.6, spend: 45, winner: false },
      { name: "Set D", cpa: 14, roas: 0.8, spend: 12, winner: false },
      { name: "Set E", cpa: 19, roas: 0.5, spend: 38, winner: false },
      { name: "Set F", cpa: 13, roas: 1.7, spend: 70, winner: true },
      { name: "Set G", cpa: 12, roas: 0.9, spend: 26, winner: false },
      { name: "Set H", cpa: 9, roas: 1.1, spend: 30, winner: false },
    ],
    boardLabel: "Eight toy ad sets and the Sentinel's verdict on each",
    columns: {
      set: "Set",
      cpa: "CPA",
      roas: "ROAS",
      spend: "Spend",
      verdict: "Verdict",
    },
    winner: "winner",
    verdicts: {
      ok: { tag: "OK", log: "no rule matched" },
      pause: {
        tag: "Paused",
        log: "paused: CPA over target, spend over 2× target",
      },
      scale: {
        tag: "Suggest +20%",
        log: "suggested +20% budget. A human approves.",
      },
      notify: {
        tag: "Notified",
        log: "over target, too little spend to judge: team notified",
      },
      protected: {
        tag: "Protected",
        log: "pause rule matched, but it is a winner: kept live, team notified",
      },
      capped: {
        tag: "Held: cap",
        log: "pause rule matched, but the action cap is used up: waits for the next run",
      },
      braked: {
        tag: "Braked",
        log: "rule matched again, but it changed last run: the loop brake holds it",
      },
      paused: { tag: "Paused", log: "stays paused" },
      pending: {
        tag: "Awaiting human",
        log: "the suggestion is still waiting for a human",
      },
      approved: {
        tag: "+20% approved",
        log: "a human approved +20% budget",
      },
    },
    shadow: {
      pause: {
        tag: "Would pause",
        log: "shadow mode: would pause. Nothing touched.",
      },
      scale: {
        tag: "Would suggest",
        log: "shadow mode: would suggest +20% budget",
      },
    },
    steps: ["Read", "Decide", "Log", "Act"],
    clock: {
      start: 540,
      every: 15,
      label: "Sentinel clock",
      next: "next run {time}",
    },
    controls: {
      run: "Run the Sentinel",
      auto: "Every 15 min, sped up",
      shadow: "Shadow mode",
      kill: "Kill-switch",
      reset: "Reset the board",
      approve: "Approve +20% for {set}",
    },
    status: {
      idle: "Eight sets live. Nothing read yet.",
      reading: "Reading CPA, ROAS and spend…",
      deciding: "Checking every set against the rules…",
      logging: "Writing every verdict to the run log…",
      acting: "Acting on what the safeguards allow…",
      done: "{time} run logged. Paused: {n}.",
      shadow:
        "{time} shadow run logged. Would have paused: {n}. Nothing changed.",
      killed: "{time}: the kill-switch is on. Nothing read, nothing touched.",
      approved: "A human approved +20% for {set}.",
      reset: "Board reset. Everything is live again.",
    },
    log: {
      heading: "Run log",
      empty: "Empty. Run the Sentinel.",
      run: "{time} · read {n} sets",
      line: "{time} · {set}: {what}",
      killed: "{time} · kill-switch on, run skipped",
    },
    note: "The sets, the numbers and the cap of 2 are toys. The 15-minute cadence, the four steps and the five safeguards are real.",
  },
  race: {
    heading: "Dashboard load, at true speed",
    before: { label: "Before", value: "9 s", seconds: 9 },
    after: { label: "After", value: "0.7 s", seconds: 0.7 },
    button: "Race them",
  },
};

export const QUEST_REWRITES: Record<string, QuestFields> = {
  forge: {
    location: "NativeMinds. Active since December 2025",
    headlineMetric: "15K+ AI creatives",
    bodyMd:
      "NativeMinds is an app studio with a portfolio of 30 brands and products. The best known, kitUP, has more than 37 million users, and all of them need a lot of ads, in 20+ languages. I’m co-lead engineer on the in-house Marketing OS that takes a brief and returns finished video and static creative, around the clock.",
    facts: {
      heading: "What is real",
      items: [
        {
          term: "~1,000 → 8,200",
          detail:
            "Creatives a month, before and after (November 2026 against the 12-month median). Counted the strict way, creatives actually tested: 2.8×.",
        },
        {
          term: "~6 min",
          detail:
            "From brief to a finished static ad (median run). A storyboarded video takes about 51 minutes.",
        },
        {
          term: "19 lines",
          detail:
            "Durable, resumable production pipelines: 24,417 runs between April and December 2026.",
        },
        {
          term: "72% → 98.5%",
          detail: "Run success, April to November 2026.",
        },
        {
          term: "90%+ cheaper",
          detail:
            "Per creative, against making it by hand. An estimate: 30 minutes of manual work per creative at an assumed hourly rate, failed runs included.",
        },
        {
          term: "~2,500 h",
          detail:
            "Of manual work a month, automated across the marketing system. An estimate; the range is 1,100–4,700 hours.",
        },
      ],
    },
  },
  dna: {
    headlineMetric: "~74K creatives",
    bodyMd:
      "“This ad works” is not useful until you can say why. Creative DNA tags every creative on 14 layers, grouped into 6 super-layers, from a taxonomy of 565 tags, and every night an agent tags the new ones. Then the question gets interesting: which layers win, and which combinations win together?",
    facts: {
      heading: "So far",
      items: [
        { term: "~74K", detail: "Creatives tagged, with 94K+ analyses." },
        {
          term: "14 / 6",
          detail: "Layers / super-layers, from a taxonomy of 565 tags.",
        },
        {
          term: "~1.6–1.9×",
          detail:
            "LTV4 ROAS of the best DNA combinations, against the average.",
        },
        {
          term: "~15 points",
          detail:
            "How far a question hook trails on win rate. A correlation, not a cause: products are mixed and only creatives with a verdict count.",
        },
        { term: "~$0.07", detail: "Per video, to tag it with Gemini." },
      ],
    },
  },
  mcp: {
    location: "NativeMinds. The company Knowledge Base, over MCP",
    summary: "Every employee’s Claude, plugged into the marketing system.",
    headlineMetric: "~115 tools",
    bodyMd:
      "Every employee connects their own Claude to the company Knowledge Base over MCP. As its admin, I opened every capability of the Marketing OS to it: launching ads, changing rules, uploading creatives, scanning rivals. Every write goes plan, human approval, apply, with seven days to undo. Next to it run five MCP servers I built on Cloudflare Workers for the designers.",
    facts: {
      heading: "In use",
      items: [
        {
          term: "~115 tools",
          detail:
            "Opened to the Knowledge Base from the Marketing OS (an approximate count).",
        },
        {
          term: "891 + 3,327",
          detail:
            "Ad launches, and budget or status changes by the UA team, made by talking to Claude.",
        },
        { term: "18 skills", detail: "Company standards I own." },
        {
          term: "67 PRs",
          detail: "To the Knowledge Base repo, about 47% of all of them.",
        },
        {
          term: "7 days",
          detail:
            "To undo any write. Permissions are role-based, and every action is logged per person.",
        },
        {
          term: "5 servers",
          detail:
            "MCP servers on Cloudflare Workers for 13 designers: fal.ai, Gemini, ElevenLabs, MiniMax, Pixabay. The fal.ai one has per-person endpoints, daily budget caps, a kill-switch and leak detection.",
        },
      ],
    },
  },
  watch: {
    location: "NativeMinds. Performance rules, every 15 minutes",
    summary: "An agent that reads the numbers every fifteen minutes.",
    headlineMetric: "22 ad accounts",
    bodyMd:
      "Every fifteen minutes the Sentinel reads the metrics of every ad set and campaign, checks them against the rules, and pauses, scales or reports. The UA team writes those rules by talking to Claude: plan, approve, apply, and undo if needed. Automation protects the winners and suggests the opportunities; a human still decides the budget.",
    facts: {
      heading: "On the record",
      items: [
        {
          term: "Every 15 min",
          detail: "The Sentinel runs: read, decide, log, act.",
        },
        {
          term: "5,099",
          detail: "Ad sets and campaigns it managed, across 22 ad accounts.",
        },
        {
          term: "5 safeguards",
          detail:
            "Kill-switch, shadow mode, a cap on actions, winner protection and a loop brake.",
        },
        {
          term: "Every 6 h",
          detail: "A verdict engine re-scores every creative in the library.",
        },
        { term: "9 s → 0.7 s", detail: "Dashboard load." },
      ],
    },
    demoContent: WATCH_DEMO,
  },
};

/** Loot that moved or changed with the quests above. */
export const LOOT_REWRITES: Record<
  string,
  { questKey?: string; name?: string; value?: string }
> = {
  l1: {
    name: "Hammer of Eight Thousand",
    value: "Creatives a month: ~1,000 to 8,200",
  },
  l2: { value: "14 layers on ~74K creatives" },
  l3: { value: "~115 tools in the company Knowledge Base" },
  l5: { questKey: "forge", value: "Pipeline runs: 72% to 98.5% success" },
};

type Bundle = {
  quests: { key: string; translations: Record<string, object> }[];
  loot: {
    key: string;
    questKey: string | null;
    translations: Record<string, object>;
  }[];
};

export function applyRewrites(en: Bundle): void {
  for (const [key, fields] of Object.entries(QUEST_REWRITES)) {
    const q = en.quests.find((x) => x.key === key);
    if (!q?.translations.en) throw new Error(`rewrite: no quest ${key}`);
    Object.assign(q.translations.en, fields);
  }
  for (const [key, { questKey, ...text }] of Object.entries(LOOT_REWRITES)) {
    const l = en.loot.find((x) => x.key === key);
    if (!l?.translations.en) throw new Error(`rewrite: no loot ${key}`);
    if (questKey) l.questKey = questKey;
    Object.assign(l.translations.en, text);
  }
}
