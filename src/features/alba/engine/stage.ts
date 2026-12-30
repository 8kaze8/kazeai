/**
 * Alba's stage (alba.js `KOS.stage`): the pointer as a laser, the yarn ball
 * on a verlet rope, letters with weight, the bowl, lures and the main loop.
 *
 * Differences from the prototype are structural only:
 * - frames come from the shared scheduler (one rAF for the app);
 * - surfaces are REGISTERED (window manager → `surfaces.setWindow`, shell →
 *   `surfaces.addLedge`) and measured lazily on invalidation, never per frame;
 * - reduced motion is read live;
 * - P-DEC-01: drag & drop with a pendulum sway, double click "Mrrow?",
 *   hover → curious look, triple click (2 s) → angry "HISSSS!" + aura
 *   (`HISS_S`, 2.5 s), then a short sit.
 */
import { createScope, type Engine } from "@/engine/lifecycle";
import { onFrame } from "@/engine/scheduler";
import { reducedMotion, viewport } from "@/engine/signals";
import { measured } from "@/engine/rects";
import { clamp, lerp } from "@/engine/math";
import { ctx2d } from "@/engine/canvas";
import type {
  AppBus,
  CatEventName,
  CoatName,
  ToyMode,
} from "@/features/os/model/bus";
import { Cat } from "./cat";
import type { CatEnv, CatState, Surface, Toy } from "./types";
import { makeRope, stepRope, type Drape } from "./yarn";

/** How long the triple-click hiss (and its red aura) lasts, s. */
export const HISS_S = 2.5;

/** A window top registered by the window manager (page pixels). */
export interface WindowRect {
  key: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** The part of its top she may sit on; all of it when absent. */
  seat?: { left: number; right: number };
  /** Shaken when she bonks into it. */
  el?: HTMLElement | null;
}

/** A ledge (headline line, room floor, pile top), page pixels. */
export interface LedgeRect {
  x1: number;
  x2: number;
  y: number;
}

export interface SurfaceRegistry {
  /** The open window (B has at most one), or null. */
  setWindow(w: WindowRect | null): void;
  readonly window: WindowRect | null;
  /** A ledge measured lazily (on resize/scroll/fonts/`invalidate`, and when
   *  a watched element resizes). Returns the unregister function. */
  addLedge(
    key: string,
    measure: () => LedgeRect | null,
    watch?: readonly Element[],
  ): () => void;
  /** Re-measure ledges on next use (CSS transitions, DOM changes). */
  invalidate(): void;
  /** Current surfaces (floor first), as Alba sees them. */
  list(): readonly Surface[];
}

export interface AlbaStageOptions {
  bus?: AppBus;
  /** The bowl button (rendered by UI, positioned by the stage). */
  bowl?: HTMLElement | null;
  /** Bowl x on the floor. */
  bowlX?: () => number;
  /** Is the bowl visible on the floor (Desk only)? */
  bowlShow?: () => boolean;
  /** Floor y. Default `innerHeight - (small ? 68 : 56)`. */
  floor?: () => number;
  /** Cat unit (size). */
  unit: () => number;
  /** Low ceiling (Dungeon). */
  low?: () => boolean;
  /** Start x as a fraction of the width (.62) and facing (-1). */
  at?: number;
  dir?: number;
  start?: CatState;
  /** Where the floor starts (a phone on its side: right of the words). */
  floorX?: () => number;
  mode?: ToyMode;
  coat?: CoatName;
  /** Pointer over these does not move the laser. */
  quietSelector?: string;
  /** P-DEC-01 copy. */
  mrrowText?: string;
  /**
   * Localized speech puffs, keyed by the prototype's own strings ("z",
   * "prrr", "mrrp", "hss", "nom", "bonk", "•"). Timing rules still key on
   * the original ("z" drifts right for 1.9 s).
   */
  puffs?: Readonly<Partial<Record<string, string>>>;
  hissText?: string;
  onEvent?: (name: CatEventName) => void;
  rnd?: () => number;
}

export interface AlbaStage extends Engine {
  readonly cat: Cat;
  readonly surfaces: SurfaceRegistry;
  readonly toyMode: ToyMode;
  /** Fill the bowl. False while she is already eating. */
  feed(): boolean;
  /** A speech puff at page coordinates. */
  fx(text: string, x: number, y: number): void;
  /** A speech puff relative to her feet, in cat units (default −40, −96). */
  puff(text: string, dx?: number, dy?: number): void;
  /** Viewport changed (also automatic). */
  size(): void;
  /** Re-measure letters (props). */
  layout(): void;
  /** Letters/icons with weight. */
  setProps(els: readonly HTMLElement[]): void;
  kick(el: HTMLElement, vx: number, vy: number): void;
  kickAll(f?: number): void;
  /** Arrive on a floor: fall from above (down) or leap up from below. */
  enter(down: boolean): void;
  mode(m: ToyMode): void;
  lure(x: number, y: number, ms: number, extra?: Partial<Lure>): void;
  /** Self-play: the laser turns itself on for 5.5 s. */
  demo(): void;
  /**
   * A shout's wave from (x, y) travelling in `dir` (P-DEC-11): the yarn
   * ball is flung and the laser dot is blown off screen. No-op under
   * reduced motion.
   */
  blast(x: number, y: number, dir: number): void;
  pet(): boolean;
  trick(): void;
  recoat(c: CoatName): void;
  /**
   * Phones: she is out of the picture (a window, the rooms or the posts are
   * in front), so she never sits on words. `recoat` (the coat joke in a
   * post) shows her for a moment.
   */
  away(on: boolean): void;
}

interface Lure {
  x: number;
  y: number;
  dur: number;
  age: number;
  speed?: number;
  demo?: boolean;
  hide?: boolean;
  path?: (a: number) => readonly [number, number];
}

interface Prop {
  el: HTMLElement;
  x: number;
  y: number;
  a: number;
  vx: number;
  vy: number;
  va: number;
  free: number;
  cool: number;
  h: DOMRect | null;
  moved: boolean;
}

/** Away, a new coat shows her this long. */
const PEEK_MS = 2600;
const QUIET = ".win,.topbar,.botnav,[data-quiet]";
const YARN_R = 20;
/** Reduced motion: how fast a clicked-for ball rolls, px/s. */
const CALM_ROLL = 160;

export function createAlbaStage(
  host: HTMLElement,
  o: AlbaStageOptions,
): AlbaStage {
  const scope = createScope();
  const rnd = o.rnd ?? Math.random;
  const rand = (a: number, b: number) => a + rnd() * (b - a);
  const still = () => reducedMotion.get();
  const view = () => viewport.get();

  const fxc = document.createElement("canvas");
  fxc.id = "fx";
  fxc.setAttribute("aria-hidden", "true");
  const layerEl = document.createElement("div");
  layerEl.id = "alba-layer";
  host.append(fxc, layerEl);
  scope.add(() => {
    fxc.remove();
    layerEl.remove();
  });
  const g = ctx2d(fxc);
  let VW = view().w;
  let VH = view().h;

  const P = { x: -999, y: -999, t: -1e9, speed: 0, seen: false, quiet: true };
  let mode: ToyMode = o.mode ?? "laser";
  let lure: Lure | null = null;
  let now = performance.now();
  /* Deviation (bug fix): a lure that ends while she is mid-wiggle made the
     prototype pounce at the never-seen pointer, (-999,-999): a leap into the
     top-left corner. The dot now "vanishes" where it was instead. */
  const dropLure = () => {
    if (lure && !P.seen) {
      P.x = lure.x;
      P.y = lure.y;
    }
    lure = null;
  };

  const floorY = () => (o.floor ? o.floor() : VH - (view().small ? 68 : 56));

  /* ── surfaces: registered, measured lazily ── */
  let win: WindowRect | null = null;
  let winVer = 0;
  const ledges = new Map<string, () => LedgeRect | null>();
  const ledgeRects = measured(scope, () => {
    const out: Surface[] = [];
    ledges.forEach((m, key) => {
      const r = m();
      if (r) out.push({ key, x1: r.x1, x2: r.x2, y: r.y });
    });
    return out;
  });
  let memo: Surface[] = [];
  let memoKey = "";
  let memoLedges: Surface[] | null = null;
  const surfaces = (): readonly Surface[] => {
    const fy = floorY();
    const small = view().small;
    const ls = ledgeRects.get();
    const key = `${fy}|${VW}|${small}|${winVer}`;
    if (key === memoKey && ls === memoLedges) return memo;
    memoKey = key;
    memoLedges = ls;
    const s: Surface[] = [
      { key: "floor", x1: o.floorX?.() ?? 0, x2: VW, y: fy },
    ];
    if (!small || !win)
      ls.forEach((r) => {
        if (r.y > 110 && r.y < fy - 30) s.push(r);
      });
    if (win && win.top > 60)
      s.push({
        key: win.key,
        x1: Math.max(0, win.seat?.left ?? win.left),
        x2: Math.min(VW, win.seat?.right ?? win.right),
        y: win.top + 1,
        y2: win.bottom,
        el: win.el ?? null,
        win: true,
      });
    memo = s;
    return s;
  };
  const registry: SurfaceRegistry = {
    setWindow(w) {
      win = w ? { ...w } : null;
      winVer++;
    },
    get window() {
      return win;
    },
    addLedge(key, measure, watch = []) {
      ledges.set(key, measure);
      watch.forEach((el) => ledgeRects.watch(el));
      ledgeRects.invalidate();
      return () => {
        if (ledges.get(key) === measure) ledges.delete(key);
        ledgeRects.invalidate();
      };
    },
    invalidate: () => ledgeRects.invalidate(),
    list: () => surfaces(),
  };
  const under = (t: Toy) =>
    surfaces()
      .filter((s) => t.x >= s.x1 && t.x <= s.x2 && s.y >= t.y - 8)
      .sort((a, b) => a.y - b.y)[0];
  const perch = () => (win ? (surfaces().find((s) => s.win) ?? null) : null);

  /* ── yarn ── */
  const ball = {
    x: VW * 0.6,
    y: 0,
    vx: 60,
    vy: 0,
    a: 0,
    t: -1e9,
    held: false,
    tx: 0,
    ty: 0,
    /** Reduced motion: where a click asked the ball to roll, calmly. */
    calm: null as number | null,
  };
  const rope = makeRope(ball.x, 0);
  const toy = (): Toy => {
    if (lure)
      return { x: lure.x, y: lure.y, speed: lure.speed ?? 120, active: true };
    if (mode === "laser")
      return {
        x: P.x,
        y: P.y,
        speed: P.speed,
        active: P.seen && !P.quiet && now - P.t < 4200,
      };
    if (mode === "yarn")
      return {
        x: ball.x,
        y: ball.y,
        speed: Math.hypot(ball.vx, ball.vy),
        active: !win && now - ball.t < 5200,
      };
    return { x: P.x, y: P.y, speed: 0, active: false };
  };

  /* ── letters with weight ── */
  let props: Prop[] = [];
  const layout = () => {
    const live = props.filter((q) => q.free <= 0);
    const saved = live.map((q) => q.el.style.transform);
    live.forEach((q) => (q.el.style.transform = "none"));
    const rects = live.map((q) => q.el.getBoundingClientRect());
    live.forEach((q, i) => {
      q.el.style.transform = saved[i] ?? "";
      const r = rects[i];
      q.h = r && r.width ? r : null;
    });
  };
  const kick = (q: Prop, vx: number, vy: number) => {
    if (still()) return;
    q.free = 1.7;
    q.cool = 2.4;
    q.vx = clamp(vx, -700, 700) * rand(0.5, 0.9);
    q.vy = -Math.abs(vy) * 0.3 - rand(220, 420);
    q.va = rand(-9, 9) + vx * 0.01;
    event("topple");
  };
  const knock = (x: number, y: number, r: number, vx: number, vy: number) =>
    props.forEach((q) => {
      if (!q.h || q.cool > 0) return;
      const cx = q.h.left + q.h.width / 2 + q.x;
      const cy = q.h.top + q.h.height / 2 + q.y;
      if (
        Math.abs(cx - x) < r + q.h.width * 0.35 &&
        Math.abs(cy - y) < r + q.h.height * 0.35
      )
        kick(q, vx, vy);
    });

  const fx = (txt: string, x: number, y: number) => {
    // Reduced motion: no drifting "z" while she sleeps (it would repeat for
    // as long as she naps); every other puff stands still and fades.
    if (still() && txt === "z") return;
    const e = document.createElement("span");
    e.className = "puff";
    e.textContent = o.puffs?.[txt] ?? txt;
    layerEl.append(e);
    x = clamp(x, 16, VW - 70);
    const ms = still() ? 1400 : txt === "z" ? 1900 : 1100;
    if (typeof e.animate !== "function") {
      if (still()) e.style.transform = `translate(${x}px,${y - 14}px)`;
      scope.timeout(() => e.remove(), ms);
      return;
    }
    const at = `translate(${x}px,${y - 14}px)`;
    const a = e.animate(
      still()
        ? [
            { transform: at, opacity: 0 },
            { transform: at, opacity: 1, offset: 0.1 },
            { transform: at, opacity: 1, offset: 0.8 },
            { transform: at, opacity: 0 },
          ]
        : [
            { transform: `translate(${x}px,${y}px)`, opacity: 0 },
            { transform: at, opacity: 1, offset: 0.2 },
            {
              transform: `translate(${x + (txt === "z" ? 22 : 0)}px,${y - 54}px)`,
              opacity: 0,
            },
          ],
      { duration: ms, easing: still() ? "linear" : "ease-out" },
    );
    a.onfinish = () => e.remove();
  };
  const event = (n: CatEventName) => {
    o.onEvent?.(n);
    o.bus?.emit("cat", { name: n });
  };
  const swat = (x: number, y: number, dir: number) => {
    if (
      mode === "yarn" &&
      !still() &&
      !ball.held &&
      Math.hypot(ball.x - x, ball.y - y) < 52 * cat.U
    ) {
      ball.vx = dir * rand(260, 620);
      ball.vy = -rand(160, 460);
      ball.t = now;
    }
  };

  const env: CatEnv = {
    still,
    small: () => view().small,
    vw: () => VW,
    vh: () => VH,
    toy,
    surfaces,
    under,
    perch,
    low: () => o.low?.() ?? false,
    topWinTop: () => (win ? win.top : null),
    knock,
    fx,
    event,
    swat,
    shake(s, dir) {
      const el = s.el;
      if (!el || typeof el.animate !== "function") return;
      el.animate(
        [
          { translate: "0" },
          { translate: `${dir * 10}px 3px`, rotate: `${dir * 0.6}deg` },
          { translate: `${-dir * 5}px 0` },
          { translate: "0" },
        ],
        { duration: 280, easing: "ease-out" },
      );
    },
    layer(z) {
      // a variable, so alba.css can keep her behind words and buttons
      layerEl.style.setProperty("--z", String(z));
    },
    rnd,
  };
  const cat = new Cat({
    layer: layerEl,
    unit: o.unit(),
    start: o.start ?? "sleep",
    coat: o.coat ?? "tabby",
    env,
  });
  const f0 = surfaces()[0];
  if (f0) cat.place(f0, VW * (o.at ?? 0.62));
  cat.dir = o.dir ?? -1;
  cat.flip = cat.dir;

  /* ── pointer: the mouse is the toy, a finger is the mouse ── */
  const quietSel = o.quietSelector ?? QUIET;
  const quiet = (e: Event) => {
    const t = e.target;
    return t instanceof Element && !!t.closest(quietSel);
  };
  const point = (e: PointerEvent) => {
    const t = performance.now();
    const d = Math.max(8, t - P.t);
    const s = (Math.hypot(e.clientX - P.x, e.clientY - P.y) / d) * 1000;
    P.speed = P.seen ? P.speed * 0.6 + Math.min(s, 4000) * 0.4 : 0;
    P.x = e.clientX;
    P.y = e.clientY;
    P.t = t;
    P.seen = true;
    P.quiet = quiet(e);
    if (lure && lure.demo && !P.quiet) dropLure();
  };

  /* P-DEC-01 state */
  let clicks = 0;
  let lastClick = -1e9;
  let press: { id: number; x: number; y: number } | null = null;
  const hand = { x: 0, y: 0, t: 0, vx: 0, vy: 0, pvx: 0, ax: 0, dx: 0, dy: 0 };
  let dragging = false;
  let suppressClickUntil = 0;
  let curiousAt = -1e9;
  let stopAura: (() => void) | null = null;
  let gone = false;
  let stopPeek: (() => void) | null = null;
  const place = () => {
    const hide = gone && !stopPeek;
    layerEl.style.visibility = hide ? "hidden" : "";
    fxc.style.visibility = hide ? "hidden" : "";
  };
  const peek = () => {
    if (!gone) return;
    stopPeek?.();
    stopPeek = scope.timeout(() => {
      stopPeek = null;
      place();
    }, PEEK_MS);
    place();
  };
  const inBox = (x: number, y: number) => {
    // Taps go to the text while she is away or only peeking.
    if (gone) return false;
    const b = cat.box();
    return x > b.x1 && x < b.x2 && y > b.y1 && y < b.y2;
  };
  const aura = (ms: number) => {
    stopAura?.();
    cat.cv.classList.add("alba-aura");
    stopAura = scope.timeout(() => {
      cat.cv.classList.remove("alba-aura");
      stopAura = null;
    }, ms);
  };
  const clickCat = () => {
    if (cat.busy || cat.state === "held" || cat.state === "hiss") return;
    const t = cat.time;
    if (t - lastClick > 2) clicks = 0;
    clicks++;
    lastClick = t;
    if (clicks >= 3) {
      clicks = 0;
      if (cat.hiss(o.hissText ?? "HISSSS!", HISS_S)) aura(HISS_S * 1000);
      return;
    }
    cat.pet(clicks === 2 ? (o.mrrowText ?? "Mrrow?") : undefined);
  };

  scope.listen(
    window,
    "pointermove",
    (e) => {
      if (press && !dragging) {
        if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 5) {
          if (cat.grab()) {
            dragging = true;
            P.quiet = true;
            hand.dx = cat.x - e.clientX;
            hand.dy = cat.y - e.clientY;
            hand.vx = hand.vy = hand.pvx = hand.ax = 0;
            hand.t = performance.now();
            cat.hover = null;
          } else press = null;
        }
      }
      if (dragging) {
        const t = performance.now();
        const d = Math.max(8, t - hand.t) / 1000;
        hand.vx = hand.vx * 0.6 + ((e.clientX - hand.x) / d) * 0.4;
        hand.vy = hand.vy * 0.6 + ((e.clientY - hand.y) / d) * 0.4;
        hand.x = e.clientX;
        hand.y = e.clientY;
        hand.t = t;
        return;
      }
      hand.x = e.clientX;
      hand.y = e.clientY;
      point(e);
      if (ball.held) {
        ball.tx = e.clientX;
        ball.ty = e.clientY;
      }
      if (e.pointerType === "mouse") {
        const over = inBox(e.clientX, e.clientY) && !quiet(e);
        if (over && !cat.hover && cat.time - curiousAt > 3) {
          curiousAt = cat.time;
          if (
            !toy().active &&
            ["sit", "loaf", "groom", "walk"].includes(cat.state)
          )
            event("curious");
        }
        cat.hover = over ? { x: e.clientX, y: e.clientY } : null;
      }
    },
    { passive: true },
  );
  scope.listen(window, "pointerdown", (e) => {
    point(e);
    if (P.quiet) return;
    const t = e.target;
    const hit = t instanceof Element ? t.closest("button,a,input") : null;
    if (!hit && inBox(e.clientX, e.clientY)) {
      if (e.button === 0) {
        press = { id: e.pointerId, x: e.clientX, y: e.clientY };
        hand.x = e.clientX;
        hand.y = e.clientY;
        // no text selection while you hold the cat
        e.preventDefault();
      }
      clickCat();
      return;
    }
    if (
      mode === "yarn" &&
      Math.hypot(e.clientX - ball.x, e.clientY - ball.y) < 48
    ) {
      ball.held = true;
      ball.calm = null;
      ball.tx = e.clientX;
      ball.ty = e.clientY;
      e.preventDefault();
      return;
    }
    if (mode === "yarn" && !hit && still()) {
      // Reduced motion: no flick; the ball rolls slowly to under the click.
      ball.calm = clamp(e.clientX, YARN_R, VW - YARN_R);
      ball.vx = 0;
      ball.t = now;
    } else if (mode === "yarn" && !hit) {
      const dx = e.clientX - ball.x;
      ball.vx += clamp(dx * 2, -700, 700);
      ball.vy -= 360;
      ball.t = now;
    }
  });
  const release = (e: PointerEvent) => {
    // Reduced motion: a let-go ball drops straight down, it is not thrown.
    if (ball.held && still()) ball.vx = ball.vy = 0;
    ball.held = false;
    if (press && e.pointerId !== press.id) return;
    press = null;
    if (!dragging) return;
    dragging = false;
    suppressClickUntil = performance.now() + 60;
    cat.drop(hand.vx, hand.vy);
  };
  scope.listen(window, "pointerup", release);
  scope.listen(window, "pointercancel", release);
  // A drag is not a click on whatever is under the cat.
  scope.listen(
    window,
    "click",
    (e) => {
      if (performance.now() < suppressClickUntil) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    { capture: true },
  );
  // Fingers: hold the page still while a cat or a ball is in hand.
  scope.listen(
    window,
    "touchmove",
    (e) => {
      // `press`: the first touchmove decides pan vs. drag, before the 5 px
      // drag threshold is reached.
      if (dragging || press || ball.held) e.preventDefault();
    },
    { passive: false },
  );
  scope.listen(document.documentElement, "mouseleave", () => {
    P.quiet = true;
    cat.hover = null;
  });

  let settled = ball.y;
  const ballStep = (dt: number) => {
    const ss = surfaces();
    const R = YARN_R;
    if (ball.held) {
      const nx = ball.tx;
      const ny = Math.min(ball.ty, floorY() - R);
      ball.vx = lerp(ball.vx, clamp((nx - ball.x) / dt, -1600, 1600), 0.35);
      ball.vy = lerp(ball.vy, clamp((ny - ball.y) / dt, -1600, 1600), 0.35);
      ball.x = nx;
      ball.y = ny;
      ball.t = now;
    } else {
      const py = ball.y;
      if (ball.calm !== null && still()) {
        const d = clamp(ball.calm - ball.x, -CALM_ROLL * dt, CALM_ROLL * dt);
        ball.x += d;
        ball.a += d / R;
        ball.vx = 0;
        ball.t = now;
        if (Math.abs(ball.calm - ball.x) < 1) ball.calm = null;
      } else ball.calm = null;
      const fall = (step: number, from: number) => {
        let landed = false;
        ball.vy += 1900 * step;
        ball.x += ball.vx * step;
        ball.y += ball.vy * step;
        for (const s of ss)
          if (
            (ball.vy > 0 &&
              from + R <= s.y + 2 &&
              ball.y + R >= s.y &&
              ball.x > s.x1 &&
              ball.x < s.x2) ||
            (s.key === "floor" && ball.y + R > s.y)
          ) {
            ball.y = s.y - R;
            ball.vy = ball.vy > 90 && !still() ? -ball.vy * 0.5 : 0;
            ball.vx *= 1 - step * 1.1;
            landed = true;
          }
        return landed;
      };
      if (still()) {
        // Reduced motion: no fall to watch; the ball is simply where it
        // lands (and its thread settles with it, below).
        for (let i = 0, from = py; i < 240; i++, from = ball.y)
          if (fall(1 / 60, from)) break;
      } else fall(dt, py);
      if (ball.x < R || ball.x > VW - R) {
        ball.x = clamp(ball.x, R, VW - R);
        ball.vx *= -0.6;
      }
      if (Math.hypot(ball.vx, ball.vy) > 40) ball.t = now;
      props.forEach((q) => {
        if (!q.h || q.cool > 0) return;
        const cx = q.h.left + q.h.width / 2;
        const cy = q.h.top + q.h.height / 2;
        if (
          Math.hypot(ball.x - cx, ball.y - cy) < R + 30 &&
          Math.hypot(ball.vx, ball.vy) > 320
        ) {
          kick(q, ball.vx, ball.vy);
          ball.vx *= -0.4;
        }
      });
    }
    ball.a += (ball.vx * dt) / R;
    const drapes: Drape[] = [];
    for (const q of props)
      if (q.h && q.free <= 0)
        drapes.push({ cx: q.h.left + q.h.width / 2, cy: q.h.top + 26 });
    stepRope(rope, ball.x, ball.y, R, dt, floorY(), drapes);
    // Reduced motion: a ball that jumped (it was placed) brings its thread
    // to rest at once instead of letting it swing.
    if (still() && Math.abs(ball.y - settled) > 2)
      for (let i = 0; i < 90; i++)
        stepRope(rope, ball.x, ball.y, R, 1 / 60, floorY(), drapes);
    settled = ball.y;
  };
  const propStep = (dt: number) =>
    props.forEach((q) => {
      if (!q.h) return;
      q.cool -= dt;
      const active =
        q.free > 0 ||
        Math.abs(q.x) +
          Math.abs(q.y) +
          Math.abs(q.a) +
          Math.abs(q.vx) +
          Math.abs(q.vy) >
          0.2;
      if (!active) {
        if (q.moved) {
          q.el.style.transform = "";
          q.x = q.y = q.a = q.vx = q.vy = q.va = 0;
          q.moved = false;
        }
        return;
      }
      q.moved = true;
      if (q.free > 0) {
        q.free -= dt;
        q.vy += 2000 * dt;
        const d = floorY() - q.h.bottom;
        if (q.y + q.vy * dt > d) {
          q.y = d;
          q.vy *= -0.38;
          q.vx *= 0.7;
          q.va *= 0.6;
        }
        if (
          (q.h.left + q.x < 0 && q.vx < 0) ||
          (q.h.right + q.x > VW && q.vx > 0)
        )
          q.vx *= -0.6;
      } else {
        const n = Math.round(q.a / (Math.PI * 2)) * Math.PI * 2;
        q.a -= n;
        q.vx += (-q.x * 70 - q.vx * 11) * dt;
        q.vy += (-q.y * 70 - q.vy * 11) * dt;
        q.va += (-q.a * 80 - q.va * 10) * dt;
      }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.a += q.va * dt;
      q.el.style.transform = `translate(${q.x}px,${q.y}px) rotate(${q.a}rad)`;
    });

  /* ── the bowl: on the floor by default, served on the window edge while
     someone is reading ── */
  const bowlEl = o.bowl ?? null;
  const bw = { x: 0, key: "floor", serve: false, fill: 0 };
  const bowlSize = measured(scope, () => ({
    w: bowlEl?.offsetWidth ?? 0,
    h: bowlEl?.offsetHeight ?? 0,
  }));
  if (bowlEl) bowlSize.watch(bowlEl);
  const setFill = (n: number) => {
    bw.fill = n;
    if (bowlEl) bowlEl.dataset.fill = String(n);
  };
  let stopServe: (() => void) | null = null;
  const bowlStep = () => {
    if (!bowlEl) return;
    const s = (bw.serve && perch()) || surfaces()[0];
    if (!s) return;
    const on = s.key !== "floor";
    const { w, h } = bowlSize.get();
    bw.key = s.key;
    bw.x =
      on && win
        ? clamp(
            lerp(win.left, win.right, view().small ? 0.3 : 0.68),
            s.x1 + w / 2,
            s.x2 - w / 2,
          )
        : (o.bowlX?.() ?? VW * 0.56);
    const show = on || !!cat.meal || !o.bowlShow || o.bowlShow();
    bowlEl.style.visibility = show ? "" : "hidden";
    bowlEl.style.zIndex = on || !win ? "1051" : "14";
    bowlEl.style.transform = `translate(${Math.round(bw.x - w / 2)}px,${Math.round(s.y - h + 3)}px)`;
  };
  const feed = () => {
    if (cat.meal || cat.state === "eat") return false;
    bw.serve = !!win;
    stopServe?.();
    dropLure();
    setFill(4);
    if (bowlEl && !still())
      [0, 1, 2, 3, 4].forEach((i) =>
        scope.timeout(() => {
          const f = surfaces()[0];
          const s = (bw.serve && perch()) || f;
          if (f && f.y && s) fx("•", bw.x - 16 + i * 7, s.y - 50);
        }, i * 70),
      );
    cat.meal = {
      x: () => bw.x,
      key: () => bw.key,
      progress: (p) => setFill(Math.ceil((1 - p) * 4)),
      done: () => {
        setFill(0);
        stopServe = scope.timeout(() => {
          bw.serve = false;
          stopServe = null;
        }, 2600);
      },
    };
    return true;
  };

  /* ── the laser dot and the yarn, on a half-resolution overlay ── */
  const trail: Array<[number, number]> = [];
  const paint = () => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, fxc.width, fxc.height);
    g.setTransform(0.5, 0, 0, 0.5, 0, 0);
    const R = YARN_R;
    if (mode === "yarn") {
      g.strokeStyle = "#bda0ff";
      g.lineWidth = 3;
      g.lineJoin = "round";
      g.beginPath();
      rope.forEach((r, i) => (i ? g.lineTo(r.x, r.y) : g.moveTo(r.x, r.y)));
      g.stroke();
      g.save();
      g.translate(ball.x, ball.y);
      g.rotate(ball.a);
      g.fillStyle = "#05090a";
      g.beginPath();
      g.arc(0, 0, R + 2, 0, 7);
      g.fill();
      g.fillStyle = "#bda0ff";
      g.beginPath();
      g.arc(0, 0, R, 0, 7);
      g.fill();
      g.clip();
      g.strokeStyle = "#6f4fc0";
      g.lineWidth = 3;
      for (let i = -2; i < 3; i++) {
        g.beginPath();
        g.arc(i * 9 - 30, 0, 30, -0.8, 0.8);
        g.stroke();
      }
      g.strokeStyle = "#e4d8ff";
      for (let i = -1; i < 2; i++) {
        g.beginPath();
        g.arc(0, i * 10 + 26, 26, -2.3, -0.8);
        g.stroke();
      }
      g.restore();
    }
    const l = lure ?? (mode === "laser" && P.seen && !P.quiet ? P : null);
    if (l && !("hide" in l && l.hide)) {
      trail.push([l.x, l.y]);
      if (trail.length > 9) trail.shift();
      trail.forEach(([x, y], i) => {
        const s = 2 + i * 0.7;
        g.globalAlpha = i / 14;
        g.fillStyle = "#ff7566";
        g.fillRect(x - s, y - s, s * 2, s * 2);
      });
      g.globalAlpha = 0.28;
      g.fillRect(l.x - 12, l.y - 12, 24, 24);
      g.globalAlpha = 1;
      g.fillStyle = "#ff5a4a";
      g.fillRect(l.x - 6, l.y - 6, 12, 12);
      g.fillStyle = "#fff";
      g.fillRect(l.x - 2, l.y - 2, 4, 4);
    } else trail.length = 0;
  };

  const size = () => {
    VW = view().w;
    VH = view().h;
    fxc.width = Math.ceil(VW / 2);
    fxc.height = Math.ceil(VH / 2);
    const u = o.unit();
    if (u !== cat.U) cat.resize(u);
    cat.x = clamp(cat.x, 30, VW - 30);
    ball.x = clamp(ball.x, YARN_R, VW - YARN_R);
    ledgeRects.invalidate();
    layout();
  };
  size();
  scope.add(viewport.subscribe(size));
  document.fonts?.ready.then(() => {
    if (!scope.destroyed) layout();
  });

  /* ── the loop ── */
  let last = now;
  scope.add(
    onFrame((_dt, t) => {
      const dt = clamp((t - last) / 1000, 0.001, 0.034);
      last = t;
      now = performance.now();
      if (now - P.t > 90) P.speed *= 0.8;
      if (lure) {
        lure.age += dt;
        const a = lure.age / lure.dur;
        if (a >= 1) dropLure();
        else if (lure.path) {
          const [x, y] = lure.path(a);
          lure.speed = Math.hypot(x - lure.x, y - lure.y) / dt;
          lure.x = x;
          lure.y = y;
        }
      }
      if (mode === "yarn") ballStep(dt);
      propStep(dt);
      if (dragging) {
        if (now - hand.t > 90) {
          hand.vx *= 0.8;
          hand.vy *= 0.8;
        }
        const ax = (hand.vx - hand.pvx) / dt;
        hand.pvx = hand.vx;
        hand.ax = hand.ax * 0.7 + ax * 0.3;
        const U = cat.U;
        cat.holdAt(
          clamp(hand.x + hand.dx, 24 * U, VW - 24 * U),
          clamp(hand.y + hand.dy, 60 * U, floorY()),
          hand.vx,
          hand.vy,
          hand.ax,
          dt,
        );
      }
      cat.update(dt);
      bowlStep();
      paint();
    }),
  );

  /* ── bus ── */
  if (o.bus) {
    const bus = o.bus;
    scope.add(
      bus.on("open", () => {
        P.quiet = true;
        if (lure && lure.demo) dropLure();
      }),
    );
    scope.add(
      bus.on("alba:puff", ({ text, dx, dy }) => stage.puff(text, dx, dy)),
    );
    scope.add(bus.on("alba:trick", () => cat.trick()));
    scope.add(
      bus.on("layout", () => {
        ledgeRects.invalidate();
        layout();
      }),
    );
  }

  const stage: AlbaStage = {
    cat,
    surfaces: registry,
    get toyMode() {
      return mode;
    },
    feed,
    fx,
    puff(text, dx = -40, dy = -96) {
      fx(text, cat.x + dx * cat.U, cat.y + dy * cat.U);
    },
    size,
    layout,
    setProps(els) {
      props.forEach((q) => (q.el.style.transform = ""));
      props = els.map((el) => ({
        el,
        x: 0,
        y: 0,
        a: 0,
        vx: 0,
        vy: 0,
        va: 0,
        free: 0,
        cool: 0,
        h: null,
        moved: false,
      }));
      layout();
    },
    kick(el, vx, vy) {
      const q = props.find((p) => p.el === el);
      if (q && q.h && q.free <= 0) kick(q, vx, vy);
    },
    kickAll(f = 1) {
      props.forEach((q) => {
        if (q.h && !still()) {
          q.free = 1.9 + rnd() * 0.8;
          q.cool = 3;
          q.vx = rand(-320, 320) * f;
          q.vy = -rand(80, 520) * f;
          q.va = rand(-9, 9);
        }
      });
    },
    enter(down) {
      dropLure();
      cat.surf = null;
      cat.goalKey = null;
      cat.vx = 0;
      cat.x = clamp(cat.x, 60, VW - 60);
      if (still()) {
        const f = surfaces()[0];
        if (f) cat.place(f, cat.x);
        return;
      }
      if (down) {
        cat.y = -40;
        cat.vy = 200;
      } else {
        cat.y = VH + 60;
        cat.vy = -Math.sqrt(2 * 2500 * Math.min(VH * 0.55, 420));
      }
      cat.go("air", 9);
    },
    mode(m) {
      mode = m;
      if (m === "yarn") {
        ball.x = clamp(P.seen ? P.x : VW * 0.4, 60, VW - 60);
        ball.y = 90;
        ball.vx = 90;
        ball.vy = 0;
        ball.t = performance.now();
        rope.forEach((r, i) => {
          r.x = r.px = ball.x - i * 3;
          r.y = r.py = 90 - i * 2;
        });
      }
      if (m === "nap") {
        dropLure();
        if (cat.surf) cat.go("loaf", 1.2);
      }
    },
    lure(x, y, ms, extra) {
      if (!still()) lure = { x, y, dur: ms / 1000, age: 0, ...extra };
    },
    demo() {
      if (still()) return;
      const y = floorY() - 14;
      const x0 = cat.x + cat.dir * Math.min(420, VW * 0.42);
      const x1 = cat.x + cat.dir * Math.min(150, VW * 0.22);
      lure = {
        demo: true,
        x: x0,
        y: y - 60,
        age: 0,
        dur: 5.5,
        path: (a) => [
          lerp(x0, x1, Math.min(1, a * 1.3)) + Math.sin(a * 21) * 34,
          y - Math.abs(Math.sin(a * 13)) * 26 * (1 - a),
        ],
      };
    },
    blast(x, y, dir) {
      if (still()) return;
      if (mode === "yarn" && !ball.held) {
        const near = Math.hypot(ball.x - x, ball.y - y) < VW * 0.6 ? 1 : 0.6;
        ball.vx = dir * rand(900, 1300) * near;
        ball.vy = -rand(500, 850) * near;
        ball.t = now;
      }
      const dot = lure ?? (mode === "laser" && P.seen && !P.quiet ? P : null);
      if (dot && !(lure && lure.hide)) {
        const x0 = dot.x;
        const y0 = dot.y;
        const away = Math.sign(x0 - x) || dir;
        lure = {
          x: x0,
          y: y0,
          age: 0,
          dur: 0.5,
          path: (a) => [
            x0 + away * a * VW,
            y0 - Math.sin(a * Math.PI) * Math.min(120, y0 - 20),
          ],
        };
        // gone until the pointer moves again
        P.quiet = true;
      }
    },
    pet: () => cat.pet(),
    trick: () => cat.trick(),
    recoat(c) {
      peek();
      cat.recoat(c);
      o.bus?.emit("coat", { coat: c });
    },
    away(on) {
      if (on === gone) return;
      gone = on;
      if (!gone) {
        stopPeek?.();
        stopPeek = null;
      }
      place();
    },
    destroy: () => scope.destroy(),
  };
  return stage;
}
