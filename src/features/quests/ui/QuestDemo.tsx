"use client";
/**
 * The slot where a quest's interactive demo goes (P5). It loads the demo
 * for `demo.demoKey` from the registry on demand and renders nothing while
 * there is none (or while it loads).
 */
import { useEffect, useState, type ComponentType } from "react";
import type { QuestDemo as Demo } from "@/content/demo";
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
  return View ? <View demo={demo} /> : null;
}
