/**
 * What an edge toy is: the small thing beside a post that a hand can play
 * with while reading. A toy holds its own physics and drawing; the kit
 * (`kit.ts`) owns the pointer, the keyboard, the frame loop, the size and
 * reduced motion. Everything is in css px from the toy's top left, y down.
 */
import type { Inks } from "./pen";

export interface Point {
  x: number;
  y: number;
}

/** Where a toy may be while it rests. */
export interface Box {
  /** On the desk beside the window; otherwise the strip under the text. */
  side: boolean;
  /** The strip of a short phone: 44 px high instead of 66. */
  low: boolean;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** A handle's centre and size; the kit never makes it smaller than 44 px. */
export interface Spot extends Point {
  w?: number;
  h?: number;
}

export interface Drop {
  /** The hand's speed as it let go, px/s; 0 when the grab was cut off. */
  vx: number;
  vy: number;
}

export interface Toy {
  /** At the start and after every change of size. Keeps what was done. */
  resize(box: Box): void;
  /** One fixed step of `h` seconds. */
  step(h: number): void;
  /** Something still moves. While false, and nothing is held, no frames run. */
  busy(): boolean;
  /** Something was changed, so there is something to put back. */
  dirty(): boolean;
  /** Everything as it was at the start (it may move there). */
  reset(): void;
  draw(g: CanvasRenderingContext2D): void;
  /** Where a handle is now; null: it can't be used. */
  spot(id: string): Spot | null;
  /** The finger is down, or up again: an answer before any movement. */
  press?(id: string, down: boolean): void;
  /** The hand moved with the handle: it is held from here to `drop`. */
  grab(id: string, at: Point, touch: boolean): void;
  move(at: Point): void;
  drop(d: Drop): void;
  /** A tap, Enter or Space. */
  tap(id: string): void;
  /** An arrow key on the handle; true if it did something. */
  arrow?(id: string, dx: -1 | 0 | 1, dy: -1 | 0 | 1): boolean;
}

export interface ToyCtx {
  ink: Inks;
  /** The reader asked for less motion. */
  calm(): boolean;
  /** Start the frames after a change that no hand made. */
  wake(): void;
}

export interface Handle {
  id: string;
  /** Its name in the post's copy; may hold "{n}". */
  label: string;
  n?: number;
}

export interface ToyModule {
  handles: readonly Handle[];
  /** The handle that hops once on open; the first one if not said. */
  nudge?: string;
  /** Room above the toy for things in flight; nothing may rest there. */
  air?: number;
  make(ctx: ToyCtx): Toy;
}
