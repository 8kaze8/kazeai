/**
 * Quests added after the prototype froze (the December 2026 content round,
 * facts from the resume and the company's "site content" sheet of
 * 2026-12-16). Each file holds one quest in both languages, its demo copy
 * and the loot it grants. English here is final: there is no prototype
 * text to verify it against.
 */
import type { BlockKey } from "@/content/blocks";
import type { DemoContent, DemoKey } from "@/content/demo";
import type { LootTier, LootTrigger } from "@/content/loot";
import type { QuestBase, QuestTranslationFields } from "@/content/quest";

export type AddedQuestTr<K extends DemoKey> = Omit<
  QuestTranslationFields,
  "publishedAt"
> & { demoContent: DemoContent<K> };

export interface AddedLoot {
  key: string;
  tier: LootTier;
  icon: string;
  en: { name: string; value: string };
  tr: { name: string; value: string };
}

export interface AddedQuest<K extends Exclude<DemoKey, "none">> {
  base: Omit<
    QuestBase,
    "demoKey" | "status" | "isSecret" | "sortOrder" | "roomSpan"
  > & {
    demoKey: K;
  };
  en: AddedQuestTr<K>;
  tr: AddedQuestTr<K>;
  loot: AddedLoot[];
}

/** Blocks that exist only in added/ (not in the prototype). */
export type AddedBlockKey = "roof.wall" | "roof.casper";
/** The blocks the prototype's English (en.ts) and tr.ts provide. */
export type PrototypeBlockKey = Exclude<BlockKey, AddedBlockKey>;

/** A curio added after the prototype (after c1…c8), granted by `trigger`. */
export type AddedCurio<T extends LootTrigger> = Omit<AddedLoot, "en" | "tr"> & {
  trigger: T;
  en: AddedLoot["en"] & { how: string };
  tr: AddedLoot["tr"] & { how: string };
};
