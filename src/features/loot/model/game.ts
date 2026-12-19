/**
 * The game store (architecture §3): loot, world level and its bookkeeping,
 * secrets, the sealed door, Alba's coat, meals, the D20 pity counter and
 * the Word Wall's learned words (P-DEC-11) and whether Alba's tour was
 * taken or turned down.
 *
 * Persisted to localStorage under `kazeos:game` (version 1, P-DEC-03) with
 * `skipHydration: true`: the server and the first client render both use the
 * defaults, then `rehydrateGame()` runs in an effect after mount.
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { pityRoll } from "@/features/dice/model/rolls";
import { WORLD_MAX } from "./world";

export const GAME_STORAGE_KEY = "kazeos:game";
export const GAME_VERSION = 1;

/** Alba's tour: never offered yet, turned down, or taken (or skipped). */
export type TourStatus = "new" | "declined" | "done";

/** Persisted shape. */
export interface GameData {
  loot: string[];
  world: number;
  worldSeen: string[];
  calm: boolean;
  secrets: string[];
  door: boolean;
  coat: "tabby" | "black";
  fed: number;
  rollsSinceCrit: number;
  /** Word Wall: how many of its three words Alba knows (0…3). */
  words: number;
  /** Alba's tour: offered once, never again after a no. */
  tour: TourStatus;
}

/** The Word Wall's words (FUS, RO, DAH). */
export const WORD_COUNT = 3;

export const GAME_DEFAULTS: GameData = {
  loot: [],
  world: 0,
  worldSeen: [],
  calm: false,
  secrets: [],
  door: false,
  coat: "tabby",
  fed: 0,
  rollsSinceCrit: 0,
  words: 0,
  tour: "new",
};

/*
 * Storage is user-editable, so every field is checked; an invalid field
 * falls back to its default and unknown fields are dropped. Hand-written
 * (not zod) on purpose: this ships to every visitor and zod would add ~20 KB
 * gzip to the first load for one object.
 */
const strings = (v: unknown): string[] =>
  Array.isArray(v) && v.every((x) => typeof x === "string") ? [...v] : [];
const count = (v: unknown, max: number, d: number): number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= max ? v : d;
const flag = (v: unknown, d: boolean): boolean =>
  typeof v === "boolean" ? v : d;

/** Parses anything (old/tampered storage) into valid game data. */
export function sanitizeGame(raw: unknown): GameData {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw))
    return { ...GAME_DEFAULTS, loot: [], worldSeen: [], secrets: [] };
  const r = raw as Record<string, unknown>;
  return {
    loot: strings(r.loot),
    world: count(r.world, WORLD_MAX, 0),
    worldSeen: strings(r.worldSeen),
    calm: flag(r.calm, false),
    secrets: strings(r.secrets),
    door: flag(r.door, false),
    coat: r.coat === "black" || r.coat === "tabby" ? r.coat : "tabby",
    fed: count(r.fed, Number.MAX_SAFE_INTEGER, 0),
    rollsSinceCrit: count(r.rollsSinceCrit, Number.MAX_SAFE_INTEGER, 0),
    // added after v1 shipped: older saves simply have none yet
    words: count(r.words, WORD_COUNT, 0),
    // added after v1 shipped, like `words`: no version bump
    tour: r.tour === "declined" || r.tour === "done" ? r.tour : "new",
  };
}

export interface GameActions {
  /** Adds loot keys; returns only the ones that were new. */
  grant(keys: readonly string[]): string[];
  has(key: string): boolean;
  setWorld(level: number): void;
  /** Marks a bump key as counted; false if it already was. */
  markSeen(key: string): boolean;
  /** Calm on/off. Turning calm on forgets counted keys (prototype). */
  setCalm(calm: boolean): void;
  clearSeen(): void;
  addSecret(key: string): void;
  openDoor(): void;
  setCoat(c: GameData["coat"]): void;
  /** Counts a meal; returns the index of the feeding line to say. */
  eat(): number;
  /** Rolls a D20 with the pity rule; `forced` bypasses it (loaded die). */
  rollD20(forced?: number, rnd?: () => number): number;
  /** Word Wall: learns the next word; returns how many are known now. */
  learnWord(): number;
  /** All three words at once (`fusrodah` in the terminal). */
  learnAll(): void;
  /** Alba's tour was turned down or taken. */
  setTour(t: TourStatus): void;
  /** "Reset progress": back to defaults (and storage). */
  reset(): void;
}

export type GameState = GameData & GameActions;

/*
 * zustand's persist writes on EVERY setState, even before rehydration. A game
 * action fired before `rehydrateGame()` (the world meter announcing level 0
 * on mount, say) would overwrite the saved progress with defaults. Writes are
 * therefore ignored until hydration has started.
 */
let canWrite = false;
/*
 * Storage can also be unavailable: blocked site data makes every
 * `localStorage` access throw (SecurityError), and a full quota makes
 * writes throw. zustand calls setItem from every `set` without a catch, so
 * the game would break on its first action. Instead it plays on in memory
 * and simply is not saved.
 */
const guardedStorage = createJSONStorage<GameData>(() => ({
  getItem: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  setItem: (k, v) => {
    if (!canWrite) return;
    try {
      localStorage.setItem(k, v);
    } catch {
      // not saved (see above)
    }
  },
  removeItem: (k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      // not saved (see above)
    }
  },
}));

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      ...GAME_DEFAULTS,
      grant(keys) {
        const owned = new Set(get().loot);
        const fresh = [...new Set(keys)].filter((k) => !owned.has(k));
        if (fresh.length) set({ loot: [...get().loot, ...fresh] });
        return fresh;
      },
      has: (key) => get().loot.includes(key),
      setWorld(level) {
        set({ world: Math.max(0, Math.min(WORLD_MAX, Math.round(level))) });
      },
      markSeen(key) {
        if (get().worldSeen.includes(key)) return false;
        set({ worldSeen: [...get().worldSeen, key] });
        return true;
      },
      setCalm(calm) {
        set(calm ? { calm, worldSeen: [] } : { calm });
      },
      clearSeen: () => set({ worldSeen: [] }),
      addSecret(key) {
        if (!get().secrets.includes(key))
          set({ secrets: [...get().secrets, key] });
      },
      openDoor: () => set({ door: true }),
      setCoat: (c) => set({ coat: c }),
      eat() {
        const i = get().fed;
        set({ fed: i + 1 });
        return i;
      },
      rollD20(forced, rnd) {
        const r = pityRoll(get().rollsSinceCrit, rnd, forced);
        if (r.dry !== get().rollsSinceCrit) set({ rollsSinceCrit: r.dry });
        return r.n;
      },
      learnWord() {
        const n = Math.min(WORD_COUNT, get().words + 1);
        if (n !== get().words) set({ words: n });
        return n;
      },
      learnAll() {
        if (get().words !== WORD_COUNT) set({ words: WORD_COUNT });
      },
      setTour(t) {
        if (get().tour !== t) set({ tour: t });
      },
      reset() {
        set({ ...GAME_DEFAULTS });
      },
    }),
    {
      name: GAME_STORAGE_KEY,
      version: GAME_VERSION,
      skipHydration: true,
      storage: guardedStorage,
      onRehydrateStorage: () => {
        canWrite = true;
      },
      partialize: (s): GameData => ({
        loot: s.loot,
        world: s.world,
        worldSeen: s.worldSeen,
        calm: s.calm,
        secrets: s.secrets,
        door: s.door,
        coat: s.coat,
        fed: s.fed,
        rollsSinceCrit: s.rollsSinceCrit,
        words: s.words,
        tour: s.tour,
      }),
      // v1 is the first version: anything else is sanitized to v1.
      migrate: (persisted) => sanitizeGame(persisted),
      merge: (persisted, current) =>
        persisted === undefined || persisted === null
          ? current
          : { ...current, ...sanitizeGame(persisted) },
    },
  ),
);

/** Call once in an effect after mount (see `skipHydration`). */
export function rehydrateGame(): Promise<void> {
  return Promise.resolve(useGame.persist.rehydrate());
}
