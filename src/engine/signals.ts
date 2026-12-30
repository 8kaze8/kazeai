/**
 * Reactive values with `subscribe()`. Usable from React through
 * `useSyncExternalStore` (see `features/os/ui/hooks.ts`).
 *
 * The three built-in signals read the browser lazily and attach their single
 * global listener on first use, so importing this module on the server is
 * free and returns the `serverValue`.
 */

export interface Signal<T> {
  get(): T;
  subscribe(fn: (v: T) => void): () => void;
  /** Value used during SSR and hydration. */
  readonly serverValue: T;
}

export interface WritableSignal<T> extends Signal<T> {
  set(v: T): void;
}

export function createSignal<T>(
  initial: T,
  equals: (a: T, b: T) => boolean = Object.is,
): WritableSignal<T> {
  let value = initial;
  const subs = new Set<(v: T) => void>();
  return {
    serverValue: initial,
    get: () => value,
    set(v) {
      if (equals(value, v)) return;
      value = v;
      for (const f of [...subs]) f(v);
    },
    subscribe(fn) {
      subs.add(fn);
      return () => {
        subs.delete(fn);
      };
    },
  };
}

/** A signal whose browser source is attached on first `get`/`subscribe`. */
function lazySignal<T>(
  serverValue: T,
  read: () => T,
  attach: (update: () => void) => void,
  equals?: (a: T, b: T) => boolean,
): Signal<T> {
  const inner = createSignal(serverValue, equals);
  let ready = false;
  const init = () => {
    if (ready || typeof window === "undefined") return;
    ready = true;
    inner.set(read());
    attach(() => inner.set(read()));
  };
  return {
    serverValue,
    get() {
      init();
      return inner.get();
    },
    subscribe(fn) {
      init();
      return inner.subscribe(fn);
    },
  };
}

/** Viewport width at or below which the prototype's `KOS.small()` is true. */
export const SMALL_MAX = 760;
/** A phone on its side is still a phone: this short, it gets the phone's
 *  shell too. Same rule in CSS: `(max-width: 760px), (max-height: 480px)`. */
export const LOW_MAX = 480;

/** `prefers-reduced-motion: reduce`, live (follows OS changes). */
export const reducedMotion: Signal<boolean> = lazySignal(
  false,
  () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  (update) =>
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
      "change",
      update,
    ),
);

export interface Viewport {
  w: number;
  h: number;
  small: boolean;
}

/** `innerWidth`/`innerHeight` and `small`: a phone, upright or on its side. */
export const viewport: Signal<Viewport> = lazySignal<Viewport>(
  { w: 1280, h: 800, small: false },
  () => ({
    w: innerWidth,
    h: innerHeight,
    small: innerWidth <= SMALL_MAX || innerHeight <= LOW_MAX,
  }),
  (update) => addEventListener("resize", update, { passive: true }),
  (a, b) => a.w === b.w && a.h === b.h,
);

/** No hover and a coarse pointer: a touch screen with no keyboard to hand.
 * Picks "tap to…" over "any key…" copy (by input, not by width). */
export const touchOnly: Signal<boolean> = lazySignal(
  false,
  () => matchMedia("(hover: none) and (pointer: coarse)").matches,
  (update) =>
    matchMedia("(hover: none) and (pointer: coarse)").addEventListener(
      "change",
      update,
    ),
);

/** `!document.hidden`, live. */
export const pageVisible: Signal<boolean> = lazySignal(
  true,
  () => !document.hidden,
  (update) => document.addEventListener("visibilitychange", update),
);
