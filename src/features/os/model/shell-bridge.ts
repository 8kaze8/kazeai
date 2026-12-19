/**
 * The shell's controls, for code that lives outside the React tree's reach
 * (the terminal in P6, the Ad Forge in P5): the prototype's `KOS.open`,
 * `KOS.close`, `go`, `KOS.w` and `KOS.setToy`. The shell registers itself
 * while mounted; everything is a no-op before that.
 */
import type { WorldMeter } from "@/features/loot/model/worldMeter";
import type { AppId } from "@/features/windows/model/views";
import type { Floor, ToyMode } from "./bus";

export interface ShellBridge {
  /** Open a window that has a route (locale-less href, e.g. "/cv"). */
  openRoute(href: string): void;
  /** Open a window without a route (terminal, Ad Forge, …). */
  openApp(app: AppId): void;
  /** Close the window and all its tabs. */
  closeWindow(): void;
  /**
   * Move the camera; `quiet` keeps an open window open (`sl`);
   * `navigate: false` leaves the URL alone (a window route follows).
   */
  go(n: Floor, opts?: { quiet?: boolean; navigate?: boolean }): void;
  floor(): Floor;
  /** The world meter (`wake`, `calm` in the terminal). */
  world(): WorldMeter | null;
  setToy(m: ToyMode): void;
}

let bridge: ShellBridge | null = null;

export function setShellBridge(b: ShellBridge | null): void {
  bridge = b;
}

export function getShellBridge(): ShellBridge | null {
  return bridge;
}
