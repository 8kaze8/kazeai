/**
 * Test helpers for engines under happy-dom: a fake 2D canvas context (happy-dom
 * has none) and a tracker of live DOM listeners, including those removed by
 * an AbortSignal (engines never call removeEventListener themselves).
 */

type AnyFn = (...a: unknown[]) => unknown;

function imageData(w: number, h: number) {
  const W = Math.max(1, Math.floor(w));
  const H = Math.max(1, Math.floor(h));
  return { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) };
}

/** A 2D context whose drawing calls are no-ops but whose reads are valid. */
export function fakeContext(
  canvas: HTMLCanvasElement,
): CanvasRenderingContext2D {
  const special: Record<string, AnyFn> = {
    getImageData: (_x, _y, w, h) => imageData(Number(w), Number(h)),
    createImageData: (w, h) => imageData(Number(w), Number(h)),
    getTransform: () => new DOMMatrix(),
    measureText: (t) => ({ width: String(t).length * 8 }),
  };
  const state: Record<string | symbol, unknown> = { canvas };
  return new Proxy(state, {
    get(target, k) {
      if (typeof k === "string" && k in special) return special[k];
      if (k in target) return target[k];
      return () => undefined;
    },
    set(target, k, v) {
      target[k] = v;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

export function installCanvasStub(): void {
  const proto = HTMLCanvasElement.prototype as unknown as {
    getContext: (this: HTMLCanvasElement, kind: string) => unknown;
  };
  proto.getContext = function (this: HTMLCanvasElement) {
    return fakeContext(this);
  };
  const g = globalThis as unknown as { Path2D?: unknown };
  if (!g.Path2D)
    g.Path2D = class {
      moveTo() {}
      lineTo() {}
      closePath() {}
    };
}

export interface ListenerTracker {
  /** Live listeners right now. */
  live(): number;
  restore(): void;
}

/** The prototypes that really own add/removeEventListener for these
 *  objects (happy-dom's classes are not the global EventTarget). */
function owners(samples: object[]): object[] {
  const out = new Set<object>();
  for (const o of samples) {
    let p: object | null = o;
    while (p && !Object.prototype.hasOwnProperty.call(p, "addEventListener"))
      p = Object.getPrototypeOf(p) as object | null;
    if (p) out.add(p);
  }
  return [...out];
}

type AddFn = (
  this: EventTarget,
  type: string,
  fn: EventListenerOrEventListenerObject | null,
  o?: boolean | AddEventListenerOptions,
) => void;
type RemoveFn = (
  this: EventTarget,
  type: string,
  fn: EventListenerOrEventListenerObject | null,
  o?: boolean | EventListenerOptions,
) => void;

/** Patches add/removeEventListener to count live listeners (signal-aware). */
export function trackListeners(): ListenerTracker {
  const protos = owners([
    window,
    document,
    document.createElement("div"),
    document.createElement("canvas"),
    new AbortController().signal,
  ]) as Array<{ addEventListener: AddFn; removeEventListener: RemoveFn }>;
  const saved = protos.map((P) => ({
    P,
    add: P.addEventListener,
    remove: P.removeEventListener,
  }));
  const live = new Map<EventTarget, Set<string>>();
  const ids = new WeakMap<object, number>();
  let next = 1;
  const idOf = (fn: unknown) => {
    if (!fn || (typeof fn !== "object" && typeof fn !== "function")) return 0;
    let i = ids.get(fn);
    if (!i) ids.set(fn, (i = next++));
    return i;
  };
  const key = (type: string, fn: unknown, o?: boolean | EventListenerOptions) =>
    `${type}|${typeof o === "boolean" ? o : !!o?.capture}|${idOf(fn)}`;
  const drop = (t: EventTarget, k: string) => {
    live.get(t)?.delete(k);
  };
  for (const { P, add, remove } of saved) {
    P.addEventListener = function (type, fn, o) {
      add.call(this, type, fn, o);
      if (!fn || this instanceof AbortSignalLike) return;
      const k = key(type, fn, o);
      let s = live.get(this);
      if (!s) live.set(this, (s = new Set()));
      s.add(k);
      const sig = typeof o === "object" ? o.signal : undefined;
      if (sig) {
        if (sig.aborted) drop(this, k);
        else sig.addEventListener("abort", () => drop(this, k), { once: true });
      }
    };
    P.removeEventListener = function (type, fn, o) {
      remove.call(this, type, fn, o);
      if (fn) drop(this, key(type, fn, o));
    };
  }
  return {
    live() {
      let n = 0;
      live.forEach((s) => (n += s.size));
      return n;
    },
    restore() {
      for (const { P, add, remove } of saved) {
        P.addEventListener = add;
        P.removeEventListener = remove;
      }
    },
  };
}

/** Abort signals' own "abort" listeners are bookkeeping, not leaks. */
const AbortSignalLike = AbortSignal;
