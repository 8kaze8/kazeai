"use client";
/**
 * The Creative Factory's demo (quests2.js `V.forge`, P-QF-02…14): the
 * pipeline, the library, before/after, fatigue and the platforms. The lead,
 * the facts and the related buttons are rendered by the quest page.
 */
import type { DemoContent } from "@/content/demo";
import { useShell } from "@/features/os/ui/shell-context";
import type { DemoProps } from "../registry";
import { Pipeline } from "./Pipeline";
import { BeforeAfter, Fatigue, Library, Platforms } from "./Toys";

export function ForgeDemo({ demo }: DemoProps) {
  if (demo.demoKey !== "forge") return null;
  return <Forge content={demo.content} />;
}

function Forge({ content }: { content: DemoContent<"forge"> }) {
  const vocab = useShell().copy.adforge;
  return (
    <>
      <Pipeline c={content.pipeline} vocab={vocab} />
      <Library c={content.library} vocab={vocab} />
      <BeforeAfter c={content.beforeAfter} />
      <Fatigue c={content.fatigue} />
      <Platforms c={content.platforms} vocab={vocab} />
    </>
  );
}
