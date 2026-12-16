/**
 * The Sentinel's rule engine, in miniature. Every run reads each ad set,
 * matches it against three rules (pause > scale > notify), lets the
 * safeguards overrule the match, and only then acts.
 *
 * - pause:  CPA > target AND spend > 2 × target CPA
 * - scale:  ROAS > 1.5 × target ROAS (a +20% budget suggestion only; a
 *           human approves it)
 * - notify: CPA > target OR ROAS < target
 *
 * Safeguards: winner protection (a winner is never paused), the action cap
 * (at most `cap` pauses per run), the loop brake (a set changed in the run
 * before is left alone this run), shadow mode (decide and log, change
 * nothing) and the kill-switch (do nothing at all).
 */

export interface AdSet {
  cpa: number;
  roas: number;
  spend: number;
  winner: boolean;
}

export interface Target {
  cpa: number;
  roas: number;
}

/** What a set carries from run to run. */
export interface SetState {
  paused: boolean;
  /** A budget suggestion is waiting for a human. */
  pending: boolean;
  /** The run in which it was last changed (paused, or a budget approved). */
  changed: number | null;
}

export type Rule = "pause" | "scale" | "notify";

export type Verdict =
  | "ok"
  | "pause"
  | "scale"
  | "notify"
  | "protected"
  | "capped"
  | "braked"
  | "paused"
  | "pending";

export interface Mode {
  shadow: boolean;
  kill: boolean;
}

export interface RunResult {
  /** One per set, or null for every set when the kill-switch is on. */
  verdicts: Array<Verdict | null>;
  next: SetState[];
  /** Pauses taken (or, in shadow mode, that would have been taken). */
  actions: number;
}

/** Each set's first matching rule, or null. */
export function match(s: AdSet, t: Target): Rule | null {
  if (s.cpa > t.cpa && s.spend > 2 * t.cpa) return "pause";
  if (s.roas > 1.5 * t.roas) return "scale";
  if (s.cpa > t.cpa || s.roas < t.roas) return "notify";
  return null;
}

export const fresh = (n: number): SetState[] =>
  Array.from({ length: n }, () => ({
    paused: false,
    pending: false,
    changed: null,
  }));

/** One run (numbered from 1): read, decide, and the state it leaves. */
export function evaluate(
  sets: readonly AdSet[],
  states: readonly SetState[],
  t: Target,
  cap: number,
  run: number,
  mode: Mode,
): RunResult {
  const next = sets.map((_, i): SetState => ({
    ...(states[i] ?? { paused: false, pending: false, changed: null }),
  }));
  if (mode.kill) {
    return { verdicts: sets.map(() => null), next, actions: 0 };
  }
  let actions = 0;
  const verdicts = sets.map((s, i): Verdict => {
    const st = next[i];
    if (!st) return "ok";
    if (st.paused) return "paused";
    const rule = match(s, t);
    if (!rule) return "ok";
    if (rule === "notify") return "notify";
    if (rule === "pause" && s.winner) return "protected";
    if (rule === "scale" && st.pending) return "pending";
    if (st.changed === run - 1) return "braked";
    if (rule === "scale") {
      if (!mode.shadow) st.pending = true;
      return "scale";
    }
    if (actions >= cap) return "capped";
    actions++;
    if (!mode.shadow) {
      st.paused = true;
      st.changed = run;
    }
    return "pause";
  });
  return { verdicts, next, actions };
}

/** A human approves set i's pending suggestion after run `run`. */
export function approve(
  states: readonly SetState[],
  i: number,
  run: number,
): SetState[] {
  return states.map((s, j) =>
    j === i && s.pending ? { ...s, pending: false, changed: run } : s,
  );
}

/** `HH:MM` for minutes after midnight (wraps past 24:00). */
export function clock(min: number): string {
  const m = ((min % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, "0");
  const mm = String(m % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

/** A number with one decimal and the language's decimal mark. */
export const dec = (n: number, mark: string) => n.toFixed(1).replace(".", mark);
