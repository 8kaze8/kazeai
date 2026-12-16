// Lints Research Lab posts (content/blog/*.md). Usage: node blog-lint.mjs <files…>
// Exit 1 with a report if anything breaks the kazeai-blog rules.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./lib.mjs";
import { ndaHits } from "./nda.mjs";

const DIR = path.join(ROOT, "content/blog");
const TAGS = new Set("#AI #AGENTS #MCP #ADS #N8N #AUTOMATION #CREATIVE #VIDEO #COST #CODE #RAG #LOCALIZATION #WORKFLOWS #DESIGN".split(" "));
const CATS = {
  en: ["AI Agents", "MarTech", "Creative Technology", "Automation", "Engineering"],
  tr: ["AI Agent'ları", "MarTech", "Kreatif Teknoloji", "Otomasyon", "Mühendislik"],
};
const KEYS = ["key", "slug", "title", "subtitle", "date", "category", "tags", "read_time", "seo_title", "seo_description"];
const QUEST_SLUGS = new Set("creative-factory cadapult creative-dna scrying-pool babel-gate summoning-circle watchtower night-watch treasury artificers-workshop guild-hall leanbot mimario social-media-agent medi-ai".split(" "));
const COMMANDS = /^(help|whoami|about|ls( \S+)?|quests|lab|open (forge|catapult|dna|scrying|babel|mcp|watch|night|treasury|workshop|guild|leanbot|mimario|social|medi)|cv|contact|loot|date|echo .+|neofetch|albasay .+|figlet .+|fortune|walk|roll d20|forge|feed alba|pet alba|\/|clear|donut|matrix|fire|pipes|aquarium|nyan|sl|laser|yarn|nap|wake|calm)( \| lolcat)?$/;
const BANNED_EN = ["delve", "tapestry", "intricate", "underscore", "showcase", "foster", "pivotal", "game-changer", "game changer", "revolutionize", "revolutionizes", "revolutionizing", "unlock the", "unleash", "harness the power", "landscape", "in the realm", "elevate", "seamless", "robust", "cutting-edge", "in conclusion", "it's important to note", "it is important to note", "let's explore", "let's dive", "deep dive", "dive into", "in today's fast-paced", "ever-evolving", "testament to", "plays a crucial role", "crucial role", "key takeaways", "it's worth noting", "i hope this helps", "synergy", "paradigm", "embark", "bustling", "meticulous", "holistic", "empower", "streamline"];
const BANNED_TR = ["günümüzün hızla", "oyunun kurallarını değiştiren", "oyunun kurallarını değiştirdi", "devrim niteliğinde", "keşfedelim", "önemli bir rol oynamaktadır", "büyük önem taşımaktadır", "unutmamak gerekir ki", "belirtmek gerekir ki", "dikkat edilmesi gereken nokta", "bu bağlamda", "sonuç olarak", "özetle", "kısacası", "sadece bir .* değil, aynı zamanda", "öne çıkanlar", "neden önemli"];
const SIZ = /(?<!\p{L})\p{L}+(yorsunuz|ıyorsunuz|iyorsunuz|sanız|seniz)(?!\p{L})|(?<!\p{L})(siz|size|sizin|sizi)(?!\p{L})/giu;

function parse(file) {
  const text = readFileSync(file, "utf8");
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  if (!m) return null;
  const meta = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i < 0) continue;
    const v = line.slice(i + 1).trim();
    try {
      meta[line.slice(0, i)] = v.startsWith("[") ? JSON.parse(v) : v.replace(/^"(.*)"$/, "$1");
    } catch {
      meta[line.slice(0, i)] = v;
    }
  }
  return { meta, body: m[2] };
}

const allSlugs = () => {
  const s = { en: new Set(), tr: new Set() };
  for (const f of readdirSync(DIR).filter((f) => f.endsWith(".md"))) {
    const p = parse(path.join(DIR, f));
    if (p) s[f.endsWith(".tr.md") ? "tr" : "en"].add(p.meta.slug);
  }
  return s;
};

function lint(file) {
  const errs = [];
  const name = path.basename(file);
  const lang = name.endsWith(".tr.md") ? "tr" : "en";
  const p = parse(file);
  if (!p) return [`${name}: no front matter (--- … ---)`];
  const { meta: m, body } = p;
  for (const k of KEYS) if (m[k] === undefined || m[k] === "") errs.push(`missing front matter "${k}"`);
  for (const k of Object.keys(m)) if (!KEYS.includes(k)) errs.push(`unknown front matter "${k}"`);
  const base = name.replace(/\.tr\.md$|\.md$/, "");
  if (m.key !== base) errs.push(`key "${m.key}" must equal the file name "${base}"`);
  if (lang === "en" && m.slug !== m.key) errs.push("English slug must equal key");
  if (m.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(m.slug)) errs.push(`slug "${m.slug}" must be ASCII kebab-case`);
  if (m.date && !/^\d{4}-\d{2}-\d{2}$/.test(m.date)) errs.push("date must be YYYY-MM-DD");
  if (m.category && !CATS[lang].includes(m.category)) errs.push(`category "${m.category}" not in ${CATS[lang].join(" | ")}`);
  if (!Array.isArray(m.tags) || m.tags.length < 2 || m.tags.length > 4) errs.push("tags: 2–4 as a JSON array");
  else for (const t of m.tags) if (!TAGS.has(t)) errs.push(`tag ${t} not allowed`);
  if (m.read_time && !/^\d+ min$/.test(m.read_time)) errs.push('read_time must be "<n> min"');
  if ((m.seo_title ?? "").length > 51) errs.push(`seo_title ${m.seo_title.length} > 51 (the page title adds " · KazeOS", 9 chars; Google shows ~60)`);
  if ((m.seo_description ?? "").length > 155) errs.push(`seo_description ${m.seo_description.length} > 155`);
  if ((m.subtitle ?? "").length > 300) errs.push("subtitle > 300");
  if ((m.title ?? "").length > 160) errs.push("title > 160");

  // pair
  const pair = path.join(DIR, lang === "en" ? `${base}.tr.md` : `${base}.md`);
  if (!existsSync(pair)) errs.push(`missing ${lang === "en" ? "Turkish" : "English"} twin ${path.basename(pair)}`);
  else {
    const q = parse(pair);
    if (q) {
      if (q.meta.date !== m.date) errs.push("date differs from its twin");
      if (JSON.stringify(q.meta.tags) !== JSON.stringify(m.tags)) errs.push("tags differ from its twin");
    }
  }

  // body
  const prose = body.replace(/```[\s\S]*?```/g, "").replace(/`[^`]*`/g, "");
  const words = prose.split(/\s+/).filter(Boolean).length;
  if (lang === "en" && (words < 1000 || words > 2000)) errs.push(`${words} words (EN target 1,100–1,800)`);
  if (lang === "tr" && (words < 800 || words > 1900)) errs.push(`${words} words (TR target ~900–1,600)`);
  if (/^# /m.test(prose)) errs.push("no # H1 in the body (the title is the H1); use ##");
  const cmds = [...body.matchAll(/:cmd\[([^\]]*)\]/g)].map((x) => x[1].trim());
  if (cmds.length < 2) errs.push(`:cmd[...] buttons: ${cmds.length} (need ≥ 2)`);
  for (const c of cmds) if (!COMMANDS.test(c)) errs.push(`:cmd[${c}] is not a known public terminal command`);
  const charts = [...body.matchAll(/^:::chart\{caption="([^"]*)"\}\n([\s\S]*?)\n:::$/gm)];
  if (charts.length !== 1) errs.push(`:::chart blocks: ${charts.length} (need exactly 1, closed by ::: on its own line)`);
  for (const [, cap, table] of charts) {
    if (cap.length > 80) errs.push(`chart caption ${cap.length} > 80 chars (renders as a plain table)`);
    const rows = table.trim().split("\n").filter((l) => l.startsWith("|")).slice(2);
    if (!rows.length) errs.push("chart has no table rows");
    for (const row of rows) {
      const cell = row.split("|")[2]?.trim() ?? "";
      if (!/^-?\d+(\.\d+)?$/.test(cell)) errs.push(`chart 2nd column must be a plain number, got "${cell}"`);
    }
  }
  if (/^\|\s*:::/m.test(body)) errs.push("a chart's closing ::: became a table row (Prettier?) — put ::: on its own line");
  const albas = [...body.matchAll(/:alba\[[^\]]*\]\{([^}]*)\}/g)];
  if (albas.length > 1) errs.push(`:alba used ${albas.length}× (max 1)`);
  for (const [, attrs] of albas) {
    if (!/coat=tabby/.test(attrs)) errs.push(":alba must use coat=tabby");
    const say = /say="([^"]*)"/.exec(attrs)?.[1];
    if (say && say.length > 40) errs.push(`:alba say ${say.length} > 40 chars`);
  }
  const em = (prose.match(/—/g) ?? []).length;
  if (em > 2) errs.push(`${em} em dashes (max 2)`);
  if (/[\p{L}\d)]![\s"”]/u.test(prose)) errs.push("exclamation mark in prose");
  if (/\p{Extended_Pictographic}/u.test(prose)) errs.push("emoji in prose");
  const low = prose.toLowerCase();
  for (const b of lang === "en" ? BANNED_EN : BANNED_TR)
    if (new RegExp(`(?<!\\p{L})${b}(?!\\p{L})`, "iu").test(low)) errs.push(`banned phrase: "${b}"`);
  if (/\bentegrai\b/i.test(body)) errs.push("never mention entegrai");
  for (const h of ndaHits(JSON.stringify(m) + "\n" + body)) errs.push(`confidential figure (public-safe.md): ${h}`);
  if (lang === "tr") {
    const hits = [...prose.matchAll(SIZ)].map((x) => x[0]).filter((w) => !/^(yalnız|henüz|kendiniz)$/i.test(w));
    if (hits.length) errs.push(`"siz" address (use "sen"): ${[...new Set(hits)].slice(0, 6).join(", ")}`);
  }

  // links
  const slugs = allSlugs();
  for (const [, href] of body.matchAll(/\]\((\/[^)\s#]*)/g)) {
    const q = /^\/(en|tr)\/quests\/([a-z0-9-]+)$/.exec(href);
    const r = /^\/(en|tr)\/research\/([a-z0-9-]+)$/.exec(href);
    if (q) {
      if (q[1] !== lang) errs.push(`link ${href} points to the other language`);
      if (!QUEST_SLUGS.has(q[2])) errs.push(`unknown quest slug in ${href}`);
    } else if (r) {
      if (r[1] !== lang) errs.push(`link ${href} points to the other language`);
      if (!slugs[r[1]].has(r[2])) errs.push(`no post with slug ${href}`);
    } else if (!/^\/(en|tr)(\/(about|cv|contact|archives|inventory|quests|research))?$/.test(href)) errs.push(`unknown site link ${href}`);
  }
  for (const [, href] of body.matchAll(/\]\((http:[^)]*)\)/g)) errs.push(`insecure link ${href}`);
  return errs.map((e) => `${name}: ${e}`);
}

const files = process.argv.slice(2).filter((f) => f.endsWith(".md"));
const out = files.flatMap(lint);
if (out.length) {
  console.log(`blog-lint (kazeai-blog skill rules):\n${out.join("\n")}`);
  process.exit(1);
}
