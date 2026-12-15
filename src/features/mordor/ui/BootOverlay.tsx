"use client";
/**
 * First load (mordor.js `KOS.mordorBoot`): the walk is the real loading. It
 * is server-rendered so it covers the first paint; once the page's scripts
 * have run (hydration) it walks to 80 %, then to 100 % when fonts are ready
 * (or after 1.5 s) and fades out no earlier than 1350 ms after navigation
 * start. Any pointerdown/keydown/wheel ends it; it is always gone after 4 s.
 * Reduced motion: no walk, removed at once.
 */
import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "@/engine/signals";
import { MordorBar, type MordorHandle } from "./MordorBar";

export interface BootOverlayProps {
  /** Skip entirely (deep links straight into a post, P-BOOT-06). */
  skip?: boolean;
  name?: string;
  label?: string;
}

export function BootOverlay({
  skip = false,
  name = "Loading KazeOS",
  label = "Waking the cat",
}: BootOverlayProps) {
  const bar = useRef<MordorHandle>(null);
  const [state, setState] = useState<"on" | "bye" | "gone">(
    skip ? "gone" : "on",
  );

  useEffect(() => {
    if (skip) return;
    const timers: Array<ReturnType<typeof setTimeout>> = [];
    let gone = false;
    const off = () => {
      if (gone) return;
      gone = true;
      for (const k of ["pointerdown", "keydown", "wheel"] as const)
        removeEventListener(k, off, true);
      setState("bye");
      timers.push(
        setTimeout(() => setState("gone"), reducedMotion.get() ? 0 : 220),
      );
    };
    for (const k of ["pointerdown", "keydown", "wheel"] as const)
      addEventListener(k, off, { capture: true, passive: true });
    // The page's own scripts have loaded and run: that is 80 % of the walk.
    bar.current?.set(0.8);
    const fin = () => {
      if (gone) return;
      if (reducedMotion.get()) return off();
      bar.current?.set(1);
      timers.push(setTimeout(off, Math.max(0, 1350 - performance.now())));
    };
    const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    void Promise.race([
      fonts,
      new Promise((r) => timers.push(setTimeout(r, 1500))),
    ]).then(fin);
    timers.push(setTimeout(off, Math.max(0, 4000 - performance.now())));
    return () => {
      gone = true;
      timers.forEach(clearTimeout);
      for (const k of ["pointerdown", "keydown", "wheel"] as const)
        removeEventListener(k, off, true);
    };
  }, [skip]);

  if (state === "gone") return null;
  return (
    <div className={`md-boot${state === "bye" ? " bye" : ""}`}>
      <MordorBar ref={bar} size="mid" pct={false} name={name} label={label} />
    </div>
  );
}
