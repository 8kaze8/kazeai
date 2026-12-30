/**
 * The hands and the clock of every edge toy built on the kit: one canvas,
 * and one real button over each thing that can be held (that is what a
 * finger, a mouse, a keyboard and a screen reader meet). Frames run only
 * while something moves or is held.
 */
import { cappedDpr, ctx2d } from "@/engine/canvas";
import { createScope, type Engine } from "@/engine/lifecycle";
import { clamp } from "@/engine/math";
import { onFrame } from "@/engine/scheduler";
import { reducedMotion } from "@/engine/signals";
import { readInks } from "./pen";
import type { Box, ToyModule } from "./types";

/** The least a finger needs. */
export const HIT = 44;
export const STEP = 1 / 240;
/** Movement that turns a tap into a drag. */
const SLOP = 5;
/** Reduced motion: at most this long is played out unseen. */
const SETTLE_S = 12;
/** The hide and reset buttons at the left of the strip. */
const TOOLS = 92;
/** The hop on open: when (ms) and how long (s). */
const HOP_AT = 900;
const HOP_S = 0.55;
/** A strip can be 1000 px wide; a toy is not. */
const WIDEST = 460;

export interface ToyRun extends Engine {
  reset(): void;
}

/** Where the toy may be in a root of this size. */
export function boxOf(w: number, h: number, side: boolean): Box {
  if (side)
    return { side, low: false, left: 6, right: w - 6, top: 48, bottom: h };
  const spare = Math.max(0, w - 4 - TOOLS - WIDEST) / 2;
  return {
    side,
    low: h < 60,
    left: TOOLS + spare,
    right: w - 4 - spare,
    top: 2,
    bottom: h,
  };
}

export function runToy(
  root: HTMLElement,
  mod: ToyModule,
  onDirty: (dirty: boolean) => void,
): ToyRun {
  const scope = createScope();
  const calm = () => reducedMotion.get();
  const canvas = root.querySelector<HTMLCanvasElement>("[data-stage]");
  if (!canvas) throw new Error("The toy has no canvas");
  const g = ctx2d(canvas);
  const air = mod.air ?? 0;
  const buttons = new Map<HTMLElement, string>();
  for (const el of root.querySelectorAll<HTMLElement>("[data-handle]"))
    buttons.set(el, el.dataset.handle ?? "");

  let stop: (() => void) | null = null;
  let rest = 0;
  let due = 0;
  let wasDirty = false;
  let w = 0;
  let h = 0;
  let hand: {
    id: number;
    from: HTMLElement;
    handle: string;
    x0: number;
    y0: number;
    held: boolean;
    trail: { x: number; y: number; t: number }[];
  } | null = null;
  let dragged = false;
  /** On open the piece to take hops once: seconds into it, or null. */
  let hop: number | null = null;

  const toy = mod.make({ ink: readInks(root), calm, wake: () => go() });

  /* ── what is seen ── */
  const place = () => {
    let lost = false;
    // In the strip no handle lies over the hide and reset buttons.
    const from = root.dataset.place === "side" ? 0 : TOOLS;
    for (const [el, id] of buttons) {
      const s = toy.spot(id);
      const off = !s;
      if (el.inert !== off) {
        lost ||= off && el === document.activeElement;
        el.inert = off;
        el.style.visibility = off ? "hidden" : "";
      }
      if (!s) continue;
      const bw = Math.min(w - from, Math.max(HIT, Math.round(s.w ?? 0)));
      const bh = Math.min(h, Math.max(HIT, Math.round(s.h ?? 0)));
      const x = clamp(s.x - bw / 2, from, w - bw).toFixed(1);
      const y = clamp(s.y - bh / 2, 0, h - bh).toFixed(1);
      const at = `translate(${x}px,${y}px)`;
      if (el.style.transform !== at) el.style.transform = at;
      if (el.style.width !== `${bw}px`) el.style.width = `${bw}px`;
      if (el.style.height !== `${bh}px`) el.style.height = `${bh}px`;
    }
    // The keyboard goes on with the next thing there is to hold.
    if (lost)
      for (const el of buttons.keys())
        if (!el.inert) {
          el.focus({ preventScroll: true });
          break;
        }
  };
  const piece = mod.nudge ?? mod.handles[0]?.id ?? "";
  /** The piece again, a few pixels up, over its own place. */
  const lift = (t: number) => {
    const s = toy.spot(piece);
    const up = Math.round(Math.sin(Math.min(1, t / HOP_S) * Math.PI) * 5);
    if (!s || !up) return;
    const bw = Math.max(26, s.w ?? 0) + 8;
    const bh = Math.max(26, s.h ?? 0) + 8;
    g.save();
    g.beginPath();
    g.rect(s.x - bw / 2, s.y - bh / 2 - up, bw, bh + up);
    g.clip();
    g.clearRect(0, -air, w, h + air);
    g.translate(0, -up);
    toy.draw(g);
    g.restore();
  };
  const show = () => {
    if (!w) return;
    g.clearRect(0, -air, w, h + air);
    g.save();
    toy.draw(g);
    g.restore();
    if (hop !== null) lift(hop);
    place();
    const dirty = toy.dirty();
    if (dirty !== wasDirty) onDirty((wasDirty = dirty));
  };

  /* ── the clock ── */
  const halt = () => {
    stop?.();
    stop = null;
    delete root.dataset.moving;
  };
  const frame = (dt: number) => {
    due = Math.min(due + dt, 0.05);
    for (; due >= STEP; due -= STEP) toy.step(STEP);
    show();
    rest = hand?.held || toy.busy() ? 0 : rest + dt;
    if (rest > 0.05) halt();
  };
  /** After any act: play it, or with reduced motion show how it ended. */
  const go = () => {
    if (!w) return;
    rest = 0;
    if (calm()) {
      const n = hand?.held ? 1 / 30 : SETTLE_S;
      for (let t = 0; t < n && (hand?.held || toy.busy()); t += STEP)
        toy.step(STEP);
      return show();
    }
    if (stop) return;
    root.dataset.moving = "";
    stop = onFrame(frame, { element: root });
  };

  /* ── the nudge ── */
  let stopHop: (() => void) | null = null;
  const settle = () => {
    stopHop?.();
    stopHop = null;
    hop = null;
    delete root.dataset.nudge;
  };
  if (!calm()) root.dataset.nudge = "";
  scope.timeout(() => {
    if (calm() || hand || wasDirty || stop) return settle();
    hop = 0;
    stopHop = onFrame(
      (dt) => {
        hop = (hop ?? 0) + dt;
        if (hop >= HOP_S) settle();
        show();
      },
      { element: root },
    );
  }, HOP_AT);
  scope.add(settle);

  /* ── the hand ── */
  const here = (e: PointerEvent) => {
    const b = root.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };
  const letGo = (sure: boolean) => {
    const was = hand;
    hand = null;
    if (!was) return;
    delete root.dataset.held;
    toy.press?.(was.handle, false);
    if (was.held) {
      const now = performance.now();
      const old = was.trail.find((q) => now - q.t < 90);
      const end = was.trail.at(-1);
      const s = old && end ? Math.max(0.016, (now - old.t) / 1000) : 1;
      const thrown = sure && !calm() && old && end;
      toy.drop({
        vx: thrown ? (end.x - old.x) / s : 0,
        vy: thrown ? (end.y - old.y) / s : 0,
      });
    }
    go();
  };
  for (const [el, handle] of buttons) {
    scope.listen(el, "pointerdown", (e) => {
      if (e.button || hand) return;
      dragged = false;
      settle();
      hand = {
        id: e.pointerId,
        from: el,
        handle,
        x0: e.clientX,
        y0: e.clientY,
        held: false,
        trail: [],
      };
      el.setPointerCapture(e.pointerId);
      if (!toy.press) return;
      toy.press(handle, true);
      go();
    });
    scope.listen(el, "click", (e) => {
      // The click that ends a drag is no tap; the keyboard's has detail 0.
      if (e.detail && dragged) return;
      toy.tap(handle);
      go();
    });
    scope.listen(el, "keydown", (e) => {
      const dx = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      const dy = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
      if ((!dx && !dy) || !toy.arrow?.(handle, dx, dy)) return;
      e.preventDefault();
      go();
    });
  }
  scope.listen(root, "pointermove", (e) => {
    if (!hand || e.pointerId !== hand.id) return;
    const at = here(e);
    hand.trail.push({ ...at, t: performance.now() });
    if (hand.trail.length > 24) hand.trail.shift();
    if (!hand.held) {
      if (Math.hypot(e.clientX - hand.x0, e.clientY - hand.y0) < SLOP) return;
      hand.held = dragged = true;
      root.dataset.held = "";
      toy.grab(hand.handle, at, e.pointerType === "touch");
    }
    toy.move(at);
    go();
  });
  const end = (sure: boolean) => (e: PointerEvent) => {
    if (e.pointerId === hand?.id) letGo(sure);
  };
  scope.listen(root, "pointerup", end(true));
  scope.listen(root, "pointercancel", end(false));
  scope.listen(root, "lostpointercapture", end(false));

  /* ── the size ── */
  const size = () => {
    const nw = root.clientWidth;
    const nh = root.clientHeight;
    if (!nw || !nh) return letGo(false);
    if (nw === w && nh === h) return;
    if (w) letGo(false);
    w = nw;
    h = nh;
    const k = cappedDpr();
    canvas.width = Math.round(w * k);
    canvas.height = Math.round((h + air) * k);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h + air}px`;
    canvas.style.top = `${-air}px`;
    g.setTransform(k, 0, 0, k, 0, air * k);
    g.imageSmoothingEnabled = false;
    toy.resize(boxOf(w, h, root.dataset.place === "side"));
    show();
    if (toy.busy()) go();
  };
  const ro = new ResizeObserver(size);
  ro.observe(root);
  size();
  root.dataset.ready = "";

  return {
    reset() {
      letGo(false);
      toy.reset();
      go();
    },
    destroy() {
      halt();
      ro.disconnect();
      scope.destroy();
      delete root.dataset.ready;
    },
  };
}
