"use client";
/**
 * "Wake the world" (play.js `KOS.world`, P-WORLD-01/02/05/06): five pips,
 * the level name (a live status), "Wake the whole world" and the calm
 * toggle. Rendered twice (tool strip on desktop, Desk hero on mobile) and
 * shown by CSS, so the server render is already right for both.
 */
import { useId, useRef } from "react";
import type { Block } from "@/content/blocks";
import type { ShellUiCopy } from "@/features/os/model/copy";
import { useGame } from "@/features/loot/model/game";
import type { WorldMeter as Meter } from "@/features/loot/model/worldMeter";

export function WorldMeter({
  copy,
  hints,
  meter,
  className,
}: {
  copy: Block<"world.levels">;
  /** "World:" and what the two buttons do (E-04). */
  hints: ShellUiCopy["world"];
  meter: () => Meter | null;
  className?: string;
}) {
  const level = useGame((s) => s.world);
  const calm = useGame((s) => s.calm);
  const calmBtn = useRef<HTMLButtonElement>(null);
  const id = useId();
  return (
    <div className={className ? `world ${className}` : "world"} data-quiet="">
      <span className="w-label">{hints.label}</span>
      <span className="pips" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <i key={i} className={i < level ? "on" : undefined} />
        ))}
      </span>
      <span className="st" role="status">
        {copy.names[level]}
      </span>
      <button
        type="button"
        hidden={level === 5}
        title={hints.openAllHint}
        aria-describedby={`${id}-open`}
        onClick={() => {
          meter()?.wakeAll();
          calmBtn.current?.focus({ preventScroll: true });
        }}
      >
        {copy.openAll}
      </button>
      <button
        type="button"
        ref={calmBtn}
        aria-pressed={calm}
        title={hints.calmHint}
        aria-describedby={`${id}-calm`}
        onClick={() => meter()?.toggleCalm()}
      >
        {calm ? copy.wake : copy.calm}
      </button>
      <span id={`${id}-open`} hidden>
        {hints.openAllHint}
      </span>
      <span id={`${id}-calm`} hidden>
        {hints.calmHint}
      </span>
    </div>
  );
}
