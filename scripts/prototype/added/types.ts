/**
 * Quests added after the prototype froze (the December 2026 content round,
 * facts from the resume and the company's "site content" sheet of
 * 2026-12-16). Each file holds one quest in both languages, its demo copy
 * and the loot it grants. English here is final: there is no prototype
 * text to verify it against.
 */
import type { DemoContent, DemoKey } from "@/content/demo";
import type { LootTier } from "@/content/loot";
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
