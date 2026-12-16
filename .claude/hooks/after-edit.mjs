// PostToolUse (Edit|Write|MultiEdit): format, size limits, and the content linters.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { feedback, input, rel, ROOT } from "./lib.mjs";

const { tool_input: t = {} } = input();
const file = t.file_path ?? "";
if (!file) process.exit(0);
const abs = path.resolve(file);
if (!abs.startsWith(ROOT + "/") || !existsSync(abs)) process.exit(0);
const r = rel(abs);
const problems = [];

// 1. Prettier (80 cols, double quotes) on the file types the repo formats.
if (/\.(tsx?|mjs|css|json|md)$/.test(r) && !r.startsWith("supabase/seed/") && !r.startsWith("content/blog/")) {
  try {
    execFileSync("npx", ["prettier", "--write", "--log-level", "warn", abs], { cwd: ROOT, stdio: "pipe" });
  } catch (e) {
    problems.push(`prettier failed on ${r}: ${String(e.stderr ?? e).slice(0, 300)}`);
  }
}

// 2. Size limits (keep files focused; split before they grow past these).
const LIMITS = [
  [/^src\/.*\.tsx$/, 400, "lines", "React component: split into smaller components/files (demos: Demo.tsx + parts + model.ts)."],
  [/^src\/.*\.ts$/, 500, "lines", "Module too long: split by responsibility."],
  [/^src\/.*\.(css)$/, 900, "lines", "Stylesheet too long: move feature styles into a CSS Module next to the feature."],
  [/^e2e\/.*\.ts$/, 1100, "lines", "Spec too long: split by feature."],
  [/^scripts\/prototype\/added\/.*\.ts$/, 700, "lines", "One quest/feature per file."],
  [/^content\/blog\/.*\.md$/, 2600, "words", "Post too long (target 1,100–1,800 words EN)."],
  [/^public\/.*\.(png|jpe?g|webp|avif|gif|svg)$/, 300 * 1024, "bytes", "Image too heavy: compress (AVIF/WebP) or resize."],
];
for (const [re, max, unit, why] of LIMITS) {
  if (!re.test(r)) continue;
  let n;
  if (unit === "bytes") n = statSync(abs).size;
  else {
    const text = readFileSync(abs, "utf8");
    n = unit === "lines" ? text.split("\n").length : text.split(/\s+/).filter(Boolean).length;
  }
  if (n > max) problems.push(`${r}: ${n} ${unit} > ${max}. ${why}`);
}

// 3. Content linters.
const run = (script, args) => {
  const res = spawnSync("node", [path.join(ROOT, ".claude/hooks", script), ...args], { cwd: ROOT, encoding: "utf8" });
  if (res.status !== 0) problems.push((res.stdout + res.stderr).trim());
};
if (/^content\/blog\/.*\.md$/.test(r)) run("blog-lint.mjs", [abs]);
if (
  /^scripts\/prototype\/added\/.*\.ts$/.test(r) ||
  /^src\/content\/(demo\.ts|demos\/)/.test(r) ||
  r === "src/features/os/ui/pixels.ts" ||
  r === "src/features/quests/demos/registry.ts" ||
  r === "src/features/admin/model/options.ts"
)
  run("quest-check.mjs", []);

feedback(problems);
