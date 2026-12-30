"use client";
/**
 * Alba's tour, on screen (loaded on the first offer or restart): a
 * non-modal dialog next to what the stop is about, with the stop's line,
 * progress pips and Back / Next / Skip. Each stop opens its window, moves
 * the lift or points at the toolbar; the target gets a pulsing outline and
 * Alba walks over and says something. No dimming, no focus trap, nothing on
 * a timer: Esc skips, focus comes into the dialog on every step.
 */
import { useEffect, useId, useRef, useState } from "react";
import { fill } from "@/content/fill";
import { reducedMotion, viewport } from "@/engine/signals";
import { getAlba } from "@/features/alba/model/registry";
import { getShellBridge } from "@/features/os/model/shell-bridge";
import { useBusEvent, useSignal } from "@/features/os/ui/hooks";
import { PixelIcon } from "@/features/os/ui/PixelIcon";
import {
  canGoBack,
  planStop,
  progressOf,
  stopOf,
  type StopPlan,
  type TourAction,
  type TourCopy,
  type TourState,
} from "../model/tour";

export interface TourCoachProps {
  copy: TourCopy;
  state: TourState;
  /** Changes on every transition: the stop's effects run once per key. */
  stepKey: number;
  puff: string;
  onAction: (a: TourAction) => void;
}

const TARGET = "data-tour-target";
/** Re-measure while windows open and the lift moves (camera: 820 ms). */
const PLACE_AT = [0, 120, 350, 700, 1000, 1400, 2000, 2800];

/** Where the coach sits: desktop coordinates, or a phone sheet's bottom. */
type Spot = { left: number; top: number } | { bottom: number };
const sameSpot = (a: Spot | null, b: Spot | null) =>
  JSON.stringify(a) === JSON.stringify(b);

const shown = (el: Element) =>
  !(el as HTMLElement).hidden && el.getClientRects().length > 0;

const first = (root: ParentNode, sel: string) =>
  [...root.querySelectorAll<HTMLElement>(sel)].find(shown) ?? null;

/** The open window, if any. */
const findFrame = (root: ParentNode) => first(root, ".win.frame");

/** What a stop points at, inside this shell. */
function findTarget(root: ParentNode, plan: StopPlan): HTMLElement | null {
  if (plan.route || plan.app) return findFrame(root);
  // phones keep the tools behind "More"
  if (plan.strip)
    return first(root, ".strip .tools") ?? first(root, ".more-btn");
  if (plan.floor === 0) return first(root, ".moon") ?? first(root, ".f0 .sign");
  if (plan.floor === 3) return first(root, ".f3 .pile") ?? first(root, ".f3");
  return plan.floor === null ? null : first(root, `.f${plan.floor}`);
}

/** Opens the stop's window, moves the lift or closes the window. */
function runStop(plan: StopPlan) {
  const shell = getShellBridge();
  if (!shell) return;
  const move = plan.floor !== null && plan.floor !== shell.floor();
  if (plan.route) {
    // the lift first (without touching the URL), then the window's route
    if (move && plan.floor !== null)
      shell.go(plan.floor, { quiet: true, navigate: false });
    shell.openRoute(plan.route);
  } else if (plan.app) shell.openApp(plan.app);
  else if (move && plan.floor !== null) shell.go(plan.floor);
  else shell.closeWindow();
}

export function TourCoach({
  copy,
  state,
  stepKey,
  puff,
  onAction,
}: TourCoachProps) {
  const ref = useRef<HTMLElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const ran = useRef(-1);
  const marked = useRef<HTMLElement | null>(null);
  /** The visitor did something outside the coach during this step. */
  const theirs = useRef(false);
  const [pos, setPos] = useState<Spot | null>(null);
  const vp = useSignal(viewport);
  const ids = useId();
  const sizes = { main: copy.stops.length, bonus: copy.bonus.stops.length };
  const stop = stopOf(state, copy);
  const plan = stop ? planStop(stop) : null;
  const progress = progressOf(state, sizes);

  const root = (): ParentNode => ref.current?.closest(".os") ?? document;

  /** Desktop: beside the window, else near the target, else bottom-center
   *  above the strip. Phones: a bottom sheet above the bottom nav; with no
   *  window open it rises above Alba's head, so she is the one talking. */
  const place = () => {
    const el = ref.current;
    if (!el) return;
    const { w: vw, h: vh, small } = viewport.get();
    const keep = (next: Spot | null) =>
      setPos((p) => (sameSpot(p, next) ? p : next));
    const frame = findFrame(root());
    const cat = getAlba()?.cat;
    if (small) {
      if (frame || !cat || cat.y <= 0) return keep(null);
      const head = cat.y - 82 * cat.U;
      return keep({ bottom: Math.round(Math.max(0, vh - head)) });
    }
    const W = el.offsetWidth;
    const H = el.offsetHeight;
    const top0 = 64;
    const floorY = vh - 56 - 12;
    const cx = (x: number) =>
      Math.round(Math.max(16, Math.min(vw - W - 16, x)));
    const cy = (y: number) =>
      Math.round(Math.max(top0, Math.min(floorY - H, y)));
    const set = (left: number, top: number) => keep({ left, top });
    if (frame) {
      const F = frame.getBoundingClientRect();
      if (vw - F.right >= W + 26) return set(cx(F.right + 14), cy(F.top + 48));
      if (F.left >= W + 26) return set(cx(F.left - W - 14), cy(F.top + 48));
      // No room at the sides: a bottom corner of the window. An article
      // keeps its text on the right, so there the coach covers the index.
      return frame.classList.contains("read")
        ? set(cx(F.left + 24), cy(F.bottom - H - 16))
        : set(cx(F.right - W - 24), cy(F.bottom - H - 16));
    }
    let T: { left: number; top: number; width: number; bottom: number } | null =
      plan ? (findTarget(root(), plan)?.getBoundingClientRect() ?? null) : null;
    if (!T && cat) {
      // the offer and the last words: above Alba, as her speech
      const u = cat.U;
      T = {
        left: cat.x - 40 * u,
        width: 80 * u,
        top: cat.y - 90 * u,
        bottom: cat.y,
      };
    }
    let left = cx((vw - W) / 2);
    let top = cy(floorY - H);
    if (T) {
      const mid = T.left + T.width / 2 - W / 2;
      if (T.top - H - 20 >= top0) {
        left = cx(mid);
        top = Math.round(T.top - H - 20);
      } else if (T.bottom + 20 + H <= floorY) {
        left = cx(mid);
        top = Math.round(T.bottom + 20);
      }
    }
    // never on top of Alba: she is the one talking
    if (cat && cat.y > 0) {
      const u = cat.U;
      const head = cat.y - 90 * u;
      const over =
        left < cat.x + 50 * u &&
        left + W > cat.x - 50 * u &&
        top < cat.y &&
        top + H > head;
      if (over && head - H - 12 >= top0) top = Math.round(head - H - 12);
    }
    set(left, top);
  };

  /** Outline what the stop is about (it can appear late: a window). */
  const mark = () => {
    const t = plan ? findTarget(root(), plan) : null;
    if (t === marked.current) return;
    marked.current?.removeAttribute(TARGET);
    marked.current = t;
    t?.setAttribute(TARGET, "");
  };
  /** Focus stays in the coach until the visitor goes elsewhere: a window
   *  the stop opened takes focus as it arrives, the lift can hide what had
   *  it. */
  const focusHome = () => {
    if (theirs.current || ref.current?.contains(document.activeElement)) return;
    primary.current?.focus({ preventScroll: true });
  };
  const refresh = () => {
    mark();
    place();
    focusHome();
  };

  /* the stop's effects: once per step (Strict Mode runs effects twice) */
  useEffect(() => {
    if (ran.current === stepKey) return;
    ran.current = stepKey;
    if (!plan) return;
    runStop(plan);
    const stage = getAlba();
    if (!stage) return;
    const still = reducedMotion.get();
    const wait = plan.floor !== null || plan.close ? 900 : 350;
    setTimeout(() => {
      if (ran.current !== stepKey) return;
      const t = findTarget(root(), plan);
      if (t && !still) {
        const r = t.getBoundingClientRect();
        const { w } = viewport.get();
        const x = Math.max(60, Math.min(w - 60, r.left + r.width / 2));
        stage.lure(x, stage.cat.y - 10, 1800, { hide: true });
      }
      setTimeout(
        () => {
          if (ran.current === stepKey && puff) stage.puff(puff);
        },
        still ? 0 : 1900,
      );
    }, wait);
    // `plan` and `puff` belong to this step; the key is the trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepKey]);

  /* the target's outline, the placement and focus, for this step */
  useEffect(() => {
    theirs.current = false;
    primary.current?.focus({ preventScroll: true });
    const timers = PLACE_AT.map((ms) => setTimeout(refresh, ms));
    const inside = (e: Event) =>
      !!ref.current?.contains(e.target as Node | null);
    const onInput = (e: Event) => {
      if (!inside(e)) theirs.current = true;
    };
    const onFocusIn = (e: FocusEvent) => {
      if (!inside(e)) focusHome();
    };
    addEventListener("pointerdown", onInput, true);
    addEventListener("keydown", onInput, true);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      timers.forEach(clearTimeout);
      removeEventListener("pointerdown", onInput, true);
      removeEventListener("keydown", onInput, true);
      document.removeEventListener("focusin", onFocusIn);
      marked.current?.removeAttribute(TARGET);
      marked.current = null;
    };
    // once per step
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepKey]);

  /* the viewport changed, a window moved or arrived, the lift arrived */
  useEffect(() => {
    place();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vp.w, vp.h, vp.small]);
  useBusEvent("layout", refresh);
  useBusEvent("open", () => setTimeout(refresh, 0));

  /* Esc skips, wherever focus is (inside the dialog it stops there, so an
     open window stays open) */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) onAction("skip");
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onAction]);

  const phase = state.phase;
  const line =
    stop?.line ??
    (phase === "offer"
      ? copy.offer.text
      : phase === "bonusOffer"
        ? copy.bonus.offer
        : copy.done);
  const title = stop?.title ?? copy.label;
  const btn = (
    a: TourAction,
    label: string,
    o: { main?: boolean; disabled?: boolean; cls?: string } = {},
  ) => (
    <button
      type="button"
      ref={o.main ? primary : undefined}
      className={`btn${o.main ? " main" : ""}${o.cls ? ` ${o.cls}` : ""}`}
      disabled={o.disabled}
      onClick={() => onAction(a)}
    >
      {label}
    </button>
  );

  return (
    <section
      ref={ref}
      className={`tour${pos && "top" in pos ? " placed" : ""}`}
      role="dialog"
      aria-modal="false"
      aria-label={copy.label}
      aria-describedby={`${ids}-line`}
      data-quiet=""
      data-phase={phase}
      data-strip={plan?.strip ? "" : undefined}
      style={pos ?? undefined}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        e.preventDefault();
        onAction("skip");
      }}
    >
      <div className="tour-head">
        <PixelIcon name="paw" />
        <h2 className="tour-title">{title}</h2>
        {progress ? (
          <span className="tour-n">{fill(copy.progress, progress)}</span>
        ) : null}
      </div>
      {progress ? (
        <ol className="tour-pips" aria-hidden="true">
          {Array.from({ length: progress.total }, (_, i) => (
            <li key={i} className={i < progress.n ? "on" : undefined} />
          ))}
        </ol>
      ) : null}
      <p id={`${ids}-line`} className="tour-line">
        {line}
      </p>
      <div className="tour-act">
        {phase === "offer" ? (
          <>
            {btn("no", copy.offer.no)}
            {btn("yes", copy.offer.yes, { main: true })}
          </>
        ) : phase === "bonusOffer" ? (
          <>
            {btn("back", copy.back)}
            {btn("no", copy.bonus.no)}
            {btn("yes", copy.bonus.yes, { main: true })}
          </>
        ) : phase === "done" ? (
          btn("next", copy.finish, { main: true })
        ) : (
          <>
            {btn("skip", copy.skip, { cls: "tour-skip" })}
            {btn("back", copy.back, { disabled: !canGoBack(state) })}
            {btn("next", copy.next, { main: true })}
          </>
        )}
      </div>
    </section>
  );
}
