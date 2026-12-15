// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBus } from "@/engine/bus";
import type { AppEvents } from "@/features/os/model/bus";
import {
  acceptsBump,
  bumpDelay,
  floorKey,
  openKey,
  skyForWorld,
  WORLD_MAX,
} from "./world";
import { GAME_DEFAULTS, useGame } from "./game";
import { createWorldMeter } from "./worldMeter";

describe("world bump rules (pure)", () => {
  const base = { calm: false, level: 0, pending: 0, seen: new Set<string>() };
  it("each new kind counts once", () => {
    expect(acceptsBump(base, "fed")).toBe(true);
    expect(acceptsBump({ ...base, seen: new Set(["fed"]) }, "fed")).toBe(false);
  });
  it("calm freezes, level 5 is the top, the queue counts", () => {
    expect(acceptsBump({ ...base, calm: true }, "x")).toBe(false);
    expect(acceptsBump({ ...base, level: WORLD_MAX }, "x")).toBe(false);
    expect(acceptsBump({ ...base, level: 3, pending: 2 }, "x")).toBe(false);
    expect(acceptsBump({ ...base, level: 3, pending: 1 }, "x")).toBe(true);
  });
  it("level-ups are 2.2 s apart", () => {
    expect(bumpDelay(-1e9, 0)).toBe(0);
    expect(bumpDelay(1000, 2000)).toBe(1200);
    expect(bumpDelay(1000, 4000)).toBe(0);
  });
  it("keys and sky levels", () => {
    expect(openKey("forge", true)).toBe("quest");
    expect(openKey("about", false)).toBe("about");
    expect(floorKey(1)).toBeNull();
    expect(floorKey(3)).toBe("floor3");
    expect([0, 1, 2, 3, 4, 5].map(skyForWorld)).toEqual([1, 2, 2, 3, 4, 5]);
  });
});

describe("world meter (runtime)", () => {
  let t = 0;
  beforeEach(() => {
    vi.useFakeTimers();
    t = 0;
    useGame.setState({ ...GAME_DEFAULTS });
  });
  afterEach(() => vi.useRealTimers());
  const make = () => {
    const bus = createBus<AppEvents>();
    const levels: number[] = [];
    bus.on("world", ({ level }) => levels.push(level));
    const m = createWorldMeter({
      bus,
      isQuest: (id) => id === "forge",
      now: () => t,
    });
    const advance = async (ms: number) => {
      t += ms;
      await vi.advanceTimersByTimeAsync(ms);
    };
    return { bus, levels, m, advance };
  };

  it("queues level-ups 2.2 s apart (P-WORLD-03/04)", async () => {
    const { bus, levels, m, advance } = make();
    bus.emit("fed", { line: "" });
    bus.emit("rolled", { n: 4, source: "moon", forced: false });
    bus.emit("cat", { name: "wake" });
    bus.emit("cat", { name: "land" }); // not counted
    bus.emit("fed", { line: "" }); // already counted
    await advance(0);
    expect(levels).toEqual([1]);
    await advance(2199);
    expect(levels).toEqual([1]);
    await advance(1);
    expect(levels).toEqual([1, 2]);
    await advance(2200);
    expect(levels).toEqual([1, 2, 3]);
    await advance(10000);
    expect(m.level).toBe(3);
    m.destroy();
  });

  it("every quest counts as one kind; floors except the Desk count", async () => {
    const { bus, levels, m, advance } = make();
    bus.emit("open", { id: "forge" });
    await advance(3000);
    bus.emit("open", { id: "forge" });
    bus.emit("floor", { floor: 1, was: 0 });
    await advance(3000);
    expect(levels).toEqual([1]);
    bus.emit("floor", { floor: 2, was: 1 });
    await advance(0);
    expect(levels).toEqual([1, 2]);
    m.destroy();
  });

  it("calm resets to 0, freezes and forgets counted keys; wakeAll jumps to 5", async () => {
    const { bus, levels, m, advance } = make();
    bus.emit("made", {});
    await advance(0);
    m.toggleCalm();
    expect(m.calm).toBe(true);
    expect(m.level).toBe(0);
    bus.emit("ship", {});
    await advance(3000);
    expect(m.level).toBe(0);
    m.toggleCalm();
    bus.emit("made", {}); // counts again after calm was lifted
    await advance(0);
    expect(m.level).toBe(1);
    m.wakeAll();
    expect(m.level).toBe(5);
    expect(levels.at(-1)).toBe(5);
    m.calmDown();
    expect(m.calm).toBe(true);
    m.calmDown();
    expect(m.calm).toBe(true);
    m.destroy();
  });

  it("the level-up tip comes after the cat event's own handlers", async () => {
    const bus = createBus<AppEvents>();
    const said: string[] = [];
    const m = createWorldMeter({ bus, isQuest: () => false, now: () => t });
    bus.on("world", ({ level }) => said.push(`tip${level}`));
    bus.on("cat", ({ name }) => said.push(name));
    bus.emit("cat", { name: "wake" });
    await Promise.resolve();
    expect(said).toEqual(["wake", "tip1"]);
    m.destroy();
  });
});
