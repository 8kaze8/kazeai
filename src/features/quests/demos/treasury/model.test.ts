import { describe, expect, it } from "vitest";
import {
  BLOCKED_SHOWN,
  capRun,
  capStart,
  capStep,
  classify,
  ledgerView,
  money,
  phantoms,
  share,
} from "./model";

const LINES = [
  { job: "#01", cents: 100 },
  { job: "#02", cents: 200 },
  { job: "#02", cents: 200 },
  { job: "#03", cents: 300 },
];

const CAP = {
  baseCents: 500,
  capCents: 2000,
  callCents: 150,
  alarmCents: 1500,
};

describe("treasury ledger", () => {
  it("marks a repeated job number as the phantom, not the first one", () => {
    expect([...phantoms(LINES)]).toEqual([2]);
    expect(classify(LINES, 2)).toBe("phantom");
    expect(classify(LINES, 1)).toBe("original");
    expect(classify(LINES, 0)).toBe("real");
    expect(classify(LINES, 9)).toBe("real");
  });

  it("bills every job once and shows the phantom as the gap", () => {
    const v = ledgerView(LINES, new Set());
    expect(v).toMatchObject({
      ledgerCents: 800,
      invoiceCents: 600,
      gapCents: 200,
      startGapCents: 200,
      found: 0,
      total: 1,
      done: false,
    });
  });

  it("closes to nothing unexplained once the phantom is struck", () => {
    const v = ledgerView(LINES, new Set([2]));
    expect(v.gapCents).toBe(0);
    expect(v.found).toBe(1);
    expect(v.done).toBe(true);
  });

  it("formats toy money in the page language", () => {
    expect(money("${n}", 260, "en")).toBe("$2.60");
    expect(money("${n}", 260, "tr")).toBe("$2,60");
  });

  it("clamps shares", () => {
    expect(share(1, 2)).toBe(0.5);
    expect(share(3, 2)).toBe(1);
    expect(share(1, 0)).toBe(0);
  });
});

describe("treasury spend cap", () => {
  it("trips the alarm at the threshold", () => {
    let s = capStart(CAP);
    expect(s.alarm).toBe(false);
    for (let i = 0; i < 6; i++) s = capStep(s, CAP);
    expect(s.spentCents).toBe(1400);
    expect(s.alarm).toBe(false);
    s = capStep(s, CAP);
    expect(s.alarm).toBe(true);
  });

  it("never spends past the cap and refuses what follows", () => {
    const run = capRun(CAP);
    const end = run.at(-1);
    expect(run.every((s) => s.spentCents <= CAP.capCents)).toBe(true);
    expect(end).toMatchObject({
      spentCents: 2000,
      calls: 10,
      killed: true,
      blocked: BLOCKED_SHOWN,
    });
  });

  it("stops below the cap when the next call would cross it", () => {
    const c = { ...CAP, callCents: 400 };
    const end = capRun(c).at(-1);
    expect(end?.spentCents).toBe(1700);
    expect(end?.killed).toBe(true);
  });
});
