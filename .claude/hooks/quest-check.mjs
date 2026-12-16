// Cross-file consistency for quests (kazeai-quest skill). Usage: node quest-check.mjs
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./lib.mjs";
import { ndaHits } from "./nda.mjs";

const read = (f) => readFileSync(path.join(ROOT, f), "utf8");
const errs = [];

const index = read("scripts/prototype/added/index.ts");
const added = [...index.matchAll(/^import \{ (\w+) \} from "\.\/(\w+)";/gm)].map((m) => m[2]);
const dungeon = [...index.matchAll(/^\s+(\w+): \{ sortOrder: (\d+), roomSpan: (\d+) \}/gm)].map((m) => ({ key: m[1], order: +m[2], span: +m[3] }));
const demoTs = read("src/content/demo.ts");
const demoKeys = [...(/DEMO_KEYS = \[([\s\S]*?)\] as const/.exec(demoTs)?.[1] ?? "").matchAll(/"(\w+)"/g)].map((m) => m[1]);
const registry = read("src/features/quests/demos/registry.ts");
const pixels = read("src/features/os/ui/pixels.ts");
const options = read("src/features/admin/model/options.ts");
const merge = read("scripts/prototype/added/merge.ts");
const lootOrder = [...(/LOOT_ORDER = \[([\s\S]*?)\];/.exec(merge)?.[1] ?? "").matchAll(/"(\w+)"/g)].map((m) => m[1]);
const migrations = readdirSync(path.join(ROOT, "supabase/migrations")).map((f) => read(`supabase/migrations/${f}`)).join("\n");

for (const key of added) {
  const file = read(`scripts/prototype/added/${key}.ts`);
  if (!/demoKey: "(\w+)"/.test(file)) continue; // not a quest file (e.g. shout.ts)
  const demoKey = /demoKey: "(\w+)"/.exec(file)[1];
  const icon = /icon: "([\w-]+)"/.exec(file)?.[1];
  if (!demoKeys.includes(demoKey)) errs.push(`${key}: demo key "${demoKey}" missing from DEMO_KEYS (src/content/demo.ts)`);
  if (!new RegExp(`${demoKey}DemoSchema`).test(demoTs)) errs.push(`${key}: ${demoKey}DemoSchema not wired in src/content/demo.ts`);
  if (!new RegExp(`\\b${demoKey}: \\(\\) => import`).test(registry)) errs.push(`${key}: no lazy entry in demos/registry.ts`);
  if (!new RegExp(`add value if not exists '${demoKey}'`).test(migrations) && !/create type public\.demo_key[\s\S]*?'${demoKey}'/.test(migrations)) errs.push(`${key}: no migration adds demo_key '${demoKey}'`);
  if (icon && !new RegExp(`\\n  "?${icon}"?: \\[`).test(pixels)) errs.push(`${key}: icon "${icon}" missing from PIX (src/features/os/ui/pixels.ts)`);
  if (icon && !new RegExp(`"${icon}"`).test(options)) errs.push(`${key}: icon "${icon}" missing from ICON_KEYS (admin options)`);
  if (!dungeon.some((d) => d.key === key)) errs.push(`${key}: no place in DUNGEON (added/index.ts)`);
  for (const m of file.matchAll(/key: "(l\d+)"/g)) if (!lootOrder.includes(m[1])) errs.push(`${key}: loot ${m[1]} missing from LOOT_ORDER (added/merge.ts)`);
  for (const lang of ["en", "tr"]) {
    const block = new RegExp(`\\n  ${lang}: \\{([\\s\\S]*?)\\n  \\},`).exec(file)?.[1] ?? "";
    if (!block) errs.push(`${key}: no ${lang} translation`);
    if (/demoContent: \{\}/.test(block)) errs.push(`${key} ${lang}: demoContent is empty`);
  }
}

// Dungeon rows: spans in order + the Sealed Door (3) must pack into rows of exactly 12.
const spans = [...dungeon].sort((a, b) => a.order - b.order).map((d) => d.span).concat(3);
let row = 0;
for (const s of spans) {
  if (![3, 4, 5, 7].includes(s)) errs.push(`roomSpan ${s} not in 3|4|5|7`);
  row += s;
  if (row === 12) row = 0;
  else if (row > 12) { errs.push(`Dungeon rows don't add up to 12 (spans in order: ${spans.join(",")}, door last)`); break; }
}
if (row !== 0) errs.push(`last Dungeon row sums to ${row}, not 12 (spans: ${spans.join(",")}, door last)`);
const rowsCount = spans.reduce((a, s) => a + s, 0) / 12;
const css = read("src/styles/shell.css");
const cssRows = +(/\.map \{[\s\S]*?grid-template-rows: repeat\((\d+)/.exec(css)?.[1] ?? 0);
if (Number.isInteger(rowsCount) && cssRows && cssRows !== rowsCount) errs.push(`shell.css .map has ${cssRows} rows but the Dungeon needs ${rowsCount}`);

// Confidential figures must not reach the site (public-safe.md).
for (const f of [...added.map((k) => `scripts/prototype/added/${k}.ts`), "scripts/prototype/rewrites.ts", "scripts/prototype/seo.ts"]) {
  for (const h of ndaHits(read(f))) errs.push(`${f}: confidential figure (public-safe.md): ${h}`);
}

if (errs.length) {
  console.log(`quest-check (kazeai-quest skill):\n${errs.join("\n")}`);
  process.exit(1);
}
