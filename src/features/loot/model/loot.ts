/**
 * Granting loot. The catalog (names, tiers, values) is content and comes
 * from the data layer; this module only knows which trigger unlocks which
 * keys and how a grant is announced (`loot` bus event → toast, counter).
 */
import type { AppBus } from "@/features/os/model/bus";
import { useGame } from "./game";

/** Minimal catalog entry: `quest` is the trigger (quest id or curio key). */
export interface LootRef {
  id: string;
  quest: string;
}

/** Prototype curio triggers (play.js / lab.js `KOS.loot.push`). */
export const CURIO_TRIGGERS: readonly LootRef[] = [
  { id: "c1", quest: "fed" },
  { id: "c2", quest: "made" },
  { id: "c3", quest: "nat20" },
  { id: "c4", quest: "nat1" },
  { id: "c5", quest: "hacker" },
  { id: "c6", quest: "rootbadge" },
  { id: "c7", quest: "love" },
  { id: "c8", quest: "scholar" },
];

/** Keys unlocked by a trigger (`KOS.grant(id)` filter). */
export function keysFor(
  trigger: string,
  catalog: readonly LootRef[],
): string[] {
  return catalog.filter((l) => l.quest === trigger).map((l) => l.id);
}

/** Grants every key of `trigger` not owned yet; emits `loot` if any. */
export function grantTrigger(
  bus: AppBus,
  trigger: string,
  catalog: readonly LootRef[] = CURIO_TRIGGERS,
): string[] {
  const fresh = useGame.getState().grant(keysFor(trigger, catalog));
  if (fresh.length) bus.emit("loot", { keys: fresh });
  return fresh;
}
