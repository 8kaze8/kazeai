/**
 * The ONLY requestAnimationFrame owner of the app.
 *
 * - One rAF loop serves every subscriber, in ascending `priority` order.
 * - The loop stops entirely while `document.hidden` or while nobody listens.
 * - A subscriber bound to an `element` is skipped while that element is off
 *   screen (one shared IntersectionObserver).
 * - `dt` is in seconds, clamped to [0, 0.05]. `now` is the rAF timestamp (ms).
 */

export type FrameCallback = (dt: number, now: number) => void;

export interface FrameOptions {
  /** Lower runs first. Default 0. */
  priority?: number;
  /** Pause this callback while the element is not intersecting the viewport. */
  element?: Element;
}

interface Sub {
  cb: FrameCallback;
  priority: number;
  element: Element | undefined;
  live: boolean;
}

const MAX_DT = 0.05;

let subs: Sub[] = [];
let raf = 0;
/** True while `tick` runs its subscribers; `start()` defers to its tail. */
let ticking = false;
let last = -1;
let frames = 0;
let wired = false;
let io: IntersectionObserver | null = null;
const offscreen = new WeakSet<Element>();
const watched = new Map<Element, number>();

const isHidden = () =>
  typeof document !== "undefined" && document.visibilityState === "hidden";

function wire() {
  if (wired || typeof document === "undefined") return;
  wired = true;
  document.addEventListener("visibilitychange", () => {
    if (isHidden()) stop();
    else start();
  });
}

function observer(): IntersectionObserver | null {
  if (io || typeof IntersectionObserver === "undefined") return io;
  io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) offscreen.delete(e.target);
      else offscreen.add(e.target);
    }
  });
  return io;
}

function watch(el: Element) {
  const n = watched.get(el) ?? 0;
  watched.set(el, n + 1);
  if (n === 0) observer()?.observe(el);
}

function unwatch(el: Element) {
  const n = (watched.get(el) ?? 1) - 1;
  if (n > 0) {
    watched.set(el, n);
    return;
  }
  watched.delete(el);
  offscreen.delete(el);
  io?.unobserve(el);
}

function tick(now: number) {
  raf = 0;
  const dt =
    last < 0 ? 1 / 60 : Math.min(MAX_DT, Math.max(0, (now - last) / 1000));
  last = now;
  frames++;
  ticking = true;
  for (const s of subs) {
    if (!s.live || (s.element && offscreen.has(s.element))) continue;
    try {
      s.cb(dt, now);
    } catch (err) {
      // Keep the loop alive for everyone else; surface the error.
      if (typeof reportError === "function") reportError(err);
      else
        setTimeout(() => {
          throw err;
        });
    }
  }
  ticking = false;
  // One pending frame at most: a subscriber may have restarted the loop.
  if (!raf && subs.length && !isHidden()) raf = requestAnimationFrame(tick);
}

function start() {
  // Inside a tick the tail reschedules; starting here would fork the loop.
  if (ticking || raf || !subs.length || isHidden()) return;
  if (typeof requestAnimationFrame === "undefined") return;
  last = -1;
  raf = requestAnimationFrame(tick);
}

function stop() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
}

/** Subscribe to animation frames. Returns the unsubscribe function. */
export function onFrame(
  cb: FrameCallback,
  opts: FrameOptions = {},
): () => void {
  wire();
  const s: Sub = {
    cb,
    priority: opts.priority ?? 0,
    element: opts.element,
    live: true,
  };
  subs = [...subs, s].sort((a, b) => a.priority - b.priority);
  if (s.element) watch(s.element);
  start();
  return () => {
    if (!s.live) return;
    s.live = false;
    subs = subs.filter((x) => x !== s);
    if (s.element) unwatch(s.element);
    if (!subs.length) stop();
  };
}

/** Diagnostics: live subscribers, frames run so far, loop running. */
export function schedulerStats() {
  return { subscribers: subs.length, frames, running: raf !== 0 };
}
