"use client";
/**
 * The bottom tool strip (play.js `KOS.strip`, P-LAY-20/21/22): the world
 * meter on the left (desktop), tools on the right, the loot counter live.
 */
import type { ReactNode } from "react";
import type { Block } from "@/content/blocks";
import { useGame } from "@/features/loot/model/game";
import { PixelIcon } from "./PixelIcon";

export function Strip({
  copy,
  world,
  total,
  onFeed,
  onRoll,
  onForge,
  onTerminal,
  onLoot,
  tourLabel,
  onTour,
}: {
  copy: Block<"os.chrome">["strip"];
  world: ReactNode;
  total: number;
  onFeed: () => void;
  onRoll: () => void;
  onForge: (el: Element) => void;
  onTerminal: (el: Element) => void;
  onLoot: () => void;
  /** Alba's tour, again (`tour.restart`). */
  tourLabel: string;
  onTour: () => void;
}) {
  const found = useGame((s) => s.loot.length);
  return (
    <footer className="strip">
      {world}
      <div className="tools" role="toolbar" aria-label={copy.label}>
        <button type="button" onClick={onFeed}>
          <PixelIcon name="bowl" />
          <Label full={copy.feed.full} short={copy.feed.short} />
        </button>
        <button type="button" onClick={onRoll}>
          <PixelIcon name="d20" />
          <Label full={copy.roll.full} short={copy.roll.short} />
        </button>
        <button type="button" onClick={(e) => onForge(e.currentTarget)}>
          <PixelIcon name="adforge" />
          <Label full={copy.forge.full} short={copy.forge.short} />
        </button>
        <button type="button" onClick={(e) => onTerminal(e.currentTarget)}>
          <PixelIcon name="terminal" />
          <Label full={copy.terminal.full} short={copy.terminal.short} />
        </button>
        <button type="button" onClick={onLoot}>
          <PixelIcon name="loot" />
          <span>{copy.loot.full}</span>
          <b>
            {found}/{total}
          </b>
        </button>
        <button type="button" className="tour-btn" onClick={onTour}>
          <PixelIcon name="paw" />
          <span>{tourLabel}</span>
        </button>
      </div>
    </footer>
  );
}

/**
 * Full label on desktop, short on mobile (play.js used `.lg` spans to cut
 * "Feed Alba" → "Feed"; with translated labels the two are stored whole).
 */
function Label({ full, short }: { full: string; short: string }) {
  if (full === short) return <span>{full}</span>;
  return (
    <span>
      <span className="lg">{full}</span>
      <span className="smx">{short}</span>
    </span>
  );
}
