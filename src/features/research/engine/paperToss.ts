/**
 * The paper pile's hands: grab, crumple, throw, and the frames in between.
 * React renders the buttons once; this moves them (transform and opacity
 * only). Nothing moves until it is touched, and the frame loop stops as soon
 * as the last page lies still.
 */
import { createScope, type Engine } from "@/engine/lifecycle";
import { clamp, lerp } from "@/engine/math";
import { onFrame } from "@/engine/scheduler";
import { reducedMotion } from "@/engine/signals";
import { getAlba } from "@/features/alba/model/registry";
import {
  hopOut,
  inBin,
  newPage,
  PAGES,
  release,
  resting,
  settle,
  step,
  STEP,
  toss,
  wake,
  type Page,
  type World,
} from "../model/paperToss";
import {
  cellOf,
  drawBin,
  drawPage,
  drawPile,
  FRAMES,
  readInks,
} from "./paperArt";

export interface PaperCount {
  /** Still on the pile, and in the bin. */
  pile: number;
  bin: number;
}

export interface PaperToss extends Engine {
  /** Every page back on the pile. */
  reset(): void;
}

interface Parts {
  root: HTMLElement;
  pile: HTMLButtonElement;
  bin: HTMLButtonElement;
  binBack: HTMLCanvasElement;
  pages: readonly HTMLButtonElement[];
}

/** The button around a page: a finger's size, whatever the page's. */
const HIT = 44;
const SLOP = 5;
const WIND_S = 0.2;
const BACK_S = 0.3;
/** How often a page that rolls gets Alba up: she is a guest here. */
const PAW = 0.3;

function layout(root: HTMLElement) {
  const w = root.clientWidth;
  const h = root.clientHeight;
  if (root.dataset.place === "side") {
    const x = w > 420 ? 320 : w - 40;
    return {
      world: {
        left: 0,
        right: w,
        floor: h,
        r: 15,
        g: 1900,
        bin: { x, top: h - 76, bottom: h - 4, rim: 36, foot: 28 },
      } satisfies World,
      px: 2,
      pile: { x: 44, y: h - 214, w: 60, h: 46, row: 2 },
    };
  }
  const low = h < 60;
  const left = 92;
  const rim = low ? 21 : 26;
  const x = left + rim + 3;
  return {
    world: {
      left,
      right: w - 4,
      floor: h - 2,
      r: low ? 8.5 : 11,
      g: low ? 1250 : 1500,
      bin: {
        x,
        top: low ? 8 : 17,
        bottom: h - 4,
        rim,
        foot: rim * 0.8,
      },
    } satisfies World,
    px: 1,
    pile: {
      x: Math.min(w - 42, x + 270),
      y: h - 2,
      w: 48,
      h: low ? 30 : 44,
      row: low ? 1 : 2,
    },
  };
}

export function createPaperToss(
  { root, pile, bin, binBack, pages: els }: Parts,
  onCount: (c: PaperCount) => void,
): PaperToss {
  const scope = createScope();
  const ink = readInks(root);
  const calm = () => reducedMotion.get();
  const pileArt = pile.querySelector("canvas");
  const binArt = bin.querySelector("canvas");
  let at = layout(root);
  let w: World = at.world;
  const pages = Array.from({ length: PAGES }, (_, i) => newPage(i, w));
  /** Pages moved by a clock instead of physics: winding up, or going back. */
  const clock = new Map<
    Page,
    { t: number; x: number; y: number; c: number; luck: number }
  >();
  /** The bin rocks on its foot. */
  const rock = { a: 0, v: 0, dip: 0 };
  let grab: {
    id: number;
    from: HTMLElement;
    page: Page | null;
    x0: number;
    y0: number;
    x: number;
    y: number;
    lift: number;
    trail: { x: number; y: number; t: number }[];
  } | null = null;
  let dragged = false;
  let stop: (() => void) | null = null;
  let rest = 0;
  /** Alba may paw at one page per throw. */
  let paw: { page: Page; until: number; hit: boolean } | null = null;
  let mayPaw = false;
  let count = "";

  const box = () => root.getBoundingClientRect();
  const binned = () => pages.filter((p) => inBin(p, w));
  const piled = () => pages.filter((p) => p.at === "pile");

  /* ── drawing ── */
  const paintPile = () => {
    if (pileArt)
      drawPile(pileArt, at.pile.w, at.pile.h, at.pile.row, piled().length, ink);
  };
  const draw = () => {
    const cell = cellOf(w.r);
    for (const p of pages) {
      const el = els[p.id];
      const art = el?.firstElementChild;
      if (!el || !(art instanceof HTMLElement)) continue;
      if (p.at === "pile") continue;
      const top = Math.min(p.y - HIT / 2, w.floor - HIT);
      el.style.transform = `translate(${(p.x - HIT / 2).toFixed(2)}px,${top.toFixed(2)}px)`;
      const dy = p.y - top - cell / 2;
      const s = p.squash;
      // Pressed together in the bin, it is drawn smaller too.
      const k = 0.4 + (0.6 * p.r) / w.r;
      art.style.transform = `translate(${(HIT - cell) / 2}px,${dy.toFixed(2)}px) scale(${(k * (1 + s)).toFixed(3)},${(k * (1 - s)).toFixed(3)}) rotate(${p.a.toFixed(3)}rad)`;
      const strip = art.firstElementChild;
      if (strip instanceof HTMLElement) {
        const f = Math.round(p.crumple * (FRAMES - 1));
        strip.style.transform = `translateX(${-f * cell}px)`;
      }
    }
    const lean = `rotate(${rock.a.toFixed(4)}rad) scaleY(${(1 - rock.dip).toFixed(4)})`;
    const x = w.bin.x - w.bin.rim - 2;
    const tall = Math.max(HIT, w.floor - w.bin.top);
    bin.style.transform = `translate(${x}px,${w.floor - tall}px) ${lean}`;
    binBack.style.transform = `translate(${x}px,${w.bin.top}px) ${lean}`;
  };
  /** What each button is now; tells React when a count changed. */
  const sync = () => {
    const inside = new Set(binned());
    let last: Page | null = null;
    for (const p of pages) if (p.at === "loose" && !inside.has(p)) last = p;
    for (const p of pages) {
      const el = els[p.id];
      if (!el) continue;
      const state =
        p.at !== "loose"
          ? p.at
          : inside.has(p)
            ? "bin"
            : p.asleep
              ? "floor"
              : "air";
      if (el.dataset.at === state) {
        el.tabIndex = p === last ? 0 : -1;
        continue;
      }
      // Out of reach now: the keyboard goes on with the pile.
      if (
        (state === "pile" || (state === "bin" && p.asleep)) &&
        el === document.activeElement
      )
        pile.focus({ preventScroll: true });
      if (state === "bin" && !p.asleep && el === document.activeElement)
        continue;
      el.dataset.at = state;
      el.inert = state === "pile" || state === "bin" || state === "back";
      el.tabIndex = p === last ? 0 : -1;
    }
    const c = { pile: piled().length, bin: inside.size };
    const key = `${c.pile} ${c.bin}`;
    if (key === count) return;
    if (count.split(" ")[0] !== String(c.pile)) paintPile();
    count = key;
    onCount(c);
  };

  /* ── Alba ── */
  const callAlba = (now: number) => {
    const alba = root.dataset.place === "side" ? getAlba() : null;
    if (!alba || calm()) return;
    if (mayPaw && !paw && !alba.cat.busy) {
      const p = pages.find(
        (q) =>
          q.at === "loose" &&
          !q.asleep &&
          !inBin(q, w) &&
          q.y > w.floor - q.r - 2 &&
          Math.abs(q.vx) > 30,
      );
      if (p) {
        mayPaw = false;
        paw = { page: p, until: now + 2600, hit: false };
        alba.lure(box().left + p.x, box().top + p.y, 2400, {
          hide: true,
          path: () => {
            const b = box();
            return [b.left + p.x, b.top + p.y];
          },
        });
      }
    }
    if (!paw) return;
    const { page, hit, until } = paw;
    if (now > until || page.at !== "loose" || inBin(page, w)) {
      paw = null;
      return;
    }
    const { cat } = alba;
    const dx = box().left + page.x - cat.x;
    if (hit || cat.state !== "bat" || Math.abs(dx) > 70 * cat.U) return;
    paw.hit = true;
    wake(page);
    page.vx = cat.dir * lerp(180, 420, Math.random());
    page.vy = -lerp(260, 520, Math.random());
    page.va = page.vx / w.r;
  };

  /* ── the loop ── */
  const carry = (dt: number) => {
    const p = grab?.page;
    if (!grab || !p) return;
    const x = clamp(grab.x, w.left + w.r, w.right - w.r);
    const y = Math.min(grab.y - grab.lift, w.floor - w.r);
    // It hangs behind the hand a little: that is its weight.
    const k = calm() ? 1 : 1 - Math.exp(-dt * 34);
    const mx = (x - p.x) * k;
    p.x += mx;
    p.y += (y - p.y) * k;
    const moved = Math.hypot(mx, (y - p.y) * k);
    p.crumple = Math.min(1, p.crumple + dt * 2.6 + moved * 0.004);
    p.squash = calm() ? 0 : Math.max(0, Math.sin(p.crumple * 9.4)) * 0.12;
    const lean = calm() ? 0 : clamp(mx * 0.06, -0.6, 0.6);
    p.a += (lean * (1.4 - p.crumple) + p.crumple * mx * 0.03) * 0.5;
    p.a *= Math.exp(-dt * 5 * (1 - p.crumple));
  };
  const byClock = (dt: number) => {
    for (const [p, c] of clock) {
      c.t += dt;
      if (p.at === "back") {
        const t = clamp(c.t / BACK_S, 0, 1);
        const e = 1 - (1 - t) ** 3;
        p.x = lerp(c.x, at.pile.x, e);
        p.y =
          lerp(c.y, at.pile.y - at.pile.h / 2, e) - Math.sin(t * Math.PI) * w.r;
        p.crumple = c.c * (1 - e);
        p.a *= 1 - e;
        if (t === 1) {
          clock.delete(p);
          p.at = "pile";
        }
        continue;
      }
      const t = clamp(c.t / WIND_S, 0, 1);
      p.y = c.y - Math.sin((t * Math.PI) / 2) * w.r * 1.2;
      p.crumple = Math.max(c.c, t);
      p.squash = Math.sin(t * Math.PI * 2) * 0.14;
      if (t === 1) {
        clock.delete(p);
        toss(p, w, c.luck);
      }
    }
  };
  const swing = (dt: number) => {
    rock.v += (-rock.a * 420 - rock.v * 13) * dt;
    rock.a += rock.v * dt;
    rock.dip *= Math.exp(-dt * 12);
    if (Math.abs(rock.a) + Math.abs(rock.v) * 0.02 < 0.002 && rock.dip < 0.004)
      rock.a = rock.v = rock.dip = 0;
  };
  const onBin = (speed: number, dir: number) => {
    if (speed < 40) return;
    rock.v = clamp(rock.v + dir * speed * 0.004, -2.4, 2.4);
    rock.dip = Math.max(rock.dip, Math.min(0.07, speed / 9000));
  };
  let due = 0;
  const frame = (dt: number, now: number) => {
    carry(dt);
    byClock(dt);
    due = Math.min(due + dt, 0.05);
    for (; due >= STEP; due -= STEP) step(pages, w, onBin);
    swing(dt);
    callAlba(now);
    sync();
    draw();
    const busy = grab?.page || clock.size || paw || rock.a || rock.dip;
    rest = busy || !resting(pages) ? 0 : rest + dt;
    if (rest > 0.05) halt();
  };
  const halt = () => {
    stop?.();
    stop = null;
    delete root.dataset.moving;
  };
  const run = () => {
    rest = 0;
    if (stop) return;
    root.dataset.moving = "";
    stop = onFrame(frame, { element: root });
  };
  /** After any act: play it, or with reduced motion show how it ended. */
  const go = () => {
    if (!calm()) return run();
    for (const [p, c] of clock) {
      if (p.at === "back") Object.assign(p, { at: "pile", crumple: 0, a: 0 });
      else {
        p.crumple = 1;
        toss(p, w, c.luck);
      }
    }
    clock.clear();
    settle(pages, w);
    sync();
    draw();
  };

  /* ── acts ── */
  const take = (): Page | null => {
    const p = piled().at(-1);
    if (!p) return null;
    const { x, y, row, h } = at.pile;
    p.x = x;
    p.y = Math.max(y - h + 8, y - piled().length * row - 8);
    p.a = 0;
    p.crumple = 0;
    p.r = w.r;
    return p;
  };
  const topOfBin = () =>
    binned().reduce<Page | null>((a, b) => (a && a.y < b.y ? a : b), null);
  /** The heap falls into the gap a page left. */
  const loosen = () => {
    for (const p of binned()) wake(p);
  };
  const throwIt = (p: Page) => {
    p.at = "held";
    mayPaw = Math.random() < PAW;
    clock.set(p, {
      t: 0,
      x: p.x,
      y: p.y,
      c: p.crumple,
      luck: Math.random() * 2 - 1,
    });
    go();
  };
  const popBin = () => {
    const p = topOfBin();
    if (!p) {
      if (calm()) return;
      rock.v += 1.6;
      return run();
    }
    loosen();
    hopOut(p, w, w.bin.x > (w.left + w.right) / 2 ? -1 : 1);
    if (!calm()) rock.dip = 0.07;
    go();
  };
  const reset = () => {
    drop(false);
    paw = null;
    let i = 0;
    for (const p of pages) {
      if (p.at === "pile" || p.at === "back") continue;
      p.at = "back";
      p.squash = 0;
      clock.set(p, {
        t: -0.02 * i++,
        x: p.x,
        y: p.y,
        c: p.crumple,
        luck: 0,
      });
    }
    go();
  };

  /** What is under this finger: a page, the pile's top one, or the bin's. */
  const pick = (from: HTMLElement): Page | null => {
    if (from === pile) return take();
    if (from === bin) return topOfBin();
    return pages.find((p) => els[p.id] === from) ?? null;
  };
  const drop = (thrown: boolean) => {
    const g = grab;
    grab = null;
    if (!g) return;
    delete root.dataset.held;
    if (!g.page) return;
    const now = performance.now();
    const old = g.trail.find((q) => now - q.t < 90);
    const end = g.trail.at(-1);
    const s = old && end ? Math.max(0.016, (now - old.t) / 1000) : 1;
    const sure = thrown && !calm() && old && end;
    release(
      g.page,
      w,
      sure ? (end.x - old.x) / s : 0,
      sure ? (end.y - old.y) / s : 0,
    );
    mayPaw = Math.random() < PAW;
    go();
  };

  scope.listen(root, "pointerdown", (e) => {
    const from =
      e.target instanceof Element ? e.target.closest("button") : null;
    const mine = from === pile || from === bin || (from && els.includes(from));
    if (!from || !mine || e.button || grab) return;
    dragged = false;
    const b = box();
    grab = {
      id: e.pointerId,
      from,
      page: null,
      x0: e.clientX,
      y0: e.clientY,
      x: e.clientX - b.left,
      y: e.clientY - b.top,
      lift: 0,
      trail: [],
    };
    // Held by the button, not the root: a tap's click goes to its holder.
    from.setPointerCapture(e.pointerId);
  });
  scope.listen(root, "pointermove", (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    const b = box();
    grab.x = e.clientX - b.left;
    grab.y = e.clientY - b.top;
    const t = performance.now();
    grab.trail.push({ x: grab.x, y: grab.y, t });
    if (grab.trail.length > 24) grab.trail.shift();
    if (dragged) return;
    if (Math.hypot(e.clientX - grab.x0, e.clientY - grab.y0) < SLOP) return;
    dragged = true;
    const p = pick(grab.from);
    if (!p) return;
    if (inBin(p, w)) loosen();
    clock.delete(p);
    // A thumb hides what it holds, so the page rides above it.
    grab.lift = e.pointerType === "touch" ? w.r * 2 : 0;
    grab.page = p;
    Object.assign(p, { at: "held", vx: 0, vy: 0, va: 0, ghost: false });
    root.dataset.held = "";
    if (calm()) carry(0.02);
    run();
  });
  const up = (thrown: boolean) => (e: PointerEvent) => {
    if (e.pointerId === grab?.id) drop(thrown);
  };
  scope.listen(root, "pointerup", up(true));
  scope.listen(root, "pointercancel", up(false));
  const press = (el: HTMLElement, act: () => void) =>
    scope.listen(el, "click", (e) => {
      // The click that ends a drag is not a tap; the keyboard's has detail 0.
      if (e.detail && dragged) return;
      act();
    });
  press(pile, () => {
    const p = take();
    if (p) throwIt(p);
    else reset();
  });
  press(bin, popBin);
  els.forEach((el, i) =>
    press(el, () => {
      const p = pages[i];
      if (p?.at === "loose" && !inBin(p, w)) throwIt(p);
    }),
  );

  /* ── size ── */
  const size = () => {
    if (!root.clientWidth || !root.clientHeight) return;
    const old = w;
    at = layout(root);
    w = at.world;
    for (const p of pages) {
      if (p.at !== "loose") continue;
      const inside = inBin(p, old);
      p.x = inside
        ? w.bin.x + (p.x - old.bin.x) * (w.bin.rim / old.bin.rim)
        : clamp(p.x, w.left + w.r, w.right - w.r);
      p.y += w.floor - old.floor;
      wake(p);
    }
    if (old.r !== w.r || !count) {
      for (const p of pages) {
        p.r = w.r;
        const c = els[p.id]?.querySelector("canvas");
        const art = els[p.id]?.firstElementChild;
        const cell = cellOf(w.r);
        if (c) drawPage(c, w.r, at.px, p.id + 1, ink);
        if (art instanceof HTMLElement)
          art.style.width = art.style.height = `${cell}px`;
      }
    }
    const bw = w.bin.rim * 2 + 4;
    const bh = w.floor - w.bin.top;
    for (const el of [bin, binBack]) {
      el.style.width = `${bw}px`;
      el.style.height = `${el === bin ? Math.max(HIT, bh) : bh}px`;
    }
    drawBin(binBack, "back", bw, bh, w.bin.foot, at.px, ink);
    if (binArt) drawBin(binArt, "front", bw, bh, w.bin.foot, at.px, ink);
    paintPile();
    const ph = Math.max(HIT, at.pile.h);
    pile.style.width = `${at.pile.w}px`;
    pile.style.height = `${ph}px`;
    pile.style.transform = `translate(${at.pile.x - at.pile.w / 2}px,${at.pile.y - ph}px)`;
    settle(pages, w);
    sync();
    draw();
  };
  const ro = new ResizeObserver(size);
  ro.observe(root);
  size();

  return {
    reset,
    destroy() {
      halt();
      ro.disconnect();
      scope.destroy();
    },
  };
}
