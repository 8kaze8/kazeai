/** Shared Alba engine types. */
import type { CatEventName } from "@/features/os/model/bus";

/** Something Alba can stand on (floor, ledge, window top). */
export interface Surface {
  key: string;
  x1: number;
  x2: number;
  /** Top edge (where her feet go). */
  y: number;
  /** Bottom edge (windows only: solid sides). */
  y2?: number;
  /** The element to shake on a bonk (windows). */
  el?: HTMLElement | null;
  /** A window top (perch target, layering). */
  win?: boolean;
}

/** What she is hunting: the laser dot, the yarn ball or a lure. */
export interface Toy {
  x: number;
  y: number;
  speed: number;
  active: boolean;
}

/** Behaviour states (`think()`), plus P-DEC-01 `held` and `hiss`. */
export type CatState =
  | "sleep"
  | "peek"
  | "stretch"
  | "sit"
  | "loaf"
  | "groom"
  | "walk"
  | "chase"
  | "stalk"
  | "wiggle"
  | "prep"
  | "air"
  | "land"
  | "bat"
  | "dizzy"
  | "pet"
  | "angry"
  | "eat"
  | "tobowl"
  | "held"
  | "hiss";

/** A meal in progress (stage `feed()`). */
export interface Meal {
  x(): number;
  key(): string;
  progress(p: number): void;
  done(): void;
}

/** Everything the cat asks of the world. */
export interface CatEnv {
  still(): boolean;
  small(): boolean;
  vw(): number;
  vh(): number;
  toy(): Toy;
  surfaces(): readonly Surface[];
  under(t: Toy): Surface | undefined;
  perch(): Surface | null;
  /** Low ceiling (Dungeon): sitting becomes loafing. */
  low(): boolean;
  /** Top of the open window, or null when none (layering). */
  topWinTop(): number | null;
  knock(x: number, y: number, r: number, vx: number, vy: number): void;
  fx(text: string, x: number, y: number): void;
  event(name: CatEventName): void;
  swat(x: number, y: number, dir: number): void;
  /** Shake a window she bonked into. */
  shake(s: Surface, dir: number): void;
  /** Layer z-index changed (1050 above windows, 15 behind). */
  layer(z: number): void;
  rnd(): number;
}
