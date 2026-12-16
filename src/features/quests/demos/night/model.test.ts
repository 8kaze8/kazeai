import { describe, expect, it } from "vitest";
import { createRng } from "@/engine/rng";
import { PIX } from "@/features/os/ui/pixels";

const PIXEL = PIX.night;
import {
  clock,
  events,
  latest,
  makeNight,
  moonAt,
  NIGHT,
  playMinute,
  runs,
  ticks,
} from "./model";

describe("Night Watch schedule", () => {
  it("fires each lane at its real cadence", () => {
    expect(ticks("autotag").map((t) => t.t)).toEqual([10]);
    expect(ticks("ledger")).toHaveLength(8);
    expect(ticks("alts").map((t) => t.t)).toEqual([0, 120, 240, 360]);
    expect(ticks("verdict").map((t) => t.t)).toEqual([0, 360]);
    const alarm = ticks("alarm");
    expect(alarm).toHaveLength(85);
    expect(alarm.filter((t) => t.major)).toHaveLength(29);
  });

  it("counts runs up to a minute", () => {
    expect(runs("autotag", 9)).toBe(0);
    expect(runs("autotag", 10)).toBe(1);
    expect(runs("ledger", 125)).toBe(3);
    expect(runs("alarm", 15)).toBe(6);
    expect(runs("alarm", NIGHT)).toBe(85 + 29);
  });

  it("formats the clock and clamps it to the night", () => {
    expect(clock(0)).toBe("00:00");
    expect(clock(70)).toBe("01:10");
    expect(clock(999)).toBe("07:00");
    expect(clock(-5)).toBe("00:00");
  });

  it("arcs the moon over the night", () => {
    expect(moonAt(0).h).toBe(0);
    expect(moonAt(NIGHT / 2).h).toBe(1);
    expect(moonAt(NIGHT).h).toBe(0);
    expect(moonAt(NIGHT).x).toBeGreaterThan(moonAt(0).x);
  });

  it("resumes playback from where it was", () => {
    expect(playMinute(200, 0)).toBe(200);
    expect(playMinute(200, 1)).toBe(NIGHT);
  });
});

describe("Night Watch triage", () => {
  it("gives every signature errors and one PR before morning", () => {
    for (let seed = 1; seed < 40; seed++) {
      const n = makeNight(22, 3, createRng(seed));
      expect(n.errors).toHaveLength(22);
      expect(new Set(n.errors.map((e) => e.sig)).size).toBe(3);
      expect(n.prs).toHaveLength(3);
      expect(n.prs.reduce((a, p) => a + p.errors, 0)).toBe(22);
      for (const p of n.prs) {
        const last = Math.max(
          ...n.errors.filter((e) => e.sig === p.sig).map((e) => e.t),
        );
        expect(p.t).toBeGreaterThan(last);
        expect(p.t).toBeLessThan(NIGHT);
      }
      for (const e of n.errors) {
        expect(e.t).toBeGreaterThanOrEqual(20);
        expect(e.t).toBeLessThanOrEqual(330);
        expect(e.t % 5).toBe(0);
      }
    }
  });

  it("announces events in order, ending in the morning", () => {
    const n = makeNight(22, 3, createRng(7));
    const ev = events(n);
    for (let i = 1; i < ev.length; i++) {
      expect(ev[i]?.t).toBeGreaterThanOrEqual(ev[i - 1]?.t ?? 0);
    }
    expect(latest(n, 0).kind).toBe("dusk");
    expect(latest(n, 10).kind).toBe("autotag");
    expect(latest(n, NIGHT).kind).toBe("morning");
  });
});

describe("Night Watch pixel", () => {
  it("is a 12 x 12 icon of #, + and .", () => {
    expect(PIXEL).toHaveLength(12);
    for (const row of PIXEL) expect(row).toMatch(/^[#+.]{12}$/);
  });
});
