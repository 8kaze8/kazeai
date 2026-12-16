// Shared helpers for the project's Claude Code hooks (stdin JSON in, exit 2 = feedback to Claude).
import { readFileSync } from "node:fs";
import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "../..");
export const ICLOUD_REPO = "/Users/kaze/Desktop/KAZE/Projeler/kazeai";

export function input() {
  try {
    return JSON.parse(readFileSync(0, "utf8") || "{}");
  } catch {
    return {};
  }
}

/** PreToolUse: deny with a reason Claude sees. */
export function deny(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: reason,
      },
    }),
  );
  process.exit(0);
}

/** PreToolUse: ask the human to confirm. */
export function ask(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "ask",
        permissionDecisionReason: reason,
      },
    }),
  );
  process.exit(0);
}

/** PostToolUse: report problems back to Claude (non-blocking for the edit itself). */
export function feedback(lines) {
  if (!lines.length) process.exit(0);
  process.stderr.write(lines.join("\n") + "\n");
  process.exit(2);
}

export const rel = (f) => path.relative(ROOT, path.resolve(ROOT, f));
