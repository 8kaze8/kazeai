// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createBus } from "@/engine/bus";
import type { AppEvents } from "@/features/os/model/bus";
import {
  GAME_DEFAULTS,
  GAME_STORAGE_KEY,
  rehydrateGame,
  sanitizeGame,
  useGame,
} from "./game";
import { grantTrigger, keysFor, CURIO_TRIGGERS } from "./loot";

beforeEach(async () => {
  localStorage.clear();
  await rehydrateGame();
  useGame.setState({ ...GAME_DEFAULTS });
});

describe("game store", () => {
  it("grants each loot key once", () => {
    const g = useGame.getState();
    expect(g.grant(["c1", "c3"])).toEqual(["c1", "c3"]);
    expect(useGame.getState().grant(["c1", "c4"])).toEqual(["c4"]);
    expect(useGame.getState().loot).toEqual(["c1", "c3", "c4"]);
  });
  it("persists to kazeos:game (v1) and rehydrates", async () => {
    useGame.getState().grant(["l1"]);
    useGame.getState().setWorld(3);
    useGame.getState().openDoor();
    const raw = JSON.parse(localStorage.getItem(GAME_STORAGE_KEY) ?? "{}");
    expect(raw.version).toBe(1);
    expect(raw.state).toMatchObject({ loot: ["l1"], world: 3, door: true });
    expect(raw.state.grant).toBeUndefined();
    useGame.setState({ ...GAME_DEFAULTS }, false);
    localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(raw));
    await rehydrateGame();
    expect(useGame.getState()).toMatchObject({
      loot: ["l1"],
      world: 3,
      door: true,
    });
  });
  it("sanitizes tampered storage", async () => {
    localStorage.setItem(
      GAME_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: { loot: "nope", world: 99, coat: "green", fed: 2 },
      }),
    );
    await rehydrateGame();
    expect(useGame.getState()).toMatchObject({
      loot: [],
      world: 0,
      coat: "tabby",
      fed: 2,
    });
    expect(sanitizeGame(null)).toEqual(GAME_DEFAULTS);
  });
  it("checks every persisted field", () => {
    expect(
      sanitizeGame({
        loot: ["l1", 2],
        world: 2.5,
        worldSeen: ["quest"],
        calm: "yes",
        secrets: ["love"],
        door: true,
        coat: "black",
        fed: -1,
        rollsSinceCrit: 3,
        extra: "dropped",
      }),
    ).toEqual({
      ...GAME_DEFAULTS,
      worldSeen: ["quest"],
      secrets: ["love"],
      door: true,
      coat: "black",
      rollsSinceCrit: 3,
    });
    expect(sanitizeGame([1])).toEqual(GAME_DEFAULTS);
    expect(sanitizeGame({ world: 5 }).world).toBe(5);
    expect(sanitizeGame({ world: 6 }).world).toBe(0);
  });
  it("rolls with the persisted pity counter", () => {
    const g = useGame.getState();
    const face = (n: number) => () => (n - 1) / 20 + 0.001;
    for (const n of [5, 6, 7, 8])
      expect(useGame.getState().rollD20(undefined, face(n))).toBe(n);
    expect(useGame.getState().rollsSinceCrit).toBe(4);
    expect([1, 20]).toContain(useGame.getState().rollD20(undefined, face(9)));
    expect(useGame.getState().rollsSinceCrit).toBe(0);
    expect(g.rollD20(13)).toBe(13);
    expect(useGame.getState().rollsSinceCrit).toBe(0);
  });
  it("learns the Word Wall's words, saves them and forgets them on reset (P-DEC-11)", async () => {
    expect(useGame.getState().words).toBe(0);
    expect(useGame.getState().learnWord()).toBe(1);
    expect(useGame.getState().learnWord()).toBe(2);
    expect(useGame.getState().learnWord()).toBe(3);
    expect(useGame.getState().learnWord()).toBe(3); // three words, no more
    const raw = JSON.parse(localStorage.getItem(GAME_STORAGE_KEY) ?? "{}");
    expect(raw.version).toBe(1);
    expect(raw.state.words).toBe(3);
    useGame.setState({ ...GAME_DEFAULTS }, false);
    localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(raw));
    await rehydrateGame();
    expect(useGame.getState().words).toBe(3);
    useGame.getState().reset();
    expect(useGame.getState().words).toBe(0);
    useGame.getState().learnAll();
    expect(useGame.getState().words).toBe(3);
  });
  it("reads saves from before the Word Wall, and tampered words", () => {
    // a v1 save written before the field existed
    expect(sanitizeGame({ loot: ["c1"], world: 2 }).words).toBe(0);
    expect(sanitizeGame({ words: 2 }).words).toBe(2);
    expect(sanitizeGame({ words: 4 }).words).toBe(0);
    expect(sanitizeGame({ words: -1 }).words).toBe(0);
    expect(sanitizeGame({ words: 1.5 }).words).toBe(0);
    expect(sanitizeGame({ words: "3" }).words).toBe(0);
  });
  it("remembers the tour's answer, without a version bump; reset asks again", async () => {
    expect(useGame.getState().tour).toBe("new");
    useGame.getState().setTour("declined");
    const raw = JSON.parse(localStorage.getItem(GAME_STORAGE_KEY) ?? "{}");
    expect(raw.version).toBe(1);
    expect(raw.state.tour).toBe("declined");
    useGame.setState({ ...GAME_DEFAULTS }, false);
    localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(raw));
    await rehydrateGame();
    expect(useGame.getState().tour).toBe("declined");
    useGame.getState().setTour("done");
    expect(useGame.getState().tour).toBe("done");
    useGame.getState().reset();
    expect(useGame.getState().tour).toBe("new");
  });
  it("reads saves from before the tour, and tampered tour values", () => {
    expect(sanitizeGame({ loot: ["c1"], words: 2 }).tour).toBe("new");
    expect(sanitizeGame({ tour: "declined" }).tour).toBe("declined");
    expect(sanitizeGame({ tour: "done" }).tour).toBe("done");
    expect(sanitizeGame({ tour: "maybe" }).tour).toBe("new");
    expect(sanitizeGame({ tour: true }).tour).toBe("new");
  });
  it("counts meals and resets progress", () => {
    expect(useGame.getState().eat()).toBe(0);
    expect(useGame.getState().eat()).toBe(1);
    useGame.getState().reset();
    expect(useGame.getState()).toMatchObject(GAME_DEFAULTS);
  });
});

describe("loot triggers", () => {
  it("maps triggers to keys and announces fresh grants only", () => {
    expect(keysFor("nat20", CURIO_TRIGGERS)).toEqual(["c3"]);
    const bus = createBus<AppEvents>();
    const seen: string[][] = [];
    bus.on("loot", ({ keys }) => seen.push(keys));
    grantTrigger(bus, "fed");
    grantTrigger(bus, "fed");
    expect(seen).toEqual([["c1"]]);
  });
});

describe("hydration guard", () => {
  it("never overwrites saved progress before rehydration", async () => {
    vi.resetModules();
    localStorage.clear();
    localStorage.setItem(
      GAME_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: { ...GAME_DEFAULTS, world: 4, loot: ["c3"] },
      }),
    );
    const fresh = await import("./game");
    fresh.useGame.getState().setWorld(0); // e.g. a meter announcing level 0 on mount
    expect(
      JSON.parse(localStorage.getItem(GAME_STORAGE_KEY) ?? "{}").state.world,
    ).toBe(4);
    await fresh.rehydrateGame();
    expect(fresh.useGame.getState()).toMatchObject({ world: 4, loot: ["c3"] });
  });
});

describe("blocked storage", () => {
  it("plays on in memory when every storage access throws", async () => {
    vi.resetModules();
    const own = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    // Site data blocked: even reading `localStorage` throws (SecurityError).
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("The operation is insecure.", "SecurityError");
      },
    });
    try {
      const fresh = await import("./game");
      await expect(fresh.rehydrateGame()).resolves.toBeUndefined();
      const g = fresh.useGame.getState();
      expect(g.grant(["c1"])).toEqual(["c1"]);
      expect(fresh.useGame.getState().eat()).toBe(0);
      fresh.useGame.getState().setCoat("black");
      fresh.useGame.getState().rollD20(20);
      fresh.useGame.getState().reset();
      expect(fresh.useGame.getState()).toMatchObject(GAME_DEFAULTS);
      fresh.useGame.getState().grant(["c3"]);
      expect(fresh.useGame.getState().loot).toEqual(["c3"]);
    } finally {
      if (own) Object.defineProperty(globalThis, "localStorage", own);
    }
  });
});
