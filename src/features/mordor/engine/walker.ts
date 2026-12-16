/**
 * Walking to Mordor: the one progress bar KazeOS has (mordor.js
 * `KOS.mordor`). The markup is rendered by `ui/MordorBar.tsx`; this engine
 * only drives it: the traveller follows the target on a short lead, his feet
 * move with the distance walked, the trail and campfires light up, the ring
 * drops once per real arrival. Reduced motion: a still picture that stays
 * correct (live: follows the OS setting).
 */
import { createScope, type Engine } from "@/engine/lifecycle";
import { onFrame } from "@/engine/scheduler";
import { reducedMotion } from "@/engine/signals";
import { formatPercent } from "@/lib/format";

export interface MordorOptions {
  /** 0…1 initial value. */
  progress?: number;
  label?: string;
  /** Arriving by eagle also counts as arrival (the road view). */
  eaglesCount?: boolean;
  onArrive?: () => void;
  /** The page's language, for the percentage ("62%", "%62"). */
  locale?: string;
}

export interface MordorControls<Self> {
  readonly progress: number;
  readonly arrived: boolean;
  /** Walk there (backwards works too). */
  set(p: number, label?: string): Self;
  /** Change the words only. */
  label(text: string): Self;
  /** The eagles. */
  fly(p: number, label?: string): Self;
  /** Lantern out / lantern on. */
  down(on: boolean): Self;
  /** Back to the Shire at once. */
  reset(label?: string): Self;
}

export interface MordorApi extends MordorControls<MordorApi>, Engine {}

function need<T extends Element>(root: Element, sel: string): T {
  const el = root.querySelector<T>(sel);
  if (!el) throw new Error(`Mordor markup is missing ${sel}`);
  return el;
}

export function createMordor(
  el: HTMLElement,
  o: MordorOptions = {},
): MordorApi {
  const scope = createScope();
  const car = need<HTMLElement>(el, ".md-car");
  const me = need<HTMLElement>(el, ".md-me");
  const trail = need<HTMLElement>(el, ".md-done");
  const txt = need<HTMLElement>(el, ".md-t span");
  const num = el.querySelector<HTMLElement>(".md-t b");
  const fires = [...el.querySelectorAll<HTMLElement>(".md-camp")];
  const camps = fires.length + 1;

  const locale = o.locale ?? "en";
  let still = reducedMotion.get();
  let v = 0;
  let to = 0;
  let stopFrames: (() => void) | null = null;
  let last = 0;
  let walked = 0;
  let W = 0;
  let U = 3;
  let there = false;
  let air = false;
  let vel = 0;
  let words: string | null = null;

  const say = (t: string | undefined) => {
    if (t == null || t === words) return;
    words = t;
    txt.textContent = t;
    el.classList.toggle("md-mute", !t && !num);
  };
  const put = () => {
    car.style.transform = `translateX(${(v * 100).toFixed(3)}%)`;
    trail.style.clipPath = `inset(0 ${(100 - v * 100).toFixed(2)}% 0 0)`;
    fires.forEach((f, i) =>
      f.classList.toggle("on", v >= (i + 1) / camps - 0.004),
    );
    if (num) num.textContent = formatPercent(v * 100, locale);
  };
  const aria = () => {
    const pct = Math.round(to * 100);
    el.setAttribute("aria-valuenow", String(pct));
    el.setAttribute(
      "aria-valuetext",
      `${formatPercent(pct, locale)}${words ? ". " + words : ""}`,
    );
  };
  const pose = (f: string) => {
    if (me.dataset.f !== f) me.dataset.f = f;
  };
  const arrive = () => {
    if (there || (air && !o.eaglesCount)) return;
    there = true;
    el.classList.add("md-fin");
    if (o.onArrive) {
      const cb = o.onArrive;
      scope.timeout(() => el.isConnected && cb(), still ? 0 : 620);
    }
  };
  const halt = () => {
    stopFrames?.();
    stopFrames = null;
  };

  /* he keeps up with the number on a short lead, and his feet only move
     when he does */
  const step = (_dt: number, t: number) => {
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
    last = t;
    const d = to - v;
    const max = air ? 0.9 : 1.15;
    const want = Math.max(-max, Math.min(max, d * 9));
    vel += (want - vel) * Math.min(1, dt * 16);
    const was = v;
    v += vel * dt;
    if (Math.abs(to - v) < 0.0025 || (to - was) * (to - v) < 0) {
      v = to;
      vel = 0;
    }
    walked += Math.abs(v - was) * W;
    me.classList.toggle("md-back", vel < -0.02);
    const s = Math.floor(walked / (U * 3)) % 4;
    pose(air ? "0" : (["1", "0", "2", "0"][s] ?? "0"));
    me.classList.toggle("md-up", !air && s % 2 === 0 && v !== to);
    put();
    if (v === to) {
      halt();
      pose("0");
      me.classList.remove("md-up", "md-back");
      if (to >= 1) arrive();
      air = false;
      el.classList.remove("md-air");
    }
  };

  const wake = () => {
    if (still) {
      v = to;
      put();
      if (to >= 1) arrive();
      air = false;
      return;
    }
    if (stopFrames) return;
    W = car.offsetWidth;
    U = parseFloat(getComputedStyle(el).getPropertyValue("--px")) || 3;
    last = performance.now();
    stopFrames = onFrame(step);
  };

  const setStill = (s: boolean) => {
    still = s;
    el.classList.toggle("md-still", s);
    if (s && stopFrames) {
      halt();
      v = to;
      vel = 0;
      pose("0");
      me.classList.remove("md-up", "md-back");
      el.classList.remove("md-air");
      put();
      if (to >= 1) arrive();
      air = false;
    }
  };

  const api: MordorApi = {
    get progress() {
      return to;
    },
    get arrived() {
      return there;
    },
    set(p, l) {
      p = Math.max(0, Math.min(1, +p || 0));
      say(l);
      if (p < 1 && there) {
        there = false;
        el.classList.remove("md-fin");
      }
      to = p;
      aria();
      if (v !== to || (to >= 1 && !there)) wake();
      return api;
    },
    label(l) {
      say(l);
      aria();
      return api;
    },
    fly(p, l) {
      if (p !== to) {
        air = true;
        if (!still) el.classList.add("md-air");
      }
      return api.set(p, l);
    },
    down(x) {
      el.classList.toggle("md-down", x);
      return api;
    },
    reset(l) {
      halt();
      v = to = vel = walked = 0;
      there = air = false;
      el.classList.remove("md-fin", "md-down", "md-air");
      say(l);
      pose("0");
      put();
      aria();
      return api;
    },
    destroy() {
      halt();
      scope.destroy();
    },
  };

  setStill(still);
  scope.add(reducedMotion.subscribe(setStill));
  pose("0");
  say(o.label ?? "");
  v = to = Math.max(0, Math.min(1, o.progress ?? 0));
  put();
  aria();
  if (v >= 1) {
    there = true;
    el.classList.add("md-fin");
  }
  return api;
}
