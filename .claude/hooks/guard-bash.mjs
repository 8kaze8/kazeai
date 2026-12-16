// PreToolUse (Bash): command-level guards.
import { execFileSync } from "node:child_process";
import { ask, deny, ICLOUD_REPO, input, ROOT } from "./lib.mjs";

const { tool_input: t = {} } = input();
const cmd = String(t.command ?? "");
if (!cmd) process.exit(0);

// Secrets: never print env files or keys.
if (
  /\b(cat|less|more|head|tail|bat|nl|strings)\b[^|;&]*\.env(\.[\w-]+)?\b(?!\.example)/.test(cmd) ||
  /\bprintenv\b|\benv\s*($|\|)/.test(cmd) ||
  /echo\s+[^|;&]*\$\{?(SUPABASE|PG|VERCEL|INDEXNOW|ANTHROPIC|OPENAI)[A-Z_]*(KEY|SECRET|TOKEN|PASSWORD)/.test(cmd)
)
  deny("That would print secrets. Read only the keys you need with grep -c or check names, never values.");

if (cmd.includes(ICLOUD_REPO) && /\b(git|npm|npx|node|rm|mv|cp)\b/.test(cmd) && !/\bls\b|\bfind\b/.test(cmd))
  deny(`${ICLOUD_REPO} is the stale iCloud copy. Use ${ROOT}.`);

if (/\brm\s+-[a-zA-Z]*r[a-zA-Z]*f?\s+(\/|~|\.|\$HOME)(\s|$)/.test(cmd))
  deny("Refusing a recursive delete of a root/home/repo directory.");

if (/\bgit\s+push\b/.test(cmd)) {
  if (/--force\b|\s-f\b/.test(cmd))
    ask("Force-push rewrites history. Only with Kaze's explicit OK (e.g. a rollback).");
  if (/\bmain\b/.test(cmd))
    ask("Pushing to main deploys PRODUCTION (kazeai.dev). Confirm Kaze approved this release and the live DB is migrated + seeded.");
  // Seed/migration changes must reach the live DB before code: previews build against it.
  if (!/KAZE_LIVE_SEEDED=1/.test(cmd)) {
    let changed = "";
    try {
      const branch = execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: ROOT }).toString().trim();
      changed = execFileSync("git", ["diff", "--name-only", `origin/${branch}...HEAD`, "--", "supabase/seed", "supabase/migrations"], { cwd: ROOT }).toString().trim();
    } catch {}
    if (changed)
      deny(
        `These seed/migration files changed since origin:\n${changed}\nApply migrations (supabase db push) and seed the live DB first (kazeai-content skill, "Live DB"), then re-run the push prefixed with KAZE_LIVE_SEEDED=1.`,
      );
  }
}
process.exit(0);
