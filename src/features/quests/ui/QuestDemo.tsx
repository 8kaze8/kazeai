"use client";
/**
 * The slot where a quest's interactive demo goes (P5). It loads the demo
 * for `demo.demoKey` from the registry on demand and renders nothing while
 * there is none (or while it loads).
 */
import { useEffect, useRef, useState, type ComponentType } from "react";
import type { QuestDemo as Demo } from "@/content/demo";
import { track } from "@/features/analytics/model/client";
import { DEMOS, type DemoProps } from "../demos/registry";

export function QuestDemo({ demo }: { demo: Demo }) {
  const [View, setView] = useState<ComponentType<DemoProps> | null>(null);
  useEffect(() => {
    const load = DEMOS[demo.demoKey];
    if (!load) return;
    let live = true;
    void load().then((C) => {
      if (live) setView(() => C);
    });
    return () => {
      live = false;
    };
  }, [demo.demoKey]);
  // Counted once per opened page, on the first control really used.
  const used = useRef(false);
  const onUse = (e: { target: EventTarget }) => {
    if (used.current || !(e.target instanceof Element)) return;
    if (
      !e.target.closest("button, input, select, textarea, canvas, [tabindex]")
    )
      return;
    used.current = track("project_demo_used", { demo: demo.demoKey });
  };
  return View ? (
    <div
      style={{ display: "contents" }}
      onClickCapture={onUse}
      onInputCapture={onUse}
    >
      <View demo={demo} />
    </div>
  ) : null;
}
