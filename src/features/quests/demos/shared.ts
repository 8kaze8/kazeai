"use client";
/**
 * Helpers every quest demo shares (quests2.js `anim`, `wait`, and the
 * `el.isConnected` checks, which become a scope here).
 *
 * A route window that is not in front stays in the DOM inside React's
 * `<Activity>`: its state survives but its effects are torn down. A demo's
 * scope therefore ends whenever its tab is hidden, and `onStop` lets the
 * demo reset anything that was mid-flight (a busy flag) so it is usable
 * again when the tab comes back.
 */
import { useEffect, useEffectEvent, useRef, type RefObject } from "react";
import { createScope, type Scope } from "@/engine/lifecycle";
import { onFrame } from "@/engine/scheduler";
import { reducedMotion } from "@/engine/signals";

/** The demo's live scope (null while hidden or unmounted). */
export function useDemoScope(onStop?: () => void): RefObject<Scope | null> {
  const ref = useRef<Scope | null>(null);
  const stop = useEffectEvent(() => onStop?.());
  useEffect(() => {
    const s = createScope();
    ref.current = s;
    return () => {
      s.destroy();
      if (ref.current === s) ref.current = null;
      stop();
    };
  }, []);
  return ref;
}

/**
 * `anim(el, ms, f, end)`: calls `f(p)` every frame with p rising 0 → 1 over
 * `ms`, then `end()`. Under reduced motion it jumps straight to p = 1.
 * Runs on the shared scheduler; stops when the scope ends. Returns cancel.
 */
export function anim(
  scope: Scope,
  ms: number,
  f: (p: number) => void,
  end?: () => void,
): () => void {
  const t0 = performance.now();
  let off: (() => void) | null = null;
  const cancel = () => {
    off?.();
    off = null;
  };
  off = onFrame((_dt, now) => {
    const p = reducedMotion.get()
      ? 1
      : Math.max(0, Math.min(1, (now - t0) / ms));
    f(p);
    if (p >= 1) {
      cancel();
      end?.();
    }
  });
  scope.add(cancel);
  return cancel;
}

/** `wait(ms)`: resolves true after `ms` (at most 60 ms under reduced
 *  motion), or false as soon as the scope ends. */
export function wait(scope: Scope, ms: number): Promise<boolean> {
  return new Promise((resolve) => {
    if (scope.destroyed) return resolve(false);
    scope.timeout(
      () => resolve(true),
      reducedMotion.get() ? Math.min(ms, 60) : ms,
    );
    scope.add(() => resolve(false));
  });
}

/** A canvas 2D context, or null (never asserts). */
export function ctxOf(
  c: HTMLCanvasElement | null | undefined,
): CanvasRenderingContext2D | null {
  return c?.getContext("2d") ?? null;
}
