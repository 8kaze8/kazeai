/**
 * Where a throw happens and what follows it (play.js `KOS.throwDie`,
 * `KOS.on('rolled')`, v2-b-wild.html `throwMoon`).
 *
 * - With no window open and the moon on screen (Roof/Desk), the moon is
 *   thrown; otherwise a popup die appears (P-DICE-02).
 * - Every roll emits `rolled`. 20 → loot + `crit` + eclipse. 1 → loot, quake,
 *   the popup is shoved off screen and the kernel panic opens.
 */
import { create } from "zustand";
import { createScope, type Engine } from "@/engine/lifecycle";
import type { AppBus, RollSource } from "@/features/os/model/bus";
import { useGame } from "@/features/loot/model/game";
import { grantTrigger, type LootRef } from "@/features/loot/model/loot";
import { loadedFace } from "./rolls";

export interface PopupState {
  id: number;
  n: number;
  forced: boolean;
  /** Still in the air. */
  busy: boolean;
  shoved: boolean;
}

export interface DiceUiState {
  popup: PopupState | null;
  /** Eclipse overlay key (null when none). */
  eclipse: number | null;
  /** Kernel panic key (null when none). */
  panic: number | null;
}

export const useDiceUi = create<DiceUiState>()(() => ({
  popup: null,
  eclipse: null,
  panic: null,
}));

/**
 * A moon thrower returns null when it cannot take the throw (camera on the
 * Dungeon/Lab). It rolls through `rollD20` itself, after its own guards.
 */
export type MoonThrower = (
  forced: number | undefined,
) => Promise<number> | null;

let moon: MoonThrower | null = null;
let hasWindow: () => boolean = () => false;
let seq = 0;
let popupDone: ((n: number) => void) | null = null;

/** The moon registers itself while mounted. Returns the unregister fn. */
export function registerMoon(fn: MoonThrower): () => void {
  moon = fn;
  return () => {
    if (moon === fn) moon = null;
  };
}

/** The window manager tells the dice whether a window is open. */
export function setWindowProbe(fn: () => boolean): () => void {
  hasWindow = fn;
  return () => {
    if (hasWindow === fn) hasWindow = () => false;
  };
}

/** `KOS.throwDie(f)`: roll (pity rule unless loaded) and throw. Resolves
 *  with the result, or 0 when a throw is already in the air. */
export function throwDie(forced?: number): Promise<number> {
  const f = loadedFace(forced);
  const ui = useDiceUi.getState();
  if (!hasWindow() && moon) {
    const p = moon(f);
    if (p) return p;
  }
  if (ui.popup?.busy) return Promise.resolve(0);
  const n = useGame.getState().rollD20(f);
  const id = ++seq;
  useDiceUi.setState({
    popup: { id, n, forced: f !== undefined, busy: true, shoved: false },
  });
  return new Promise<number>((res) => {
    popupDone = res;
  });
}

/** Called by the popup die when it landed. */
export function popupLanded(id: number, bus: AppBus): void {
  const p = useDiceUi.getState().popup;
  if (!p || p.id !== id) return;
  useDiceUi.setState({ popup: { ...p, busy: false } });
  bus.emit("rolled", { n: p.n, source: "popup", forced: p.forced });
  popupDone?.(p.n);
  popupDone = null;
}

export function dismissPopup(id?: number): void {
  const p = useDiceUi.getState().popup;
  if (!p || (id !== undefined && p.id !== id)) return;
  useDiceUi.setState({ popup: null });
}

export function dismissEclipse(): void {
  useDiceUi.setState({ eclipse: null });
}

export function closePanic(): void {
  useDiceUi.setState({ panic: null });
}

export interface DiceOutcomeOptions {
  bus: AppBus;
  /** Loot catalog (defaults to the prototype curio triggers). */
  catalog?: readonly LootRef[];
}

/** Subscribes to `rolled` and runs the consequences. Mount once. */
export function createDiceOutcomes(o: DiceOutcomeOptions): Engine {
  const scope = createScope();
  const openPanic = () => {
    if (useDiceUi.getState().panic !== null) return;
    grantTrigger(o.bus, "nat1", o.catalog);
    useDiceUi.setState({ panic: ++seq });
    o.bus.emit("panic", {});
  };
  scope.add(
    o.bus.on("rolled", ({ n, source }) => {
      if (n === 20) {
        grantTrigger(o.bus, "nat20", o.catalog);
        o.bus.emit("crit", { n: 20 });
        useDiceUi.setState({ eclipse: ++seq });
      }
      if (n === 1) {
        o.bus.emit("quake", {});
        const pop = source === "popup" && useDiceUi.getState().popup;
        if (pop) useDiceUi.setState({ popup: { ...pop, shoved: true } });
        scope.timeout(openPanic, pop ? 650 : 250);
      }
    }),
  );
  return { destroy: () => scope.destroy() };
}

export type { RollSource };
