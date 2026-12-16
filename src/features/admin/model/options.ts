import { accentSchema } from "@/content/common";
import { DEMO_KEYS } from "@/content/demo";
import { linkKindSchema } from "@/content/link";
import { LOOT_TIERS, LOOT_TRIGGERS } from "@/content/loot";
import { timelineKindSchema } from "@/content/timeline";

/**
 * The pixel icons the site can draw (the prototype's `PIX` family,
 * docs/v2/prototype/kazeos/content.js). The content schema accepts any
 * kebab-case name and the site falls back for unknown ones; the admin only
 * offers names that exist. Keep in step with the site's icon registry.
 */
export const ICON_KEYS = [
  "about",
  "adforge",
  "babel",
  "bowl",
  "catapult",
  "contact",
  "cv",
  "d20",
  "desk",
  "dna",
  "door",
  "flask",
  "folder",
  "forge",
  "guild",
  "laser",
  "leanbot",
  "loot",
  "mcp",
  "medi",
  "mimario",
  "moon",
  "nap",
  "night",
  "paw",
  "quests",
  "scrying",
  "social",
  "terminal",
  "treasury",
  "watch",
  "workshop",
  "x",
  "yarn",
] as const;
export type IconKey = (typeof ICON_KEYS)[number];

export type Option = { value: string; label: string };

const plain = (values: readonly string[]): Option[] =>
  values.map((value) => ({ value, label: value }));

export const OPTIONS = {
  status: [
    { value: "draft", label: "Draft (hidden everywhere)" },
    { value: "published", label: "Published (languages decide)" },
  ] satisfies Option[],
  icon: plain(ICON_KEYS),
  accent: plain(accentSchema.options),
  demoKey: plain(DEMO_KEYS),
  linkKind: plain(linkKindSchema.options),
  lootKind: [
    { value: "result", label: "result (from a quest or the door)" },
    { value: "curio", label: "curio (from a game event)" },
  ] satisfies Option[],
  lootTier: plain(LOOT_TIERS),
  lootTrigger: plain(LOOT_TRIGGERS),
  timelineKind: plain(timelineKindSchema.options),
  postKind: [
    { value: "article", label: "article (a real post)" },
    { value: "sample", label: "sample (placeholder on the pile)" },
  ] satisfies Option[],
} as const;
