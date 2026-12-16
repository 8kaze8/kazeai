// @vitest-environment happy-dom
/**
 * Every engine, mounted and destroyed 100 times, must leave nothing behind:
 * DOM listeners (incl. AbortSignal-removed ones), scheduler subscribers,
 * timers, Resize/IntersectionObservers, bus handlers and DOM nodes all return
 * to their baseline.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { installCanvasStub, trackListeners, type ListenerTracker } from "./dom";
import type { Engine } from "@/engine/lifecycle";
import type { TerminalData } from "@/features/terminal/model/data";

type Raf = (t: number) => void;
let queue = new Map<number, Raf>();
let rafId = 0;
let now = 1000;
const frames = (n: number) => {
  for (let i = 0; i < n; i++) {
    now += 16;
    const q = [...queue.values()];
    queue = new Map();
    q.forEach((f) => f(now));
  }
};

const observers = { ro: 0, io: 0 };
let tracker: ListenerTracker;

beforeAll(() => {
  installCanvasStub();
  vi.stubGlobal("requestAnimationFrame", (f: Raf) => {
    queue.set(++rafId, f);
    return rafId;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => queue.delete(id));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      private n = 0;
      observe() {
        if (!this.n++) observers.ro++;
      }
      unobserve() {}
      disconnect() {
        if (this.n) observers.ro--;
        this.n = 0;
      }
    },
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      private els = new Set<Element>();
      observe(el: Element) {
        if (!this.els.has(el)) observers.io++;
        this.els.add(el);
      }
      unobserve(el: Element) {
        if (this.els.delete(el)) observers.io--;
      }
      disconnect() {
        observers.io -= this.els.size;
        this.els.clear();
      }
    },
  );
  tracker = trackListeners();
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"],
  });
});
afterAll(() => {
  tracker.restore();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

interface Snapshot {
  listeners: number;
  subs: number;
  timers: number;
  ro: number;
  io: number;
  bus: number;
  nodes: number;
}

async function snapshot(): Promise<Snapshot> {
  const { schedulerStats } = await import("@/engine/scheduler");
  const { bus } = await import("@/features/os/model/bus");
  return {
    listeners: tracker.live(),
    subs: schedulerStats().subscribers,
    timers: vi.getTimerCount(),
    ro: observers.ro,
    io: observers.io,
    bus: bus.count(),
    nodes: document.body.querySelectorAll("*").length,
  };
}

/** warm up once (lazy singletons attach their one listener), then 100×. */
async function cycle(
  name: string,
  mount: () => Engine,
  exercise?: (e: Engine) => void,
  minListeners = 0,
) {
  const pre = tracker.live();
  const warm = mount();
  expect(
    tracker.live() - pre,
    `${name}: listeners while mounted`,
  ).toBeGreaterThanOrEqual(minListeners);
  exercise?.(warm);
  frames(3);
  warm.destroy();
  vi.runOnlyPendingTimers();
  const base = await snapshot();
  for (let i = 0; i < 100; i++) {
    const e = mount();
    exercise?.(e);
    frames(2);
    e.destroy();
  }
  const after = await snapshot();
  expect(after, name).toEqual(base);
  expect(base.subs, `${name}: no rAF subscriber left`).toBe(0);
}

// 100 mounts per engine is slow on a busy machine; the assertion is about
// leaks, not speed, so allow a generous timeout.
describe(
  "engines do not leak (100× mount/destroy)",
  { timeout: 60_000 },
  () => {
    it("Alba stage (+ feeding)", async () => {
      const { createAlbaStage } = await import("@/features/alba/engine/stage");
      const { createFeeding } = await import("@/features/alba/model/feeding");
      const { bus } = await import("@/features/os/model/bus");
      await cycle(
        "alba",
        () => {
          const host = document.createElement("div");
          const bowl = document.createElement("button");
          host.append(bowl);
          document.body.append(host);
          const stage = createAlbaStage(host, {
            bus,
            bowl,
            unit: () => 2,
            bowlX: () => 500,
          });
          const letters = Array.from({ length: 5 }, () => {
            const s = document.createElement("span");
            host.append(s);
            return s;
          });
          stage.setProps(letters);
          stage.surfaces.addLedge(
            "line1",
            () => ({ x1: 10, x2: 300, y: 400 }),
            [letters[0] as Element],
          );
          stage.surfaces.setWindow({
            key: "w",
            left: 100,
            right: 800,
            top: 200,
            bottom: 700,
          });
          const feeding = createFeeding({ bus, stage });
          return {
            destroy() {
              feeding.destroy();
              stage.destroy();
              host.remove();
            },
          };
        },
        () => {
          window.dispatchEvent(
            new PointerEvent("pointermove", { clientX: 300, clientY: 500 }),
          );
          bus.emit("alba:puff", { text: "hi" });
          bus.emit("open", { id: "about" });
        },
        8,
      );
    });

    it("sky", async () => {
      const { createSky } = await import("@/features/sky/engine/sky");
      await cycle("sky", () => {
        const c = document.createElement("canvas");
        document.body.append(c);
        const sky = createSky(c, { level: 1, moon: false });
        sky.setLevel(3);
        sky.push(100, 100, 1);
        return {
          destroy() {
            sky.destroy();
            c.remove();
          },
        };
      });
    });

    it("shout: choreography, wave and the wall's idle life (P-DEC-11); Alba's stargazing (P-DEC-14)", async () => {
      const { createAlbaStage } = await import("@/features/alba/engine/stage");
      const { performShout } = await import("@/features/shout/engine/shout");
      const { createWallLife } = await import("@/features/shout/engine/life");
      const { createStargaze } = await import("@/features/casper/engine/gaze");
      const { bus } = await import("@/features/os/model/bus");
      await cycle(
        "shout",
        () => {
          const host = document.createElement("div");
          document.body.append(host);
          const stage = createAlbaStage(host, { bus, unit: () => 2 });
          const life = createWallLife({
            stage: () => stage,
            wallX: () => stage.cat.x,
            busy: () => false,
            every: 50,
            chance: 1,
          });
          life.charge(0.66, 10);
          const gaze = createStargaze({
            stage: () => stage,
            stars: () => ({
              left: 100,
              right: 200,
              bottom: 160,
              x: 150,
              y: 100,
            }),
            wall: () => ({ left: 300, right: 400 }),
            every: 50,
            chance: 1,
          });
          const shout = performShout({
            bus,
            source: "wall",
            host,
            stage,
            spot: { x: stage.cat.x, dir: 1 },
            origin: { x: 300, y: 400 },
            text: "FUS RO DAH!",
            still: false,
            onShout: () => {},
          });
          return {
            destroy() {
              shout.destroy();
              gaze.destroy();
              life.destroy();
              stage.destroy();
              host.remove();
            },
          };
        },
        () => {
          // through the breath: the bubble and the wave are on screen
          frames(45);
          vi.advanceTimersByTime(60);
        },
      );
    });

    it("die (destroyed mid-roll)", async () => {
      const { createDie } = await import("@/features/dice/engine/die");
      await cycle("die", () => {
        const c = document.createElement("canvas");
        c.width = c.height = 172;
        document.body.append(c);
        const die = createDie(c);
        void die.roll(7);
        return {
          destroy() {
            die.destroy();
            c.remove();
          },
        };
      });
    });

    it("die (destroyed mid-spin)", async () => {
      const { createDie } = await import("@/features/dice/engine/die");
      await cycle("die spin", () => {
        const c = document.createElement("canvas");
        c.width = c.height = 172;
        document.body.append(c);
        const die = createDie(c);
        void die.spin({ dir: -1 });
        return {
          destroy() {
            die.destroy();
            c.remove();
          },
        };
      });
    });

    it("shout: the sign blown away (destroyed mid-flight)", async () => {
      const { blastText } = await import("@/features/shout/engine/blast");
      await cycle("text blast", () => {
        const floor = document.createElement("section");
        const b = document.createElement("button");
        b.className = "btn";
        b.textContent = "Throw";
        b.getBoundingClientRect = () =>
          ({ left: 40, top: 100, width: 120, height: 44 }) as DOMRect;
        floor.append(b);
        document.body.append(floor);
        const blast = blastText({
          targets: [b],
          stage: floor,
          origin: { x: 600, y: 500 },
          wave: { reach: 900, ms: 1100 },
        });
        return {
          destroy() {
            blast.destroy();
            floor.remove();
          },
        };
      });
    });

    it("confetti", async () => {
      const { party } = await import("@/features/dice/engine/party");
      await cycle("party", () => party(50));
    });

    it("Mordor walker", async () => {
      const { createElement } = await import("react");
      const { renderToStaticMarkup } = await import("react-dom/server");
      const { MordorBar } = await import("@/features/mordor/ui/MordorBar");
      const { createMordor } = await import("@/features/mordor/engine/walker");
      const html = renderToStaticMarkup(
        createElement(MordorBar, { camps: 5, onArrive: () => {} }),
      );
      await cycle("mordor", () => {
        const host = document.createElement("div");
        host.innerHTML = html;
        document.body.append(host);
        const m = createMordor(host.firstElementChild as HTMLElement, {
          onArrive: () => {},
        });
        m.set(0.6);
        return {
          destroy() {
            m.destroy();
            host.remove();
          },
        };
      });
    });

    it("world meter + dice outcomes", async () => {
      const { createWorldMeter } =
        await import("@/features/loot/model/worldMeter");
      const { createDiceOutcomes } = await import("@/features/dice/model/dice");
      const { bus } = await import("@/features/os/model/bus");
      await cycle(
        "world+dice",
        () => {
          const w = createWorldMeter({ bus, isQuest: () => false });
          const d = createDiceOutcomes({ bus });
          return {
            destroy() {
              w.destroy();
              d.destroy();
            },
          };
        },
        () => {
          bus.emit("rolled", { n: 4, source: "moon", forced: false });
          bus.emit("cat", { name: "pet" });
        },
      );
    });
    it("terminal (typing, palette, a command)", async () => {
      const { createTerminal } =
        await import("@/features/terminal/engine/terminal");
      const { bus } = await import("@/features/os/model/bus");
      const seed = (await import("../../supabase/seed/blocks.json")).default;
      const data = {
        help: seed["terminal.help"].en,
        chips: seed["terminal.chips"].en.chips,
        outputs: seed["terminal.outputs"].en,
        cv: seed["terminal.cv"].en,
        neofetch: seed["terminal.neofetch"].en,
        fortunes: seed["terminal.fortunes"].en.lines,
        catLines: seed["terminal.catLines"].en.lines,
        shows: seed["terminal.shows"].en,
        hackkaze: seed["terminal.hackkaze"].en,
        love: seed.love.en,
        shout: seed["roof.wall"].en.terminal,
        casper: seed["roof.casper"].en,
        quips: [] as Array<[number, string]>,
        links: [],
        quests: [{ id: "forge", name: "Forge", num: "13", href: "/q" }],
        posts: [],
      } as unknown as TerminalData;
      await cycle(
        "terminal",
        () => {
          const host = document.createElement("div");
          document.body.append(host);
          const t = createTerminal(host, {
            data,
            locale: "en",
            bus,
            small: () => false,
            touch: () => false,
            toyName: (m) => m,
            still: () => true,
            coat: () => "tabby",
            found: () => false,
            grant: () => {},
            loot: () => ({ total: 18, found: [] }),
            diceNote: () => "",
            doorWords: ["mellon"],
            openDoor: () => {},
            throwDie: () => Promise.resolve(0),
            feed: () => false,
            pet: () => {},
            party: () => {},
            open: () => {},
            close: () => {},
            wake: () => {},
            calm: () => {},
            setToy: () => {},
            shout: () => {},
            wideHost: () => document.body,
          });
          return {
            destroy() {
              t.destroy();
              host.remove();
            },
          };
        },
        () => {
          const i = document.querySelector<HTMLInputElement>("#term-cmd");
          if (!i) throw new Error("no input");
          i.value = "/wh";
          i.dispatchEvent(new Event("input"));
          i.value = "whoami";
          i.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
        },
        5,
      );
    });
  },
);
