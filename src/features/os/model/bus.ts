/**
 * The app-wide event bus: ONE EventMap for every event the prototype emits
 * (`KOS.emit` / `KOS.on` across kazeos/*.js and v2-b-wild.html), with
 * normalized payloads. Engines receive this bus by injection; React uses
 * `useBusEvent` from `features/os/ui/hooks.ts`.
 */
import { createBus, type Bus } from "@/engine/bus";

/** No payload. */
export type Empty = Record<never, never>;

/** 0 Roof · 1 Desk · 2 Dungeon · 3 Research Lab. */
export type Floor = 0 | 1 | 2 | 3;

/** Where a D20 was thrown from. */
export type RollSource = "moon" | "popup" | "terminal" | "quest" | "hack";

/** Who made Alba shout: the Word Wall or the terminal's `fusrodah`. */
export type ShoutSource = "wall" | "terminal";

/** Alba's toy (`KOS.setToy`). */
export type ToyMode = "laser" | "yarn" | "nap";

/** Alba coats (`KOS.coats`). */
export type CoatName = "tabby" | "black";

/**
 * Cat events (`onEvent` in alba.js + the P-DEC-01 additions).
 * Counted for the world meter: wake, pounce, catch, bonk, pet, topple.
 */
export type CatEventName =
  | "wake"
  | "pounce"
  | "catch"
  | "bonk"
  | "topple"
  | "pet"
  | "angry"
  | "land"
  | "fed"
  // P-DEC-01 (old-site interactions on the new Alba)
  | "mrrow"
  | "hiss"
  | "grab"
  | "drop"
  | "curious";

export interface AppEvents {
  /** A view was opened or re-focused (`KOS.emit('open', id)`). */
  open: { id: string };
  /** The window (all tabs) closed. */
  close: Empty;
  /** Fresh loot was granted (only keys not owned before). */
  loot: { keys: string[] };
  /** A die left the hand (legacy `roll`). */
  roll: { source: RollSource };
  /** Every finished roll. `forced` = loaded die (`roll d20 N`). */
  rolled: { n: number; source: RollSource; forced: boolean };
  /** Natural 20 (after loot was granted). */
  crit: { n: 20 };
  /** Kernel panic opened. */
  panic: Empty;
  /** Kernel panic dismissed → reboot overlay. */
  reboot: Empty;
  /** Alba finished a meal; `line` is the feeding line she said. */
  fed: { line: string };
  /** Ad Forge produced an ad. */
  made: Empty;
  /** A pipeline finished (Creative Factory step 6). */
  ship: Empty;
  /** Status-line text (`.side`). */
  say: { text: string };
  /** An ad was put on the moon. */
  moon: { image: CanvasImageSource };
  /** The wide `sl` train position, page pixels. */
  train: { x: number; y: number };
  /** hackkaze nat 1: "Alba unplugged the router" (quake). */
  router: Empty;
  /** `rm -rf` in the terminal (quake). */
  rmrf: Empty;
  /** A command ran in the terminal (never its text). */
  command: Empty;
  /** A command was sent from a post to the terminal. */
  "lab-run": { cmd: string };
  /** Clock toggled hobbit time. */
  clock: { hobbit: boolean };
  /** Something happened to Alba. */
  cat: { name: CatEventName };
  /** World level changed (`onLevel(n, was)`). */
  world: { level: number; was: number };
  /** World calm toggled. */
  calm: { calm: boolean };
  /** Camera moved to another floor. */
  floor: { floor: Floor; was: Floor };
  /** Toy changed (`KOS.setToy`). */
  toy: { mode: ToyMode };
  /** Coat changed (`cat.recoat`). */
  coat: { coat: CoatName };
  /** Alba shouted FUS RO DAH (P-DEC-11): the wave starts at her mouth
   *  (page px) and travels in `dir` (±1). The sky, the moon, the toys and
   *  the floors react; under reduced motion only the flash and the words. */
  shout: { x: number; y: number; dir: number; source: ShoutSource };
  /** The screen shook (nat 1, rm -rf, router). */
  quake: Empty;
  /** Layout moved (window drag/open/close, floor transition end, fonts):
   *  cached rects must be re-measured. */
  layout: Empty;
  /** Start Alba's tour from its first stop (Strip button, `tour`). */
  tour: Empty;
  /** Ask Alba to do a backflip (nat 20 eclipse end, world 5, train). */
  "alba:trick": Empty;
  /** Ask Alba to say something in a speech puff. Offsets are in Alba units
   *  relative to her feet (defaults: −40, −96 like lab.js `say`). */
  "alba:puff": { text: string; dx?: number; dy?: number };
}

export type AppBus = Bus<AppEvents>;

/** The singleton bus. Import it only from UI / model code. */
export const bus: AppBus = createBus<AppEvents>();
