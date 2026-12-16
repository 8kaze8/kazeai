"use client";
/**
 * "Wake the world" (play.js `KOS.world`, P-WORLD-01/02/05/06): five pips,
 * the level name (a live status), "Open the whole world" and the calm
 * toggle. Rendered twice (tool strip on desktop, Desk hero on mobile) and
 * shown by CSS, so the server render is already right for both.
 */
import { useRef } from "react";
import type { Block } from "@/content/blocks";
import { useGame } from "@/features/loot/model/game";
import type { WorldMeter as Meter } from "@/features/loot/model/worldMeter";

export function WorldMeter({
  copy,
  meter,
  className,
}: {
  copy: Block<"world.levels">;
  meter: () => Meter | null;
  className?: string;
}) {
  const level = useGame((s) => s.world);
  const calm = useGame((s) => s.calm);
  const calmBtn = useRef<HTMLButtonElement>(null);
  return (
    <div className={className ? `world ${className}` : "world"} data-quiet="">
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
        onClick={() => meter()?.toggleCalm()}
      >
        {calm ? copy.wake : copy.calm}
      </button>
    </div>
  );
}
