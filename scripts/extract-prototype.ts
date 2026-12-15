/**
 * Regenerates supabase/seed/*.json from the frozen prototype + the Turkish
 * translation.
 *
 *   npm run db:extract            write the seed files
 *   npm run db:extract -- --check exit 1 if the files are out of date
 *
 * English is the prototype verbatim (scripts/prototype/en.ts, proven by
 * verify.ts); Turkish is written by hand in scripts/prototype/tr.ts.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { format } from "prettier";
import { SEED_FILES } from "@/content/seed";
import { buildSeed } from "./prototype/build";
import { ALLOWED } from "./prototype/verify";
import { ROOT } from "./prototype/sandbox";

const SEED_DIR = path.join(ROOT, "supabase/seed");
const check = process.argv.includes("--check");

const { bundle, mismatches } = buildSeed();

if (mismatches.length) {
  console.error("English strings that are not in the prototype:");
  for (const m of mismatches) console.error(`  ${m.path}: "${m.fragment}"`);
  process.exit(1);
}

let stale = 0;
mkdirSync(SEED_DIR, { recursive: true });
for (const name of SEED_FILES) {
  const file = path.join(SEED_DIR, `${name}.json`);
  // Formatted exactly as `npm run format` would, so formatting never drifts.
  const json = await format(JSON.stringify(bundle[name]), { filepath: file });
  if (check) {
    let current = "";
    try {
      current = readFileSync(file, "utf8");
    } catch {
      // missing counts as stale
    }
    if (current !== json) {
      console.error(`stale: supabase/seed/${name}.json`);
      stale++;
    }
  } else {
    writeFileSync(file, json);
  }
}

const count = (rows: { translations: Record<string, unknown> }[]) =>
  `${rows.length} (en ${rows.filter((r) => r.translations.en).length}, tr ${rows.filter((r) => r.translations.tr).length})`;
console.log(
  [
    `profile: 1 (${Object.keys(bundle.profile.translations).join(", ")})`,
    `links: ${count(bundle.links)}`,
    `quests: ${count(bundle.quests)}`,
    `loot: ${count(bundle.loot)}`,
    `timeline: ${count(bundle.timeline)}`,
    `skills: ${count(bundle.skills)}`,
    `posts: ${count(bundle.posts)}`,
    `blocks: ${Object.keys(bundle.blocks).length} (tr ${Object.values(bundle.blocks).filter((b) => b.tr).length})`,
    `english verified verbatim; ${Object.keys(ALLOWED).length} documented exceptions`,
  ].join("\n"),
);
if (check && stale) process.exit(1);
console.log(check ? "seed files are up to date" : `wrote ${SEED_DIR}`);
