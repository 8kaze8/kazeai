// @vitest-environment happy-dom
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createBus } from "@/engine/bus";
import { installCanvasStub } from "@/test/dom";
import type { AppEvents } from "@/features/os/model/bus";
import { createAlbaStage } from "@/features/alba/engine/stage";
import { performShout, SHOUT_TIMING, type ShoutOptions } from "./shout";
import { ring, WAVE_MS } from "./wave";

type Raf = (t: number) => void;
let queue = new Map<number, Raf>();
let id = 0;
let now = 1000;
/** Runs `ms` of 16 ms frames. */
const run = (ms: number) => {
  for (let t = 0; t < ms; t += 16) {
    now += 16;
    const q = [...queue.values()];
    queue = new Map();
    q.forEach((f) => f(now));
  }
};

beforeAll(() => {
  installCanvasStub();
  vi.stubGlobal("requestAnimationFrame", (f: Raf) => {
    queue.set(++id, f);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (n: number) => queue.delete(n));
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
});
afterAll(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
afterEach(() => {
  document.body.replaceChildren();
});

function setup(o: Partial<ShoutOptions> = {}) {
  const bus = createBus<AppEvents>();
  const heard: AppEvents["shout"][] = [];
  bus.on("shout", (p) => heard.push(p));
  const host = document.createElement("div");
  document.body.append(host);
  const onShout = vi.fn();
  const s = performShout({
    bus,
    source: "wall",
    host,
    stage: null,
    spot: { x: 300, dir: 1 },
    origin: { x: 300, y: 500 },
    text: "FUS RO DAH!",
    still: false,
    onShout,
    ...o,
  });
  return { bus, heard, host, onShout, s };
}

describe("the shout (P-DEC-11)", () => {
  it("reduced motion: a flash, the words and the event, no wave", async () => {
    const { heard, host, onShout, s } = setup({ still: true });
    expect(heard).toEqual([{ x: 300, y: 500, dir: 1, source: "wall" }]);
    expect(onShout).toHaveBeenCalledOnce();
    const bubble = host.querySelector(".shout-bubble");
    expect(bubble?.textContent).toBe("FUS RO DAH!");
    expect(bubble?.classList.contains("still")).toBe(true);
    expect(host.querySelector(".shout-flash")).not.toBeNull();
    expect(host.querySelector(".shout-wave")).toBeNull();
    vi.advanceTimersByTime(SHOUT_TIMING.flash);
    expect(host.querySelector(".shout-flash")).toBeNull();
    vi.advanceTimersByTime(SHOUT_TIMING.bubble);
    expect(host.querySelector(".shout-bubble")).toBeNull();
    await expect(s.done).resolves.toBeUndefined();
  });

  it("draws breath, then shouts: bubble, event and a wave that leaves", async () => {
    const { heard, host, onShout, s } = setup();
    run(SHOUT_TIMING.breathe - 40);
    expect(heard).toHaveLength(0);
    run(80);
    expect(heard).toHaveLength(1);
    expect(onShout).toHaveBeenCalledOnce();
    expect(host.querySelector(".shout-bubble:not(.still)")).not.toBeNull();
    const wave = host.querySelector("canvas.shout-wave");
    expect(wave).not.toBeNull();
    run(WAVE_MS + 50);
    expect(host.querySelector(".shout-wave")).toBeNull();
    run(SHOUT_TIMING.shout + SHOUT_TIMING.settle + SHOUT_TIMING.after);
    await expect(s.done).resolves.toBeUndefined();
    vi.advanceTimersByTime(SHOUT_TIMING.bubble);
    expect(host.childElementCount).toBe(0);
  });

  it("Alba trots to the wall, shouts facing away from it, then licks a paw", () => {
    const bus = createBus<AppEvents>();
    const stageHost = document.createElement("div");
    document.body.append(stageHost);
    const stage = createAlbaStage(stageHost, {
      bus,
      unit: () => 2,
      start: "sit",
    });
    const cat = stage.cat;
    const spot = cat.x - 300;
    const blast = vi.spyOn(stage, "blast");
    const { heard } = setup({ stage, spot: { x: spot, dir: 1 } });
    expect(cat.state).toBe("walk");
    expect(cat.script).toBe(true);
    // she trots, stops, breathes in: step until the words come out
    for (let t = 0; t < SHOUT_TIMING.walk + 1000 && !heard.length; t += 16)
      run(16);
    run(48);
    expect(Math.abs(cat.x - spot)).toBeLessThan(40);
    expect(heard).toHaveLength(1);
    expect(cat.dir).toBe(1);
    expect(heard[0]?.dir).toBe(1);
    expect(blast).toHaveBeenCalledOnce();
    expect(cat.roar).toBeGreaterThan(0.5);
    run(SHOUT_TIMING.shout + SHOUT_TIMING.settle + 40);
    expect(cat.state).toBe("groom");
    expect(cat.script).toBe(false);
    expect(cat.roar).toBe(0);
    stage.destroy();
  });

  it("puts her back to normal when cut short", () => {
    const bus = createBus<AppEvents>();
    const stageHost = document.createElement("div");
    document.body.append(stageHost);
    const stage = createAlbaStage(stageHost, {
      bus,
      unit: () => 2,
      start: "sit",
    });
    const { host, s } = setup({ stage, spot: { x: stage.cat.x, dir: -1 } });
    run(SHOUT_TIMING.breathe + 60);
    expect(stage.cat.roar).toBeGreaterThan(0);
    s.destroy();
    expect(stage.cat.script).toBe(false);
    expect(stage.cat.roar).toBe(0);
    expect(stage.cat.inhale).toBe(0);
    expect(host.childElementCount).toBe(0);
    stage.destroy();
  });

  it("aimed at the sign: blows it away, and lasts until it is back", async () => {
    const floor = document.createElement("section");
    document.body.append(floor);
    const btn = document.createElement("button");
    btn.className = "btn";
    btn.textContent = "Throw";
    floor.append(btn);
    btn.getBoundingClientRect = () =>
      ({
        left: 40,
        top: 100,
        width: 120,
        height: 44,
        right: 160,
        bottom: 144,
      }) as DOMRect;
    let over = false;
    const { heard, s } = setup({ aim: { targets: [btn], stage: floor } });
    void s.done.then(() => (over = true));
    run(SHOUT_TIMING.breathe + 40);
    expect(heard).toHaveLength(1);
    expect(floor.querySelector(".shout-blast")?.textContent).toBe("Throw");
    expect(btn.classList.contains("shout-blown")).toBe(true);
    // the paw-licking is over, the button is still on its way back
    run(SHOUT_TIMING.shout + SHOUT_TIMING.settle + SHOUT_TIMING.after + 100);
    await Promise.resolve();
    expect(over).toBe(false);
    run(2000);
    expect(floor.querySelector(".shout-blast")).toBeNull();
    expect(btn.classList.contains("shout-blown")).toBe(false);
    await expect(s.done).resolves.toBeUndefined();
  });

  it("reduced motion: nothing is blown away", () => {
    const floor = document.createElement("section");
    document.body.append(floor);
    const h = document.createElement("h2");
    h.textContent = "The moon is a D20.";
    floor.append(h);
    setup({ still: true, aim: { targets: [h], stage: floor } });
    run(400);
    expect(floor.querySelector(".shout-blast")).toBeNull();
    expect(h.classList.contains("shout-blown")).toBe(false);
  });

  it("the wave's rings start late, grow and fade", () => {
    expect(ring(0.05, 0.1, 100)).toEqual({ r: 0, a: 0 });
    const a = ring(0.3, 0, 100);
    const b = ring(0.6, 0, 100);
    expect(b.r).toBeGreaterThan(a.r);
    expect(b.a).toBeLessThan(a.a);
    expect(ring(1, 0.2, 100)).toEqual({ r: 100, a: 0 });
    expect(ring(0.5, 0, 100).a).toBeCloseTo(0.875);
  });
});
