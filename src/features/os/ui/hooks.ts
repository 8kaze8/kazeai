"use client";
/**
 * React bridge for framework-free engines.
 *
 * - `useEngine`: creates an engine on the host element after mount and
 *   destroys it on unmount (Strict Mode safe: the double mount creates and
 *   destroys a first instance, then creates the real one).
 * - `useSignal`: reads a `Signal` through useSyncExternalStore.
 * - `useBusEvent`: subscribes to the app bus with an always-fresh handler.
 */
import {
  useEffect,
  useEffectEvent,
  useRef,
  useSyncExternalStore,
  type DependencyList,
  type RefObject,
} from "react";
import type { Engine } from "@/engine/lifecycle";
import type { Signal } from "@/engine/signals";
import type { Bus } from "@/engine/bus";
import { bus as appBus, type AppEvents } from "../model/bus";

export interface EngineHandle<H extends HTMLElement, E extends Engine> {
  /** Attach to the host element. */
  hostRef: RefObject<H | null>;
  /** The live engine (null before mount / after unmount). Read in effects
   *  and event handlers only, never during render. */
  engineRef: RefObject<E | null>;
}

export function useEngine<H extends HTMLElement, O, E extends Engine>(
  factory: (host: H, opts: O) => E,
  opts: O,
  deps: DependencyList = [],
): EngineHandle<H, E> {
  const hostRef = useRef<H | null>(null);
  const engineRef = useRef<E | null>(null);
  const create = useEffectEvent((host: H) => factory(host, opts));
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const engine = create(host);
    engineRef.current = engine;
    return () => {
      engine.destroy();
      if (engineRef.current === engine) engineRef.current = null;
    };
    // `deps` is the caller's remount key; factory/opts are read fresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { hostRef, engineRef };
}

export function useSignal<T>(signal: Signal<T>): T {
  return useSyncExternalStore(
    signal.subscribe,
    signal.get,
    () => signal.serverValue,
  );
}

export function useBusEvent<K extends keyof AppEvents>(
  key: K,
  handler: (payload: AppEvents[K]) => void,
  bus: Bus<AppEvents> = appBus,
): void {
  const onEvent = useEffectEvent(handler);
  useEffect(() => bus.on(key, (p) => onEvent(p)), [bus, key]);
}
