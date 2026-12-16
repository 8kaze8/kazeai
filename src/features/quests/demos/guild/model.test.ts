import { describe, expect, it } from "vitest";
import {
  LEAVE0,
  WIRES,
  draw,
  hms,
  legs,
  moving,
  nodeState,
  num,
  pointAt,
  settled,
  step,
  stream0,
  wirePath,
  type Leave,
  type LeaveEvent,
} from "./model";

const run = (...events: LeaveEvent[]): Leave => events.reduce(step, LEAVE0);

describe("leave request flow", () => {
  it("walks Slack → manager → HR → outputs when both approve", () => {
    const phases = [
      "send",
      "arrive",
      "approve",
      "arrive",
      "approve",
      "arrive",
    ].map((_, i, all) => run(...(all.slice(0, i + 1) as LeaveEvent[])).phase);
    expect(phases).toEqual([
      "toManager",
      "manager",
      "toHr",
      "hr",
      "toOut",
      "approved",
    ]);
  });

  it("ignores events that do not apply (no approving a moving token)", () => {
    expect(run("approve")).toEqual(LEAVE0);
    expect(run("send", "approve").phase).toBe("toManager");
    expect(run("send", "arrive", "arrive").phase).toBe("manager");
  });

  it("records who declined, and reset starts over", () => {
    expect(run("send", "arrive", "decline")).toEqual({
      phase: "declined",
      declinedBy: "manager",
    });
    const hr = run("send", "arrive", "approve", "arrive", "decline");
    expect(hr.declinedBy).toBe("hr");
    expect(step(hr, "reset")).toEqual(LEAVE0);
  });

  it("knows moving and settled phases", () => {
    expect(moving("toManager") && moving("toHr") && moving("toOut")).toBe(true);
    expect(moving("manager")).toBe(false);
    expect(settled("approved") && settled("declined")).toBe(true);
    expect(settled("hr")).toBe(false);
  });

  it("colours the nodes along the way", () => {
    const atHr = run("send", "arrive", "approve", "arrive");
    expect(nodeState(atHr, "slack")).toBe("ok");
    expect(nodeState(atHr, "manager")).toBe("ok");
    expect(nodeState(atHr, "hr")).toBe("wait");
    expect(nodeState(atHr, "airtable")).toBe("idle");
    const no = step(atHr, "decline");
    expect(nodeState(no, "hr")).toBe("no");
    expect(nodeState(no, "manager")).toBe("ok");
    const noM = run("send", "arrive", "decline");
    expect(nodeState(noM, "manager")).toBe("no");
    expect(nodeState(noM, "hr")).toBe("idle");
    const yes = step(step(step(atHr, "approve"), "arrive"), "approve");
    expect(nodeState(yes, "report")).toBe("ok");
    expect(nodeState(LEAVE0, "slack")).toBe("idle");
  });
});

describe("graph geometry", () => {
  it("gives one wire per leg, three at the fan-out", () => {
    expect(legs("toManager")).toHaveLength(1);
    expect(legs("toHr")).toHaveLength(1);
    expect(legs("toOut")).toHaveLength(3);
    expect(legs("manager")).toHaveLength(0);
  });

  it("walks a polyline by length", () => {
    const w = [
      [0, 0],
      [10, 0],
      [10, 30],
    ] as const;
    expect(pointAt(w, 0)).toEqual([0, 0]);
    expect(pointAt(w, 0.25)).toEqual([10, 0]);
    expect(pointAt(w, 0.625)).toEqual([10, 15]);
    expect(pointAt(w, 1)).toEqual([10, 30]);
    expect(pointAt(w, 2)).toEqual([10, 30]);
    expect(pointAt([], 0.5)).toEqual([0, 0]);
  });

  it("draws wires as SVG paths", () => {
    expect(wirePath(WIRES[0] ?? [])).toBe("M84 28L120 28");
    expect(wirePath(WIRES[2] ?? [])).toMatch(/^M276 44L276 90L44 90L44 132$/);
  });
});

describe("clock", () => {
  it("formats seconds as HH:MM:SS", () => {
    expect(hms(0)).toBe("00:00:00");
    expect(hms(61.9)).toBe("00:01:01");
    expect(hms(3600)).toBe("01:00:00");
    expect(hms(-5)).toBe("00:00:00");
  });

  it("formats counts per language", () => {
    expect(num(2219, "en")).toBe("2,219");
    expect(num(2219, "tr")).toBe("2.219");
  });
});

describe("application stream", () => {
  const share = 1165 / 2219;
  const rules = [
    { pass: 3, fail: 2 },
    { pass: 2, fail: 2 },
    { pass: 2, fail: 1 },
  ];
  const take = (k: number, seed?: number) => {
    let s = stream0(seed);
    const apps = [];
    for (let i = 0; i < k; i++) {
      const d = draw(s, share, rules);
      apps.push(d.app);
      s = d.next;
    }
    return { apps, s };
  };

  it("stays within 1.5 of the real filtered share at every step", () => {
    for (const seed of [1, 2, 3, 42, 0xdeadbeef]) {
      const { apps } = take(200, seed);
      let f = 0;
      apps.forEach((a, i) => {
        f += a.filtered ? 1 : 0;
        expect(Math.abs((i + 1) * share - f)).toBeLessThanOrEqual(1.5);
      });
    }
  });

  it("fails at least one rule exactly when filtered", () => {
    const { apps } = take(100);
    for (const a of apps) {
      expect(a.filtered).toBe(a.checks.includes(false));
      expect(a.failed).toBe(a.checks.indexOf(false));
      a.picks.forEach((p, i) => {
        const r = rules[i];
        expect(p).toBeLessThan(a.checks[i] ? (r?.pass ?? 0) : (r?.fail ?? 0));
      });
    }
  });

  it("numbers the cards and counts the filtered ones", () => {
    const { apps, s } = take(20);
    expect(apps.map((a) => a.n)).toEqual(
      Array.from({ length: 20 }, (_, i) => i + 1),
    );
    expect(s.filtered).toBe(apps.filter((a) => a.filtered).length);
    expect(take(20).apps).toEqual(apps);
  });
});
