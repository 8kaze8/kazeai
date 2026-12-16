/**
 * The Treasury's two toys, as pure logic.
 *
 * Ledger: a line whose job number already appeared higher up is a phantom
 * (the same job, counted twice). The vendor billed every job once, so the
 * invoice is the sum of the first occurrences, and the gap is whatever the
 * phantoms still left on the ledger add up to.
 *
 * Cap: a runaway loop fires calls of a fixed toy cost into a key's cap.
 * The alarm trips at a threshold; the kill-switch refuses any call that
 * would cross the cap, so spend never goes over it.
 */
import { fill } from "@/content/fill";
import { formatDecimal } from "@/lib/format";

export interface Line {
  job: string;
  cents: number;
}

/** Toy dollars from cents through the content's "${n}" template. */
export function money(tpl: string, cents: number, locale: string): string {
  return fill(tpl, { n: formatDecimal(cents / 100, locale, 2) });
}

/** Indices of phantom lines: a job number seen on an earlier line. */
export function phantoms(lines: readonly Line[]): Set<number> {
  const seen = new Set<string>();
  const out = new Set<number>();
  lines.forEach((l, i) => {
    if (seen.has(l.job)) out.add(i);
    else seen.add(l.job);
  });
  return out;
}

export type Verdict = "phantom" | "original" | "real";

/** What tapping line `i` finds: a phantom, the real twin, or a plain line. */
export function classify(lines: readonly Line[], i: number): Verdict {
  const line = lines[i];
  if (!line) return "real";
  if (phantoms(lines).has(i)) return "phantom";
  return lines.some((l, j) => j !== i && l.job === line.job)
    ? "original"
    : "real";
}

export interface LedgerView {
  ledgerCents: number;
  invoiceCents: number;
  gapCents: number;
  /** The gap before anything was struck (the meter's full width). */
  startGapCents: number;
  found: number;
  total: number;
  done: boolean;
}

/** Totals with the lines in `struck` removed from our ledger. */
export function ledgerView(
  lines: readonly Line[],
  struck: ReadonlySet<number>,
): LedgerView {
  const ph = phantoms(lines);
  let ledger = 0;
  let invoice = 0;
  let startGap = 0;
  lines.forEach((l, i) => {
    if (ph.has(i)) startGap += l.cents;
    else invoice += l.cents;
    if (!struck.has(i)) ledger += l.cents;
  });
  const found = [...struck].filter((i) => ph.has(i)).length;
  const gap = ledger - invoice;
  return {
    ledgerCents: ledger,
    invoiceCents: invoice,
    gapCents: gap,
    startGapCents: startGap,
    found,
    total: ph.size,
    done: gap === 0,
  };
}

export interface CapConfig {
  baseCents: number;
  capCents: number;
  callCents: number;
  alarmCents: number;
}

export interface CapState {
  spentCents: number;
  calls: number;
  blocked: number;
  alarm: boolean;
  killed: boolean;
}

export function capStart(c: CapConfig): CapState {
  return {
    spentCents: c.baseCents,
    calls: 0,
    blocked: 0,
    alarm: c.baseCents >= c.alarmCents,
    killed: false,
  };
}

/** One call of the runaway loop arrives at the key. */
export function capStep(s: CapState, c: CapConfig): CapState {
  if (s.killed || s.spentCents + c.callCents > c.capCents)
    return { ...s, killed: true, blocked: s.blocked + 1 };
  const spent = s.spentCents + c.callCents;
  return {
    ...s,
    spentCents: spent,
    calls: s.calls + 1,
    alarm: s.alarm || spent >= c.alarmCents,
  };
}

/** How many refused calls the spike shows before it gives up. */
export const BLOCKED_SHOWN = 3;

/** The spike is over once the kill-switch has refused a few calls. */
export function capOver(s: CapState): boolean {
  return s.blocked >= BLOCKED_SHOWN;
}

/** Every state of a whole spike, start excluded (reduced motion, tests). */
export function capRun(c: CapConfig): CapState[] {
  const out: CapState[] = [];
  let s = capStart(c);
  // a cap always stops the loop; the bound only guards bad config
  for (let i = 0; i < 1000 && !capOver(s); i++) {
    s = capStep(s, c);
    out.push(s);
  }
  return out;
}

/** 0…1 share of `part` in `whole` (0 for an empty whole). */
export function share(part: number, whole: number): number {
  return whole > 0 ? Math.max(0, Math.min(1, part / whole)) : 0;
}
