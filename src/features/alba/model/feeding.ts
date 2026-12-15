/**
 * The feeding flow end to end (play.js `KOS.feed` / `KOS.onFed`):
 * fill the bowl → "Alba heard that." → she walks over and eats → loot
 * (Licked-Clean Bowl) → a feeding line puffs above her 0.5 s later and goes
 * to the status line as `Alba: “…”` → `fed` (world bump).
 */
import { createScope, type Engine } from "@/engine/lifecycle";
import type { AppBus } from "@/features/os/model/bus";
import { useGame } from "@/features/loot/model/game";
import { grantTrigger, type LootRef } from "@/features/loot/model/loot";
import type { AlbaStage } from "../engine/stage";

export interface FeedingCopy {
  /** Status line when the bowl is filled. */
  heard: string;
  /** Feeding lines, said in order. */
  lines: readonly string[];
  /** Status template; `{line}` is replaced. */
  said: string;
}

/** Prototype copy (play.js). Real copy: data layer `alba.lines`. */
export const PROTOTYPE_FEEDING: FeedingCopy = {
  heard: "Alba heard that.",
  lines: [
    "Acceptable.",
    "Same time in five minutes.",
    "This was breakfast. Second breakfast is next.",
    "You may continue hiring him.",
    "Four stars. The portions are small.",
  ],
  said: "Alba: “{line}”",
};

export interface Feeding extends Engine {
  /** Strip "Feed Alba", the bowl, terminal `feed alba`, Loot card. */
  feed(): boolean;
}

export function createFeeding(o: {
  bus: AppBus;
  stage: AlbaStage;
  copy?: FeedingCopy;
  catalog?: readonly LootRef[];
}): Feeding {
  const scope = createScope();
  const copy = o.copy ?? PROTOTYPE_FEEDING;
  scope.add(
    o.bus.on("cat", ({ name }) => {
      if (name !== "fed") return;
      grantTrigger(o.bus, "fed", o.catalog);
      const i = useGame.getState().eat();
      const line = copy.lines[i % copy.lines.length] ?? "";
      const c = o.stage.cat;
      scope.timeout(() => o.stage.fx(line, c.x - 60, c.y - 108 * c.U), 500);
      o.bus.emit("say", { text: copy.said.replace("{line}", line) });
      o.bus.emit("fed", { line });
    }),
  );
  return {
    feed() {
      const ok = o.stage.feed();
      if (ok) o.bus.emit("say", { text: copy.heard });
      return ok;
    },
    destroy: () => scope.destroy(),
  };
}
