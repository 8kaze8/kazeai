/**
 * The reading window's watcher (lab.js `mount` for posts): which chapter
 * is current, which chapters were really seen, how much is left, and the
 * walker on the reading road. Framework-free; the React view gets the
 * results through callbacks and draws them.
 *
 * - current chapter: the last one whose top is above 35 % of the pane (the
 *   last one once the pane is scrolled to the bottom);
 * - seen: a chapter counts after it was in view (60 px insets) on two
 *   checks 450 ms apart, only while the tab is visible (P-POST-08);
 * - the road follows the text (rules in model/reading.ts `roadStep`).
 */
import { createScope, type Engine } from "@/engine/lifecycle";
import {
  minutesLeft,
  readProgress,
  roadStep,
  type RoadLabel,
} from "../model/reading";

export interface Road {
  readonly arrived: boolean;
  set(p: number, label?: string): unknown;
  fly(p: number, label?: string): unknown;
}

export interface ReaderOptions {
  prose: HTMLElement;
  /** The post's reading time. */
  minutes: number;
  road: () => Road | null;
  roadText: (l: RoadLabel) => string;
  onCurrent(id: string): void;
  onSeen(ids: string[]): void;
  /** Minutes left; `end` once the bottom of the text is in view. */
  onLeft(minutes: number, end: boolean): void;
  /** How far down the text the reader is, 0 to 1. */
  onProgress?(d: number): void;
  /** Every chapter seen and the end reached: the ring drops. */
  onDone(): void;
  /** Header offset when jumping to a chapter (lab.js: 56, 100 ≤ 1000px; 64 on phones). */
  offset?: () => number;
}

export interface Reader extends Engine {
  goTo(id: string): void;
}

const CHECK_MS = 450;
const INSET = 60;

export function createReader(pane: HTMLElement, o: ReaderOptions): Reader {
  const scope = createScope();
  const sections = [
    ...o.prose.querySelectorAll<HTMLElement>("section[data-sec]"),
  ];
  const idOf = (s: HTMLElement) => s.dataset.sec ?? "";
  const seen = new Set<string>();
  const inView = new Set<HTMLElement>();
  let current = "";
  let far = 0;
  let done = false;
  let left = -1;
  let atEnd = false;

  const walk = (d: number, top: number) => {
    const road = o.road();
    if (!road || road.arrived || done) return;
    const missed = sections.some(
      (s) =>
        !seen.has(idOf(s)) && s.getBoundingClientRect().bottom < top + INSET,
    );
    const step = roadStep({
      progress: d,
      minutes: o.minutes,
      allSeen: seen.size === sections.length,
      missed,
      far,
    });
    if (step.kind === "done") {
      done = true;
      o.onDone();
      return;
    }
    far = step.far;
    const label = o.roadText(step.label);
    if (step.fly) road.fly(step.x, label);
    else road.set(step.x, label);
  };

  const tick = () => {
    const H = pane.clientHeight;
    if (!H) return;
    const top = pane.getBoundingClientRect().top;
    let c = "";
    for (const s of sections) {
      if (s.getBoundingClientRect().top - top < H * 0.35) c = idOf(s);
    }
    const last = sections.at(-1);
    if (last && pane.scrollTop + H > pane.scrollHeight - 4) c = idOf(last);
    if (c !== current) {
      current = c;
      o.onCurrent(c);
    }
    const d = readProgress({
      scrollTop: pane.scrollTop,
      height: H,
      proseTop: o.prose.getBoundingClientRect().top - top + pane.scrollTop,
      proseHeight: o.prose.offsetHeight,
    });
    o.onProgress?.(d);
    const m = minutesLeft(o.minutes, d);
    if (m !== left || d >= 1 !== atEnd) {
      left = m;
      atEnd = d >= 1;
      o.onLeft(m, atEnd);
    }
    walk(d, top);
  };

  const check = () => {
    if (!pane.isConnected || !pane.clientHeight || document.hidden) return;
    const r = pane.getBoundingClientRect();
    const n = seen.size;
    for (const s of sections) {
      const id = idOf(s);
      if (seen.has(id)) continue;
      const b = s.getBoundingClientRect();
      if (b.top < r.bottom - INSET && b.bottom > r.top + INSET) {
        if (inView.has(s)) seen.add(id);
        inView.add(s);
      } else inView.delete(s);
    }
    if (seen.size !== n) {
      o.onSeen([...seen]);
      tick();
    }
  };

  scope.listen(pane, "scroll", tick, { passive: true });
  scope.interval(check, CHECK_MS);
  scope.timeout(tick, 0);

  return {
    goTo(id) {
      const s = sections.find((x) => idOf(x) === id);
      if (!s) return;
      const off =
        o.offset?.() ??
        (innerWidth <= 760 ? 64 : innerWidth <= 1000 ? 100 : 56);
      pane.scrollTop +=
        s.getBoundingClientRect().top - pane.getBoundingClientRect().top - off;
      s.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    },
    destroy: () => scope.destroy(),
  };
}
