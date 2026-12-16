import { describe, expect, it } from "vitest";
import {
  approve,
  clock,
  dec,
  evaluate,
  fresh,
  match,
  type AdSet,
} from "./model";

const T = { cpa: 10, roas: 1 };
const set = (cpa: number, roas: number, spend: number, winner = false) => ({
  cpa,
  roas,
  spend,
  winner,
});
/** The demo's board: A ok, B scale, C/E/G pause, D notify, F winner. */
const BOARD: AdSet[] = [
  set(8, 1.3, 40),
  set(6, 1.9, 60),
  set(16, 0.6, 45),
  set(14, 0.8, 12),
  set(19, 0.5, 38),
  set(13, 1.7, 70, true),
  set(12, 0.9, 26),
  set(9, 1.1, 30),
];
const LIVE = { shadow: false, kill: false };

describe("Sentinel rules", () => {
  it("pause wins over scale wins over notify", () => {
    expect(match(set(16, 0.6, 45), T)).toBe("pause");
    expect(match(set(13, 1.7, 70), T)).toBe("pause");
    expect(match(set(6, 1.9, 60), T)).toBe("scale");
    expect(match(set(14, 0.8, 12), T)).toBe("notify");
    expect(match(set(9, 0.9, 30), T)).toBe("notify");
    expect(match(set(8, 1.3, 40), T)).toBeNull();
  });

  it("needs spend over 2× target CPA before pausing (AND)", () => {
    expect(match(set(11, 1, 20), T)).toBe("notify");
    expect(match(set(11, 1, 21), T)).toBe("pause");
  });
});

describe("Sentinel run", () => {
  it("protects the winner and stops at the action cap", () => {
    const r = evaluate(BOARD, fresh(8), T, 2, 1, LIVE);
    expect(r.verdicts).toEqual([
      "ok",
      "scale",
      "pause",
      "notify",
      "pause",
      "protected",
      "capped",
      "ok",
    ]);
    expect(r.actions).toBe(2);
    expect(r.next.map((s) => s.paused)).toEqual([
      false,
      false,
      true,
      false,
      true,
      false,
      false,
      false,
    ]);
    expect(r.next[1]?.pending).toBe(true);
  });

  it("takes the capped set next run and leaves paused ones paused", () => {
    const one = evaluate(BOARD, fresh(8), T, 2, 1, LIVE);
    const two = evaluate(BOARD, one.next, T, 2, 2, LIVE);
    expect(two.verdicts).toEqual([
      "ok",
      "pending",
      "paused",
      "notify",
      "paused",
      "protected",
      "pause",
      "ok",
    ]);
    expect(two.actions).toBe(1);
  });

  it("brakes a set a human changed in the run before", () => {
    const one = evaluate(BOARD, fresh(8), T, 2, 1, LIVE);
    const ok = approve(one.next, 1, 1);
    expect(ok[1]).toEqual({ paused: false, pending: false, changed: 1 });
    const two = evaluate(BOARD, ok, T, 2, 2, LIVE);
    expect(two.verdicts[1]).toBe("braked");
    const three = evaluate(BOARD, two.next, T, 2, 3, LIVE);
    expect(three.verdicts[1]).toBe("scale");
  });

  it("approve only touches a pending suggestion", () => {
    const s = fresh(2);
    expect(approve(s, 0, 1)).toEqual(s);
  });

  it("shadow mode decides and logs but changes nothing", () => {
    const states = fresh(8);
    const r = evaluate(BOARD, states, T, 2, 1, {
      shadow: true,
      kill: false,
    });
    expect(r.verdicts[2]).toBe("pause");
    expect(r.verdicts[6]).toBe("capped");
    expect(r.actions).toBe(2);
    expect(r.next).toEqual(states);
  });

  it("the kill-switch does nothing at all", () => {
    const states = fresh(8);
    const r = evaluate(BOARD, states, T, 2, 1, { shadow: false, kill: true });
    expect(r.verdicts.every((v) => v === null)).toBe(true);
    expect(r.actions).toBe(0);
    expect(r.next).toEqual(states);
  });
});

describe("formatting", () => {
  it("prints a 24-hour clock that wraps", () => {
    expect(clock(540)).toBe("09:00");
    expect(clock(555)).toBe("09:15");
    expect(clock(1440 + 15)).toBe("00:15");
  });

  it("uses the language's decimal mark", () => {
    expect(dec(1.5, ".")).toBe("1.5");
    expect(dec(1.5, ",")).toBe("1,5");
    expect(dec(2, ",")).toBe("2,0");
  });
});
