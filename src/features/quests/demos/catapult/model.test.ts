import { describe, expect, it } from "vitest";
import { createRng } from "@/engine/rng";
import {
  armAt,
  COCKED,
  launched,
  launchSteps,
  makeCode,
  NO_FAULTS,
  slot,
  tileAt,
  view,
} from "./model";

describe("The Catapult launch", () => {
  it("runs seven gates, then Verify, Open and Link", () => {
    const steps = launchSteps(7, 3, NO_FAULTS);
    expect(steps.map((s) => s.kind)).toEqual([
      ...Array<string>(7).fill("gate"),
      "verify",
      "open",
      "link",
    ]);
    expect(launched(steps)).toBe(true);
  });

  it("stops at the code gate when the code has expired", () => {
    const steps = launchSteps(7, 3, { ...NO_FAULTS, expired: true });
    expect(steps).toHaveLength(3);
    expect(steps.at(-1)).toEqual({ kind: "gate", n: 3, ok: false });
    expect(launched(steps)).toBe(false);
  });

  it("makes a missing size at Verify and carries on", () => {
    const steps = launchSteps(7, 3, { ...NO_FAULTS, missing: true });
    expect(steps[7]).toEqual({ kind: "verify", made: true });
    expect(launched(steps)).toBe(true);
  });

  it("stops at Link when a creative can't be verified", () => {
    const steps = launchSteps(7, 3, { ...NO_FAULTS, unverified: true });
    expect(steps.at(-1)).toEqual({ kind: "link", ok: false });
    expect(launched(steps)).toBe(false);
  });
});

describe("The Catapult board", () => {
  it("lights Plan on approval and nothing else", () => {
    const steps = launchSteps(7, 3, NO_FAULTS);
    const v = view(steps, 0, 7, true, false);
    expect(v.stages).toEqual(["ok", "idle", "idle", "idle", "idle"]);
    expect(v.gates.every((g) => g === "idle")).toBe(true);
  });

  it("shows the gate in progress, then the stop", () => {
    const steps = launchSteps(7, 3, { ...NO_FAULTS, expired: true });
    expect(view(steps, 2, 7, true, true).gates.slice(0, 4)).toEqual([
      "ok",
      "ok",
      "run",
      "idle",
    ]);
    const end = view(steps, 3, 7, true, false);
    expect(end.gates[2]).toBe("stop");
    expect(end.stages).toEqual(["ok", "stop", "idle", "idle", "idle"]);
  });

  it("marks a made size as fixed and a full launch as ok", () => {
    const steps = launchSteps(7, 3, { ...NO_FAULTS, missing: true });
    const v = view(steps, steps.length, 7, true, false);
    expect(v.stages).toEqual(["ok", "ok", "fixed", "ok", "ok"]);
  });
});

describe("The Catapult code and flight", () => {
  it("makes a readable XXX-XXX code", () => {
    const c = makeCode(createRng(4));
    expect(c).toMatch(/^[A-HJ-NP-Z2-9]{3}-[A-HJ-NP-Z2-9]{3}$/);
    expect(makeCode(createRng(4))).toBe(c);
  });

  it("rests cocked before and after the throws", () => {
    expect(armAt(0, 4)).toBe(COCKED);
    expect(armAt(1, 4)).toBe(COCKED);
    expect(armAt(0.03, 4)).not.toBe(COCKED);
  });

  it("waits, flies, and lands every tile on its pad by the end", () => {
    for (let i = 0; i < 4; i++) {
      expect(tileAt(i, 4, 0, 0)).toEqual({ at: "wait" });
      expect(tileAt(i, 4, 1, 1)).toEqual({ at: "land", ...slot(1, i) });
    }
    const mid = tileAt(0, 4, 0.25, 0);
    expect(mid.at).toBe("fly");
  });
});
