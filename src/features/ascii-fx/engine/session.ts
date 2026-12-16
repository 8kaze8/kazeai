/**
 * One thing at a time owns the terminal; any key gives it back
 * (ascii.js `KOS.session`). A session is a full-pane `<section class="show">`
 * with an optional footer button. It ends on any non-modifier key or a tap
 * (after 250 ms), when a window opens or closes, or on a kernel panic.
 * `wait(ms)` rejects with `STOP` once it has ended, so long sequences unwind.
 */
import type { AppBus } from "@/features/os/model/bus";

/** Rejection value of `Session.wait` after the session ended. */
export const STOP: unique symbol = Symbol("stop");
export const isStop = (e: unknown): e is typeof STOP => e === STOP;

/** Why a session ended. */
export type StopReason = "end" | "key" | "tap" | "away";

export interface SessionResult {
  by: StopReason;
  secs: number;
}

export interface Session {
  el: HTMLElement;
  stop(by: StopReason): void;
  done: Promise<SessionResult>;
  readonly over: boolean;
  /** Resolves after `ms` (0 under reduced motion), or rejects with STOP. */
  wait(ms: number): Promise<void>;
}

export interface SessionOptions {
  cls?: string;
  label: string;
  /** Footer hint; empty = no footer (the wide train). */
  foot?: string;
  bus: AppBus;
  /** Reduced motion: waits resolve at once. */
  still: () => boolean;
}

const MODIFIERS = ["Shift", "Control", "Alt", "Meta", "AltGraph", "CapsLock"];

let live: Session | null = null;

/** The running session, if any. */
export const liveSession = () => live;

export function createSession(host: HTMLElement, o: SessionOptions): Session {
  const el = document.createElement("section");
  el.className = `show ${o.cls ?? ""}`.trim();
  const foot = o.foot ?? "";
  if (foot) {
    const b = document.createElement("button");
    b.className = "show-stop";
    b.tabIndex = -1;
    const label = document.createElement("b");
    label.textContent = o.label;
    const hint = document.createElement("span");
    hint.textContent = foot;
    b.append(label, hint);
    el.append(b);
  }
  host.append(el);
  let over = false;
  let res: (r: SessionResult) => void = () => {};
  const done = new Promise<SessionResult>((r) => (res = r));
  const t0 = performance.now();
  const waits = new Set<{
    id: ReturnType<typeof setTimeout>;
    no: (e: unknown) => void;
  }>();
  const offs: Array<() => void> = [];

  const stop = (by: StopReason) => {
    if (over) return;
    over = true;
    if (live === session) live = null;
    removeEventListener("keydown", key, true);
    removeEventListener("pointerdown", tap, true);
    offs.forEach((f) => f());
    el.remove();
    waits.forEach((w) => {
      clearTimeout(w.id);
      w.no(STOP);
    });
    waits.clear();
    res({ by, secs: (performance.now() - t0) / 1000 });
  };
  const key = (e: KeyboardEvent) => {
    if (MODIFIERS.includes(e.key) || e.metaKey) return;
    const t = e.target;
    if (t instanceof Element && t.closest(".panic")) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat || performance.now() - t0 < 250) return;
    stop("key");
  };
  const tap = () => {
    if (performance.now() - t0 > 250) stop("tap");
  };
  addEventListener("keydown", key, true);
  addEventListener("pointerdown", tap, true);
  /* opening or closing a window, or a panic, ends it */
  for (const n of ["open", "close", "panic"] as const)
    offs.push(o.bus.on(n, () => stop("away")));

  const session: Session = {
    el,
    stop,
    done,
    get over() {
      return over || !el.isConnected;
    },
    wait: (ms) =>
      new Promise<void>((ok, no) => {
        if (over) {
          no(STOP);
          return;
        }
        const w = {
          no,
          id: setTimeout(
            () => {
              waits.delete(w);
              ok();
            },
            o.still() ? 0 : ms,
          ),
        };
        waits.add(w);
      }),
  };
  live = session;
  return session;
}
