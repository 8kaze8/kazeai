import { describe, expect, it, vi } from "vitest";
import { createBus } from "./bus";
import { createScope } from "./lifecycle";
import {
  bayer,
  BAYER4,
  clamp,
  easeOutCubic,
  hexToRgb,
  lerp,
  packRgba,
} from "./math";
import { createRng } from "./rng";
import { createSignal } from "./signals";

describe("math", () => {
  it("clamps, lerps and eases like the prototype", () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(clamp(-5, 0, 1)).toBe(0);
    expect(lerp(10, 20, 0.25)).toBe(12.5);
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(0.5)).toBeCloseTo(0.875);
  });
  it("has the 4×4 Bayer thresholds in (v+.5)/16 order", () => {
    expect(BAYER4).toHaveLength(16);
    expect(BAYER4[0]).toBeCloseTo(0.5 / 16);
    expect(bayer(1, 0)).toBeCloseTo(8.5 / 16);
    expect(bayer(4, 4)).toBe(bayer(0, 0));
    expect([...BAYER4].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 16 }, (_, i) => (i + 0.5) / 16),
    );
  });
  it("parses and packs colours little-endian", () => {
    expect(hexToRgb("#25f4f4")).toEqual([37, 244, 244]);
    expect(packRgba([1, 2, 3])).toBe(0xff030201);
  });
});

describe("rng (ad.js mulberry32 variant)", () => {
  it("is deterministic per seed and in [0,1)", () => {
    const a = createRng(21);
    const b = createRng(21);
    const xs = Array.from({ length: 1000 }, () => a());
    expect(xs).toEqual(Array.from({ length: 1000 }, () => b()));
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...xs)).toBeLessThan(1);
    expect(createRng(22)()).not.toBe(createRng(21)());
  });
  it("matches the prototype implementation", () => {
    const proto = (s: number) => () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const p = proto(123456);
    const r = createRng(123456);
    for (let i = 0; i < 50; i++) expect(r()).toBe(p());
  });
});

describe("bus", () => {
  it("delivers typed payloads and unsubscribes", () => {
    const bus = createBus<{ a: { n: number }; b: { s: string } }>();
    const got: number[] = [];
    const off = bus.on("a", ({ n }) => got.push(n));
    bus.emit("a", { n: 1 });
    bus.emit("b", { s: "x" });
    expect(bus.count()).toBe(1);
    off();
    bus.emit("a", { n: 2 });
    expect(got).toEqual([1]);
    expect(bus.count()).toBe(0);
  });
  it("survives a handler unsubscribing during emit", () => {
    const bus = createBus<{ a: number }>();
    const seen: string[] = [];
    const off1 = bus.on("a", () => {
      seen.push("1");
      off1();
    });
    bus.on("a", () => seen.push("2"));
    bus.emit("a", 0);
    bus.emit("a", 0);
    expect(seen).toEqual(["1", "2", "2"]);
  });
});

describe("signals", () => {
  it("notifies only on change", () => {
    const s = createSignal(1);
    const fn = vi.fn();
    const off = s.subscribe(fn);
    s.set(1);
    s.set(2);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(s.get()).toBe(2);
    off();
    s.set(3);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(s.serverValue).toBe(1);
  });
});

describe("lifecycle scope", () => {
  it("removes listeners, clears timers and runs cleanups once", () => {
    vi.useFakeTimers();
    const target = new EventTarget();
    const scope = createScope();
    const hit = vi.fn();
    const timer = vi.fn();
    const cleanup = vi.fn();
    scope.listen(target, "x", hit);
    scope.timeout(timer, 100);
    scope.interval(timer, 50);
    scope.add(cleanup);
    target.dispatchEvent(new Event("x"));
    expect(hit).toHaveBeenCalledTimes(1);
    scope.destroy();
    scope.destroy();
    target.dispatchEvent(new Event("x"));
    vi.advanceTimersByTime(1000);
    expect(hit).toHaveBeenCalledTimes(1);
    expect(timer).not.toHaveBeenCalled();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(scope.destroyed).toBe(true);
    // late registrations are inert / run at once
    const late = vi.fn();
    scope.add(late);
    expect(late).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
  it("destroys owned child engines", () => {
    const scope = createScope();
    const child = { destroy: vi.fn() };
    scope.own(child);
    scope.destroy();
    expect(child.destroy).toHaveBeenCalledTimes(1);
  });
});
