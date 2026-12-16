"use client";
/**
 * The Lab floor's "found" line, and the hook that brings the floor to life:
 * the filters and the shelf wall (engine/lab.ts) are fetched the first time
 * the camera reaches the Lab (or at once on a Lab URL), never on the Desk's
 * first load. A filter clicked while the engine is still on its way is
 * replayed once it is there; `data-live` marks the floor as ready.
 */
import { useEffect, useRef } from "react";
import type { Engine } from "@/engine/lifecycle";
import { bus } from "@/features/os/model/bus";

export function LabLive({ all, some }: { all: string; some: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const root = ref.current?.closest<HTMLElement>(".rl-lab");
    if (!root) return;
    let engine: Engine | null = null;
    let gone = false;
    let off: () => void = () => {};
    const early: Element[] = [];
    const remember = (e: MouseEvent) => {
      const t = e.target instanceof Element ? e.target : null;
      const b = t?.closest("[data-cat],[data-tag]");
      if (b) early.push(b);
    };
    root.addEventListener("click", remember);
    const start = () => {
      off();
      import("../engine/lab").then(({ createLab }) => {
        if (gone || engine) return;
        const wall = root.parentElement?.querySelector<HTMLCanvasElement>(
          ":scope > canvas.rl-wall",
        );
        engine = createLab(root, { wall: wall ?? null, all, some, bus });
        root.removeEventListener("click", remember);
        for (const b of early.splice(0)) {
          b.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        }
        root.dataset.live = "";
      }, reportError);
    };
    if (root.closest(".os")?.getAttribute("data-scene") === "3") start();
    else off = bus.on("floor", ({ floor }) => floor === 3 && start());
    return () => {
      gone = true;
      off();
      root.removeEventListener("click", remember);
      engine?.destroy();
      delete root.dataset.live;
    };
  }, [all, some]);
  return (
    <p className="found" role="status" ref={ref}>
      {all}
    </p>
  );
}
