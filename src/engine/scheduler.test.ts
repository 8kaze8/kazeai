// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Raf = (t: number) => void;
let queue: Raf[] = [];
let now = 0;
const flush = (ms = 16) => {
  now += ms;
  const q = queue;
  queue = [];
  q.forEach((f) => f(now));
};

let io: { cb: IntersectionObserverCallback; els: Set<Element> } | null = null;

beforeEach(() => {
  vi.resetModules();
  queue = [];
  now = 1000;
  vi.stubGlobal("requestAnimationFrame", (f: Raf) => {
    queue.push(f);
    return queue.length;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    queue = [];
  });
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(cb: IntersectionObserverCallback) {
        io = { cb, els: new Set() };
      }
      observe(el: Element) {
        io?.els.add(el);
      }
      unobserve(el: Element) {
        io?.els.delete(el);
      }
      disconnect() {}
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

const load = () => import("./scheduler");

describe("scheduler", () => {
  it("runs subscribers by priority with clamped dt, stops when empty", async () => {
    const { onFrame, schedulerStats } = await load();
    const order: string[] = [];
    const dts: number[] = [];
    const offB = onFrame(() => order.push("b"), { priority: 2 });
    const offA = onFrame(
      (dt) => {
        order.push("a");
        dts.push(dt);
      },
      { priority: 1 },
    );
    flush(16);
    flush(16);
    flush(500); // a long frame is clamped to 50 ms
    expect(order.slice(0, 2)).toEqual(["a", "b"]);
    expect(dts[0]).toBeCloseTo(1 / 60);
    expect(dts[1]).toBeCloseTo(0.016);
    expect(dts[2]).toBe(0.05);
    expect(schedulerStats().subscribers).toBe(2);
    offA();
    offB();
    expect(schedulerStats()).toMatchObject({ subscribers: 0, running: false });
    expect(queue).toHaveLength(0);
  });

  it("pauses while the document is hidden", async () => {
    const { onFrame, schedulerStats } = await load();
    const fn = vi.fn();
    const off = onFrame(fn);
    flush();
    expect(fn).toHaveBeenCalledTimes(1);
    Object.defineProperty(document, "visibilityState", {
      value: "hidden",
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    flush();
    flush();
    expect(fn).toHaveBeenCalledTimes(1);
    expect(schedulerStats().running).toBe(false);
    Object.defineProperty(document, "visibilityState", {
      value: "visible",
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    flush();
    expect(fn).toHaveBeenCalledTimes(2);
    off();
  });

  it("skips a callback whose element is off screen", async () => {
    const { onFrame } = await load();
    const el = document.createElement("div");
    const fn = vi.fn();
    const off = onFrame(fn, { element: el });
    flush();
    expect(fn).toHaveBeenCalledTimes(1);
    io?.cb(
      [
        {
          target: el,
          isIntersecting: false,
        } as unknown as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver,
    );
    flush();
    expect(fn).toHaveBeenCalledTimes(1);
    io?.cb(
      [
        {
          target: el,
          isIntersecting: true,
        } as unknown as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver,
    );
    flush();
    expect(fn).toHaveBeenCalledTimes(2);
    off();
    expect(io?.els.has(el)).toBe(false);
  });

  it("keeps the loop alive when a subscriber throws", async () => {
    const { onFrame } = await load();
    const report = vi.fn();
    vi.stubGlobal("reportError", report);
    const ok = vi.fn();
    const off1 = onFrame(() => {
      throw new Error("boom");
    });
    const off2 = onFrame(ok);
    flush();
    flush();
    expect(ok).toHaveBeenCalledTimes(2);
    expect(report).toHaveBeenCalled();
    off1();
    off2();
  });
  it("never forks the loop when a callback subscribes mid-frame (D-01)", async () => {
    const { onFrame, schedulerStats } = await load();
    let frame = 0;
    const outer = vi.fn();
    const inner = vi.fn();
    const offs: (() => void)[] = [];
    // Like a demo step that starts an animation from inside a frame.
    const off = onFrame(() => {
      frame++;
      outer();
      if (frame <= 3) offs.push(onFrame(() => inner(frame)));
    });
    for (let i = 0; i < 10; i++) {
      flush();
      // Exactly one pending frame, however many callbacks subscribed.
      expect(queue).toHaveLength(1);
    }
    // One run per frame: 10 frames, 10 outer calls.
    expect(outer).toHaveBeenCalledTimes(10);
    // Subscribed in frames 1..3, each runs once per later frame.
    expect(inner).toHaveBeenCalledTimes(9 + 8 + 7);
    off();
    offs.forEach((f) => f());
    expect(schedulerStats()).toMatchObject({ subscribers: 0, running: false });
    expect(queue).toHaveLength(0);
  });
});
