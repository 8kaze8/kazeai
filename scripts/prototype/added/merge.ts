/**
 * Puts the added quests (and their loot) into the seed bundle and lays out
 * the Dungeon. Runs after the prototype's English, the edits and the
 * Turkish are merged.
 */
import { PUBLISHED_AT } from "../en";
import { ADDED_QUESTS, DUNGEON } from "./index";
import { CASPER_CURIOS } from "./casper";
import { ADDED_CURIOS } from "./shout";

type Row = { key: string } & Record<string, unknown>;

const pub = { publishedAt: PUBLISHED_AT };

/** Result loot first, in Dungeon order, then the door, then the curios
 *  (the prototype's, then the added ones). */
const LOOT_ORDER = [
  "l1",
  "l5",
  "l11",
  "l2",
  "l12",
  "l13",
  "l3",
  "l4",
  "l14",
  "l15",
  "l16",
  "l17",
  "l6",
  "l7",
  "l8",
  "l9",
  "l10",
];

export function withAddedQuests<Q extends Row>(quests: Q[]): Q[] {
  const added = ADDED_QUESTS.map((q) => ({
    ...q.base,
    status: "published",
    isSecret: false,
    sortOrder: 0,
    roomSpan: 3,
    translations: { en: { ...q.en, ...pub }, tr: { ...q.tr, ...pub } },
  })) as unknown as Q[];
  const all = [...quests, ...added];
  for (const q of all) {
    const at = DUNGEON[q.key];
    if (!at) throw new Error(`DUNGEON: no place for quest ${q.key}`);
    Object.assign(q, at);
  }
  return all.sort((a, b) => (a.sortOrder as number) - (b.sortOrder as number));
}

export function withAddedLoot<L extends Row>(loot: L[]): L[] {
  const added = ADDED_QUESTS.flatMap((q) =>
    q.loot.map((l) => ({
      key: l.key,
      status: "published",
      sortOrder: 0,
      kind: "result",
      tier: l.tier,
      trigger: "quest",
      questKey: q.base.key,
      icon: l.icon,
      translations: {
        en: { ...l.en, how: null, ...pub },
        tr: { ...l.tr, how: null, ...pub },
      },
    })),
  ) as unknown as L[];
  // after the prototype's curios (their sort orders are lower)
  const curios = [...ADDED_CURIOS, ...CASPER_CURIOS].map((c, i) => ({
    key: c.key,
    status: "published",
    sortOrder: 1000 + i,
    kind: "curio",
    tier: c.tier,
    trigger: c.trigger,
    questKey: null,
    icon: c.icon,
    translations: { en: { ...c.en, ...pub }, tr: { ...c.tr, ...pub } },
  })) as unknown as L[];
  const all = [...loot, ...added, ...curios];
  const results = all.filter((l) => LOOT_ORDER.includes(l.key));
  const rest = all.filter((l) => !LOOT_ORDER.includes(l.key));
  if (results.length !== LOOT_ORDER.length)
    throw new Error("LOOT_ORDER does not match the result loot");
  results.sort((a, b) => LOOT_ORDER.indexOf(a.key) - LOOT_ORDER.indexOf(b.key));
  rest.sort((a, b) => (a.sortOrder as number) - (b.sortOrder as number));
  return [...results, ...rest].map((l, i) => ({ ...l, sortOrder: i }));
}
