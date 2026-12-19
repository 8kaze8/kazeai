import type { z } from "zod";
import { adforgeCopySchema } from "./adforge";
import { agentSchema } from "./agent";
import {
  albaLinesSchema,
  bootLinesSchema,
  diceCritsSchema,
  diceNotesSchema,
  lootCopySchema,
  mordorQuipsSchema,
} from "./play";
import {
  albaFileSchema,
  notFoundSchema,
  osChromeSchema,
  questsShellSchema,
  roofCasperSchema,
  roofSignSchema,
  roofWallSchema,
  statusLinesSchema,
  worldLevelsSchema,
} from "./shell";
import { labCopySchema, loveSchema } from "./stories";
import { tourSchema } from "./tour";
import {
  terminalCatLinesSchema,
  terminalChipsSchema,
  terminalCvSchema,
  terminalFortunesSchema,
  terminalHackkazeSchema,
  terminalHelpSchema,
  terminalNeofetchSchema,
  terminalOutputsSchema,
  terminalShowsSchema,
} from "./terminal";
import {
  friendDoorSchema,
  viewAboutSchema,
  viewArchivesSchema,
  viewContactSchema,
  viewCvSchema,
} from "./views";

/**
 * Every `content_blocks.key` and the shape of its `data`. Adding a block =
 * one schema + one entry here + its rows in every locale.
 */
export const blockSchemas = {
  "os.chrome": osChromeSchema,
  "roof.sign": roofSignSchema,
  "roof.wall": roofWallSchema,
  "roof.casper": roofCasperSchema,
  "status.lines": statusLinesSchema,
  "world.levels": worldLevelsSchema,
  "quests.shell": questsShellSchema,
  notFound: notFoundSchema,
  albaFile: albaFileSchema,
  "alba.lines": albaLinesSchema,
  "dice.notes": diceNotesSchema,
  "dice.crits": diceCritsSchema,
  "boot.lines": bootLinesSchema,
  "mordor.quips": mordorQuipsSchema,
  "loot.copy": lootCopySchema,
  "view.about": viewAboutSchema,
  "view.archives": viewArchivesSchema,
  "view.cv": viewCvSchema,
  "view.contact": viewContactSchema,
  friendDoor: friendDoorSchema,
  "adforge.copy": adforgeCopySchema,
  "terminal.help": terminalHelpSchema,
  "terminal.chips": terminalChipsSchema,
  "terminal.outputs": terminalOutputsSchema,
  "terminal.cv": terminalCvSchema,
  "terminal.neofetch": terminalNeofetchSchema,
  "terminal.fortunes": terminalFortunesSchema,
  "terminal.catLines": terminalCatLinesSchema,
  "terminal.shows": terminalShowsSchema,
  "terminal.hackkaze": terminalHackkazeSchema,
  love: loveSchema,
  "lab.copy": labCopySchema,
  agent: agentSchema,
  tour: tourSchema,
} as const;

export type BlockKey = keyof typeof blockSchemas;
export type Block<K extends BlockKey> = z.infer<(typeof blockSchemas)[K]>;

export const BLOCK_KEYS = Object.keys(blockSchemas) as BlockKey[];

export function isBlockKey(value: unknown): value is BlockKey {
  return typeof value === "string" && Object.hasOwn(blockSchemas, value);
}

/** Validates `data` against the schema registered for `key`. */
export function parseBlock<K extends BlockKey>(
  key: K,
  data: unknown,
): Block<K> {
  return blockSchemas[key].parse(data) as Block<K>;
}

export * from "./adforge";
export * from "./play";
export * from "./shell";
export * from "./stories";
export * from "./terminal";
export * from "./views";
