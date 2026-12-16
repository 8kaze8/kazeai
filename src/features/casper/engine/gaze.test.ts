// @vitest-environment happy-dom
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { AlbaStage } from "@/features/alba/engine/stage";
import { createStargaze, GAZE_S } from "./gaze";

type Raf = (t: number) => void;
let queue = new Map<number, Raf>();
let id = 0;
let now = 1000;
const frame = () => {
  now += 16;
  const q = [...queue.values()];
  queue = new Map();
  q.forEach((f) => f(now));
};

beforeAll(() => {
  vi.useFakeTimers();
  vi.stubGlobal("requestAnimationFrame", (f: Raf) => {
    queue.set(++id, f);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (n: number) => queue.delete(n));
});
afterAll(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Just enough of a cat. */
function fakeCat() {
  return {
    x: 900,
    y: 776,
    U: 2.5,
    dir: 1,
    state: "sit",
    surf: { key: "floor" },
    script: false,
    playing: false,
    sniff: 0,
    stargaze: 0,
    gaze: null as { x: number; y: number } | null,
    walkedTo: null as number | null,
    walkTo(x: number) {
      this.walkedTo = x;
      this.state = "walk";
      return true;
    },
    go(s: string) {
      this.state = s;
    },
  };
}

const stars = () => ({ left: 288, right: 412, bottom: 604, x: 350, y: 500 });

function setup(cat: ReturnType<typeof fakeCat>) {
  return createStargaze({
    stage: () => ({ cat }) as unknown as AlbaStage,
    stars,
    wall: () => ({ left: 480, right: 680 }),
    every: 100,
    chance: 1,
  });
}

describe("Alba remembers (P-DEC-14)", () => {
  it("walks beside the stars, turns to them and sits looking up", () => {
    const cat = fakeCat();
    const g = setup(cat);
    vi.advanceTimersByTime(100);
    expect(cat.walkedTo).toBe(173);
    // she arrives and sits
    cat.x = 173;
    cat.state = "sit";
    frame();
    frame();
    expect(cat.stargaze).toBe(GAZE_S);
    expect(cat.gaze).toEqual({ x: 350, y: 500 });
    expect(cat.dir).toBe(1);
    // already gazing: no second visit
    cat.walkedTo = null;
    vi.advanceTimersByTime(300);
    expect(cat.walkedTo).toBeNull();
    g.destroy();
  });

  it("not while a toy is in play, not mid-script, not away from the floor", () => {
    for (const k of ["playing", "script"] as const) {
      const cat = fakeCat();
      cat[k] = true;
      const g = setup(cat);
      vi.advanceTimersByTime(300);
      expect(cat.walkedTo, k).toBeNull();
      g.destroy();
    }
    const cat = fakeCat();
    cat.surf = { key: "win-1" };
    const g = setup(cat);
    vi.advanceTimersByTime(300);
    expect(cat.walkedTo).toBeNull();
    g.destroy();
  });

  it("a toy on the way there: she forgets about it", () => {
    const cat = fakeCat();
    const g = setup(cat);
    vi.advanceTimersByTime(100);
    cat.playing = true;
    cat.state = "chase";
    frame();
    frame();
    expect(cat.stargaze).toBe(0);
    g.destroy();
  });
});
