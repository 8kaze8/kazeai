import { babel } from "./babel";
import { catapult } from "./catapult";
import { guild } from "./guild";
import { night } from "./night";
import { scrying } from "./scrying";
import { treasury } from "./treasury";
import { workshop } from "./workshop";

export const ADDED_QUESTS = [
  catapult,
  scrying,
  babel,
  night,
  treasury,
  workshop,
  guild,
] as const;

/**
 * The Dungeon, top to bottom (five rows of 12 columns on a desktop; the
 * Sealed Door closes the last row): sort order and room width per quest.
 */
export const DUNGEON: Record<string, { sortOrder: number; roomSpan: number }> =
  {
    forge: { sortOrder: 0, roomSpan: 7 },
    catapult: { sortOrder: 1, roomSpan: 5 },
    dna: { sortOrder: 2, roomSpan: 4 },
    scrying: { sortOrder: 3, roomSpan: 4 },
    babel: { sortOrder: 4, roomSpan: 4 },
    mcp: { sortOrder: 5, roomSpan: 3 },
    watch: { sortOrder: 6, roomSpan: 3 },
    night: { sortOrder: 7, roomSpan: 3 },
    treasury: { sortOrder: 8, roomSpan: 3 },
    workshop: { sortOrder: 9, roomSpan: 5 },
    guild: { sortOrder: 10, roomSpan: 4 },
    leanbot: { sortOrder: 11, roomSpan: 3 },
    mimario: { sortOrder: 12, roomSpan: 3 },
    social: { sortOrder: 13, roomSpan: 3 },
    medi: { sortOrder: 14, roomSpan: 3 },
  };
