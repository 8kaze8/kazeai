/**
 * The game store (architecture §3): loot, world level and its bookkeeping,
 * secrets, the sealed door, Alba's coat, meals and the D20 pity counter.
 *
 * Persisted to localStorage under `kazeos:game` (version 1, P-DEC-03) with
 * `skipHydration: true`: the server and the first client render both use the
 * defaults, then `rehydrateGame()` runs in an effect after mount.
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { z } from "zod";
import { pityRoll } from "@/features/dice/model/rolls";
import { WORLD_MAX } from "./world";

export const GAME_STORAGE_KEY = "kazeos:game";
export const GAME_VERSION = 1;

const coat = z.enum(["tabby", "black"]);

/** Persisted shape. Unknown/invalid fields fall back to defaults. */
const gameData = z.object({
  loot: z.array(z.string()).catch([]),
  world: z.number().int().min(0).max(WORLD_MAX).catch(0),
  worldSeen: z.array(z.string()).catch([]),
  calm: z.boolean().catch(false),
  secrets: z.array(z.string()).catch([]),
  door: z.boolean().catch(false),
  coat: coat.catch("tabby"),
  fed: z.number().int().min(0).catch(0),
  rollsSinceCrit: z.number().int().min(0).catch(0),
});

export type GameData = z.infer<typeof gameData>;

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
};

/** Parses anything (old/tampered storage) into valid game data. */
export function sanitizeGame(raw: unknown): GameData {
  const r = gameData.safeParse(raw);
  return r.success ? r.data : { ...GAME_DEFAULTS };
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
const guardedStorage = createJSONStorage<GameData>(() => ({
  getItem: (k) => localStorage.getItem(k),
  setItem: (k, v) => {
    if (canWrite) localStorage.setItem(k, v);
  },
  removeItem: (k) => localStorage.removeItem(k),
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
