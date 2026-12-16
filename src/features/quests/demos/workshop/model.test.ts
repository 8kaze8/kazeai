import { describe, expect, it } from "vitest";
import { workshopDemoSchema } from "@/content/demos/workshop";
import { workshop } from "../../../../../scripts/prototype/added/workshop";
import {
  applyFixes,
  decide,
  initial,
  merge,
  nextCommand,
  reviewed,
  runStep,
  statusText,
  type State,
} from "./model";

const c = workshopDemoSchema.parse(workshop.en.demoContent);

/** Runs steps, keeping every block, until the pull request is open. */
function toReview(lift = false): State {
  let s = initial;
  for (let guard = 0; guard < 40 && s.phase !== "reviewing"; guard++)
    s = s.phase === "blocked" ? decide(s, c, lift) : runStep(s, c);
  return s;
}

describe("Artificer's Workshop model", () => {
  it("runs a harmless command and prints its output", () => {
    expect(nextCommand(initial, c)).toBe(c.steps[0]?.command);
    const s = runStep(initial, c);
    expect(s.at).toBe(1);
    expect(s.phase).toBe("idle");
    expect(s.status).toBe("ran");
    expect(s.lines.map((l) => l.kind)).toEqual(["cmd", "out"]);
  });

  it("stops a dangerous command at its hook until the human decides", () => {
    let s = initial;
    while (c.steps[s.at]?.kind !== "block") s = runStep(s, c);
    const at = s.at;
    s = runStep(s, c);
    expect(s.phase).toBe("blocked");
    expect(s.at).toBe(at);
    expect(nextCommand(s, c)).toBeNull();
    // the agent cannot step past a block on its own
    expect(runStep(s, c)).toBe(s);
    const step = c.steps[at];
    if (step?.kind !== "block") throw new Error("no block step");
    expect(statusText(s, c)).toContain(step.hook);
    expect(s.lines.at(-2)?.kind).toBe("hook");
    expect(s.lines.at(-2)?.text).toContain(step.reason);

    const kept = decide(s, c, false);
    expect(kept.phase).toBe("idle");
    expect(kept.at).toBe(at + 1);
    expect(kept.status).toBe("kept");
    expect(kept.lines.some((l) => l.text === step.output)).toBe(false);

    const lifted = decide(s, c, true);
    expect(lifted.status).toBe("lifted");
    expect(lifted.lines.at(-1)?.text).toBe(step.output);
  });

  it("ignores a decision when nothing is blocked", () => {
    expect(decide(initial, c, true)).toBe(initial);
  });

  it("runs the pre-push checks before the push", () => {
    let s = initial;
    while (c.steps[s.at]?.kind !== "push")
      s = s.phase === "blocked" ? decide(s, c, false) : runStep(s, c);
    const n = s.lines.length;
    s = runStep(s, c);
    const kinds = s.lines.slice(n).map((l) => l.kind);
    expect(kinds[0]).toBe("cmd");
    expect(kinds.at(-1)).toBe("out");
    expect(kinds.slice(1, -1).every((k) => k === "ok")).toBe(true);
  });

  it("opens the pull request, reviews, fixes, then merges", () => {
    let s = toReview();
    expect(s.at).toBe(c.steps.length);
    expect(nextCommand(s, c)).toBeNull();
    expect(merge(s, c)).toBe(s);
    expect(applyFixes(s, c)).toBe(s);

    s = reviewed(s);
    expect(s.phase).toBe("review");
    expect(statusText(s, c)).toContain(String(c.reviewer.findings.length));

    s = applyFixes(s, c);
    expect(s.phase).toBe("fixing");
    expect(s.lines.slice(-c.reviewer.fixCommands.length)).toEqual(
      c.reviewer.fixCommands.map((text) => ({ kind: "cmd", text })),
    );

    s = merge(s, c);
    expect(s.phase).toBe("merged");
    expect(s.lines.at(-1)).toEqual({ kind: "ok", text: c.reviewer.merged });
    expect(statusText(s, c)).toBe(c.status.merged);
  });

  it("reaches review the same way when every block is lifted", () => {
    expect(toReview(true).phase).toBe("reviewing");
  });

  it("has a status for every state", () => {
    for (const key of Object.keys(c.status) as Array<keyof typeof c.status>)
      expect(statusText({ ...initial, status: key }, c)).not.toMatch(/\{/);
  });
});
