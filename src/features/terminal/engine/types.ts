/**
 * What the terminal engine needs from the rest of the site, injected by the
 * React pane (`ui/Terminal.tsx`). The engine never imports React or the
 * shell; everything arrives here.
 */
import type { AppBus, CoatName, ToyMode } from "@/features/os/model/bus";
import type { TerminalData } from "../model/data";
import type { Child } from "./dom";

export interface TerminalDeps {
  data: TerminalData;
  locale: string;
  bus: AppBus;
  /** Phone layout (`KOS.small()`). */
  small(): boolean;
  /** Touch only, no keyboard to hand: "tap to…" hints (D-08). */
  touch(): boolean;
  /** Reduced motion (`KOS.still`). */
  still(): boolean;
  coat(): CoatName;
  /** Loot with this trigger has been found (`has()`). */
  found(trigger: string): boolean;
  /** `KOS.grant(trigger)`. */
  grant(trigger: string): void;
  /** Loot names/values found so far, and how many exist. */
  loot(): { total: number; found: Array<{ name: string; value: string }> };
  /** The D20 note for a result (`KOS.noteFor`). */
  diceNote(n: number): string;
  /** Words that open the sealed door (`mellon`, `friend`, …). */
  doorWords: readonly string[];
  openDoor(): void;
  throwDie(forced?: number): Promise<number>;
  feed(): boolean;
  pet(): void;
  party(): void;
  /** `KOS.open(id)`: a quest key, a view id, an app or `post:<href>`. */
  open(id: string): void;
  /** Close the window (`exit`). */
  close(): void;
  wake(): void;
  calm(): void;
  setToy(m: ToyMode): void;
  /**
   * `fusrodah` (P-DEC-11): Alba knows the words now, the curio is hers,
   * and she shouts on the Roof if it is in view.
   */
  shout(): void;
  /** The toy's name in the page's language, lower case (A-03). */
  toyName(m: ToyMode): string;
  /** Where full-screen shows go (the desktop root). */
  wideHost(): HTMLElement;
}

/** What the engine lends to its lazily loaded parts (hackkaze, love). */
export interface TermCtx {
  deps: TerminalDeps;
  /** The terminal root (the love drawing covers it). */
  root: HTMLElement;
  /** The log's view (shows cover it). */
  view: HTMLElement;
  /** The log itself (`fusrodah` blasts it clean). */
  log: HTMLElement;
  out(kids: Child | Child[], cls?: string): HTMLParagraphElement;
  art(text: string, cls?: string): HTMLParagraphElement;
  /** `<button data-open>` (opens a view). */
  link(id: string, text: string): HTMLButtonElement;
  /** `<button data-c>` (runs a command). */
  cmd(command: string, text: string): HTMLButtonElement;
  /** Contact lines (`reach()`). */
  reach(): Child[];
  cols(): number;
  /** Terminal wait (20 ms under reduced motion); rejects once destroyed. */
  wait(ms: number): Promise<void>;
  focus(): void;
}
