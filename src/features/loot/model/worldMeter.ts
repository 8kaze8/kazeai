/**
 * The world meter runtime: listens to the bus, applies the bump rules from
 * `world.ts`, keeps the 2.2 s spacing queue and writes the level to the game
 * store. Emits `world` ({ level, was }) and `calm`. UI (pips, tips, buttons)
 * and side effects (sky, torches, backflip) subscribe to those events.
 */
import { createScope, type Engine } from "@/engine/lifecycle";
import type { AppBus } from "@/features/os/model/bus";
import { useGame } from "./game";
import {
  acceptsBump,
  bumpDelay,
  COUNTED_CAT_EVENTS,
  floorKey,
  openKey,
  WORLD_MAX,
} from "./world";

export interface WorldMeterOptions {
  bus: AppBus;
  /** Whether a view id is a quest (all quests count as one bump kind). */
  isQuest: (id: string) => boolean;
  now?: () => number;
}

export interface WorldMeter extends Engine {
  readonly level: number;
  readonly calm: boolean;
  bump(key: string): void;
  set(level: number): void;
  /** "Wake the whole world" (P-WORLD-05). */
  wakeAll(): void;
  /** "Keep the world asleep" / "Let it wake up" toggle (P-WORLD-06). */
  toggleCalm(): void;
  /** Terminal `calm`: only if not already calm (P-WORLD-12). */
  calmDown(): void;
  /** "Reset progress" (P-DEC-03): drop queued bumps, back to level 0. */
  reset(): void;
}

export function createWorldMeter(o: WorldMeterOptions): WorldMeter {
  const scope = createScope();
  const now = o.now ?? (() => performance.now());
  const game = useGame;
  let last = -1e9;
  let pending = 0;
  let cancelTimer: (() => void) | null = null;

  const set = (n: number) => {
    const was = game.getState().world;
    game.getState().setWorld(n);
    o.bus.emit("world", { level: game.getState().world, was });
  };

  const drain = () => {
    cancelTimer = null;
    const s = game.getState();
    if (pending <= 0 || s.calm || s.world >= WORLD_MAX) {
      pending = 0;
      return;
    }
    pending--;
    last = now();
    set(s.world + 1);
    if (pending > 0) cancelTimer = scope.timeout(drain, bumpDelay(last, now()));
  };

  const bump = (key: string) => {
    const s = game.getState();
    const ok = acceptsBump(
      { calm: s.calm, level: s.world, pending, seen: new Set(s.worldSeen) },
      key,
    );
    if (!ok) return;
    s.markSeen(key);
    pending++;
    if (cancelTimer) return;
    const wait = bumpDelay(last, now());
    if (wait > 0) {
      cancelTimer = scope.timeout(drain, wait);
      return;
    }
    // Same tick, but after every other handler of the event that caused the
    // bump: the prototype says the cat line first, then the level tip.
    let live = true;
    cancelTimer = () => {
      live = false;
    };
    queueMicrotask(() => {
      if (live && !scope.destroyed) drain();
    });
  };

  const clearQueue = () => {
    pending = 0;
    cancelTimer?.();
    cancelTimer = null;
  };

  const setCalm = (calm: boolean) => {
    game.getState().setCalm(calm);
    o.bus.emit("calm", { calm });
  };

  scope.add(o.bus.on("open", ({ id }) => bump(openKey(id, o.isQuest(id)))));
  for (const k of ["fed", "rolled", "made", "ship", "shout"] as const) {
    scope.add(o.bus.on(k, () => bump(k)));
  }
  scope.add(
    o.bus.on("cat", ({ name }) => {
      if (COUNTED_CAT_EVENTS.has(name)) bump(name);
    }),
  );
  scope.add(
    o.bus.on("floor", ({ floor, was }) => {
      const k = floor !== was ? floorKey(floor) : null;
      if (k) bump(k);
    }),
  );

  return {
    get level() {
      return game.getState().world;
    },
    get calm() {
      return game.getState().calm;
    },
    bump,
    set,
    wakeAll() {
      clearQueue();
      if (game.getState().calm) setCalm(false);
      set(WORLD_MAX);
    },
    toggleCalm() {
      const calm = !game.getState().calm;
      clearQueue();
      setCalm(calm);
      game.getState().clearSeen();
      if (calm) set(0);
    },
    calmDown() {
      if (!game.getState().calm) this.toggleCalm();
    },
    reset() {
      clearQueue();
      last = -1e9;
      set(0);
    },
    destroy: () => scope.destroy(),
  };
}
