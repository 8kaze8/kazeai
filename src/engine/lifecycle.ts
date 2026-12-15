/**
 * Engine lifecycle. Every engine is a factory returning `{ destroy }`.
 * A `Scope` owns one AbortController: every DOM listener, timer, frame
 * subscription and child engine registered through it is released by a single
 * `destroy()`, which makes leaks structurally hard.
 */

export interface Engine {
  destroy(): void;
}

export type EngineFactory<O, E extends Engine = Engine> = (
  host: HTMLElement,
  opts: O,
) => E;

export interface Scope {
  readonly signal: AbortSignal;
  readonly destroyed: boolean;
  /** `target.addEventListener(type, fn, { ...opts, signal })`. */
  listen<K extends keyof WindowEventMap>(
    target: Window,
    type: K,
    fn: (e: WindowEventMap[K]) => void,
    opts?: AddEventListenerOptions,
  ): void;
  listen<K extends keyof DocumentEventMap>(
    target: Document,
    type: K,
    fn: (e: DocumentEventMap[K]) => void,
    opts?: AddEventListenerOptions,
  ): void;
  listen<K extends keyof HTMLElementEventMap>(
    target: HTMLElement,
    type: K,
    fn: (e: HTMLElementEventMap[K]) => void,
    opts?: AddEventListenerOptions,
  ): void;
  listen(
    target: EventTarget,
    type: string,
    fn: (e: Event) => void,
    opts?: AddEventListenerOptions,
  ): void;
  /** setTimeout that is cleared on destroy. Returns a cancel function. */
  timeout(fn: () => void, ms: number): () => void;
  /** setInterval that is cleared on destroy. Returns a cancel function. */
  interval(fn: () => void, ms: number): () => void;
  /** Runs `fn` on destroy (LIFO). Accepts unsubscribe functions directly. */
  add(fn: () => void): void;
  /** Destroys a child engine together with this scope. */
  own<E extends Engine>(engine: E): E;
  destroy(): void;
}

export function createScope(): Scope {
  const ac = new AbortController();
  const cleanups: Array<() => void> = [];
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const intervals = new Set<ReturnType<typeof setInterval>>();
  let destroyed = false;

  const scope: Scope = {
    signal: ac.signal,
    get destroyed() {
      return destroyed;
    },
    listen(
      target: EventTarget,
      type: string,
      fn: (e: never) => void,
      opts?: AddEventListenerOptions,
    ) {
      if (destroyed) return;
      target.addEventListener(type, fn as EventListener, {
        ...opts,
        signal: ac.signal,
      });
    },
    timeout(fn, ms) {
      if (destroyed) return () => {};
      const id = setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
      return () => {
        clearTimeout(id);
        timers.delete(id);
      };
    },
    interval(fn, ms) {
      if (destroyed) return () => {};
      const id = setInterval(fn, ms);
      intervals.add(id);
      return () => {
        clearInterval(id);
        intervals.delete(id);
      };
    },
    add(fn) {
      if (destroyed) fn();
      else cleanups.push(fn);
    },
    own(engine) {
      scope.add(() => engine.destroy());
      return engine;
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      ac.abort();
      timers.forEach((id) => clearTimeout(id));
      timers.clear();
      intervals.forEach((id) => clearInterval(id));
      intervals.clear();
      for (let i = cleanups.length - 1; i >= 0; i--) cleanups[i]?.();
      cleanups.length = 0;
    },
  };
  return scope;
}
