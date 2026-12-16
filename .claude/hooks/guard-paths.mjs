// PreToolUse (Edit|Write|MultiEdit|NotebookEdit): file-level guards.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { deny, ICLOUD_REPO, input, rel, ROOT } from "./lib.mjs";

const { tool_input: t = {} } = input();
const file = t.file_path ?? t.notebook_path ?? "";
if (!file) process.exit(0);
const abs = path.resolve(file);

if (abs.startsWith(ICLOUD_REPO + "/") || abs === ICLOUD_REPO)
  deny(
    `${ICLOUD_REPO} is the stale iCloud-evicted copy. Work in ${ROOT} (see .claude/skills/kazeai-content).`,
  );
if (!abs.startsWith(ROOT + "/")) process.exit(0);
const r = rel(abs);

if (/(^|\/)\.env(\.|$)/.test(path.basename(r)) && !r.endsWith(".env.example"))
  deny(`${r} holds secrets. Don't write it from a session; ask Kaze.`);
if (/^supabase\/seed\/.*\.json$/.test(r))
  deny(
    `${r} is generated. Change scripts/prototype/* or content/blog/* and run \`npm run db:extract\`.`,
  );
if (r === "scripts/prototype/verify.ts")
  deny(
    "verify.ts guards the prototype's English verbatim; don't loosen it. New English goes to scripts/prototype/added/ or rewrites.ts.",
  );
if (/^supabase\/migrations\/.+\.sql$/.test(r)) {
  let tracked = false;
  try {
    execFileSync("git", ["ls-files", "--error-unmatch", r], {
      cwd: ROOT,
      stdio: "ignore",
    });
    tracked = true;
  } catch {}
  if (tracked)
    deny(
      `${r} is already committed (and probably applied live). Add a NEW migration instead of editing it.`,
    );
}
process.exit(0);
