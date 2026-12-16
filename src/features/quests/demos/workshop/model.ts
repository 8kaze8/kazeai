/**
 * The Artificer's Workshop, as a pure state machine. The agent's commands
 * run in order; a `block` step stops until the human decides; the `pr`
 * step hands the work to the reviewer, whose findings the agent fixes
 * before the merge. The component only animates the typing and waits.
 */
import type { DemoContent } from "@/content/demo";
import { fill } from "@/content/fill";

export type Content = DemoContent<"workshop">;

export type Phase =
  "idle" | "blocked" | "reviewing" | "review" | "fixing" | "merged";

export type LineKind = "cmd" | "out" | "ok" | "hook" | "agent" | "human";
export interface Line {
  kind: LineKind;
  text: string;
}

export type StatusKey = keyof Content["status"];

export interface State {
  /** Index of the next step to run (or the blocked one). */
  at: number;
  phase: Phase;
  lines: Line[];
  status: StatusKey;
}

export const initial: State = {
  at: 0,
  phase: "idle",
  lines: [],
  status: "idle",
};

/** The command the agent is about to type, or null if it has none. */
export function nextCommand(s: State, c: Content): string | null {
  if (s.phase !== "idle") return null;
  return c.steps[s.at]?.command ?? null;
}

/** Runs the next step (after the component has typed its command). */
export function runStep(s: State, c: Content): State {
  const step = s.phase === "idle" ? c.steps[s.at] : undefined;
  if (!step) return s;
  const lines: Line[] = [...s.lines, { kind: "cmd", text: step.command }];
  switch (step.kind) {
    case "run":
      lines.push({ kind: "out", text: step.output });
      return { ...s, at: s.at + 1, lines, status: "ran" };
    case "block":
      lines.push(
        {
          kind: "hook",
          text: fill(c.terminal.blocked, {
            hook: step.hook,
            reason: step.reason,
          }),
        },
        { kind: "agent", text: c.terminal.asks },
      );
      return { ...s, lines, phase: "blocked", status: "blocked" };
    case "push":
      for (const t of step.checks) lines.push({ kind: "ok", text: t });
      lines.push({ kind: "out", text: step.output });
      return { ...s, at: s.at + 1, lines, status: "ran" };
    case "pr":
      lines.push({ kind: "out", text: step.output });
      return {
        ...s,
        at: s.at + 1,
        lines,
        phase: "reviewing",
        status: "reviewing",
      };
  }
}

/** The human's call on a block. Keeping it is the default. */
export function decide(s: State, c: Content, lift: boolean): State {
  const step = c.steps[s.at];
  if (s.phase !== "blocked" || step?.kind !== "block") return s;
  const lines: Line[] = lift
    ? [
        ...s.lines,
        { kind: "human", text: c.terminal.lifted },
        { kind: "out", text: step.output },
      ]
    : [...s.lines, { kind: "human", text: c.terminal.kept }];
  return {
    ...s,
    at: s.at + 1,
    lines,
    phase: "idle",
    status: lift ? "lifted" : "kept",
  };
}

/** The reviewer has read the pull request: its findings are up. */
export function reviewed(s: State): State {
  if (s.phase !== "reviewing") return s;
  return { ...s, phase: "review", status: "review" };
}

/** The agent applies the fixes (one command line each). */
export function applyFixes(s: State, c: Content): State {
  if (s.phase !== "review") return s;
  const fixes: Line[] = c.reviewer.fixCommands.map((t) => ({
    kind: "cmd",
    text: t,
  }));
  return {
    ...s,
    lines: [...s.lines, ...fixes],
    phase: "fixing",
    status: "fixing",
  };
}

/** Re-review passed: approved (reviewer pane) and merged (terminal). */
export function merge(s: State, c: Content): State {
  if (s.phase !== "fixing") return s;
  return {
    ...s,
    lines: [...s.lines, { kind: "ok", text: c.reviewer.merged }],
    phase: "merged",
    status: "merged",
  };
}

/** The status line for screen readers and sighted visitors alike. */
export function statusText(s: State, c: Content): string {
  const t = c.status;
  switch (s.status) {
    case "blocked": {
      const step = c.steps[s.at];
      return fill(t.blocked, { hook: step?.kind === "block" ? step.hook : "" });
    }
    case "review":
      return fill(t.review, { n: c.reviewer.findings.length });
    default:
      return t[s.status];
  }
}
