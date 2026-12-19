/**
 * The command list (terminal.js `CMD`, `ALIAS`, `KNOWN`, `SHOWS`).
 * Behaviour is code: names, categories, arguments and secrets live here.
 * Descriptions and argument hints are copy (`terminal.help`).
 */
import type { TerminalCommand } from "@/content/blocks/terminal";

export type CommandCategory = "core" | "art" | "play" | "secrets";
export const CATEGORIES: readonly CommandCategory[] = [
  "core",
  "art",
  "play",
  "secrets",
];

/**
 * Commands added after the prototype; their copy lives with their feature
 * (`fusrodah`: the `roof.wall` block; `casper`: `roof.casper`; `agent`:
 * the `agent` block; `tour`: the `tour` block), not in `terminal.help`.
 */
export type AddedCommand = "fusrodah" | "casper" | "agent" | "tour";
export type CommandName = TerminalCommand | AddedCommand;

export interface CommandDef {
  cat: CommandCategory;
  name: CommandName;
  /** Takes an argument (the hint comes from the data). */
  ask?: boolean;
  /** The argument is optional (runs without one). */
  opt?: boolean;
  /** What actually runs when chosen (lolcat runs a pipe). */
  run?: string;
  /** Unlisted until the loot with this trigger is found. */
  hide?: string;
}

const C = (
  cat: CommandCategory,
  name: CommandName,
  o: Omit<CommandDef, "cat" | "name"> = {},
): CommandDef => ({ cat, name, ...o });

/** In prototype order; `lab` sits after `quests` (posts.js present). */
export const COMMANDS: readonly CommandDef[] = [
  C("core", "help"),
  C("core", "whoami"),
  C("core", "about"),
  C("core", "ls"),
  C("core", "quests"),
  C("core", "lab"),
  C("core", "open", { ask: true }),
  C("core", "cv"),
  C("core", "contact"),
  C("core", "agent"),
  C("core", "tour"),
  C("core", "loot"),
  C("core", "date"),
  C("core", "echo", { ask: true }),
  C("core", "clear"),
  C("core", "exit"),
  C("art", "neofetch"),
  C("art", "albasay", { ask: true, opt: true }),
  C("art", "figlet", { ask: true }),
  C("art", "lolcat", { run: "figlet kazeos | lolcat" }),
  C("art", "fortune"),
  C("art", "donut"),
  C("art", "matrix"),
  C("art", "fire"),
  C("art", "pipes"),
  C("art", "aquarium"),
  C("art", "nyan"),
  C("art", "walk", { ask: true, opt: true }),
  C("art", "sl"),
  C("play", "feed alba"),
  C("play", "pet alba"),
  C("play", "roll d20"),
  C("play", "forge"),
  C("play", "laser"),
  C("play", "yarn"),
  C("play", "nap"),
  C("play", "wake"),
  C("play", "calm"),
  // P-DEC-14: a dear friend (listed, not a secret)
  C("play", "casper"),
  C("secrets", "sudo"),
  C("secrets", "rm -rf /"),
  C("secrets", "vim"),
  C("secrets", "love", { hide: "love" }),
  C("secrets", "hackkaze", { hide: "rootbadge" }),
  C("secrets", "speak friend", { hide: "friend" }),
  // P-DEC-11: the Word Wall's shout, unlisted until Alba has shouted once
  C("secrets", "fusrodah", { hide: "shout" }),
];

/** Other spellings (terminal.js `ALIAS`). */
export const ALIAS: Readonly<Record<string, string>> = {
  cmatrix: "matrix",
  mordor: "walk",
  cowsay: "albasay",
  hack: "hackkaze",
  adforge: "forge",
  "?": "help",
  inventory: "loot",
  ":q": "exit",
  quit: "exit",
  emacs: "vim",
  lls: "sl",
  lsl: "sl",
  sls: "sl",
  l: "sl",
  s: "sl",
  man: "help",
  dearfriend: "casper",
};

/** Shows: they take over the pane (and can be piped into lolcat). */
export const SHOWS = [
  "donut",
  "fire",
  "pipes",
  "matrix",
  "aquarium",
  "nyan",
  "sl",
] as const;
export type Show = (typeof SHOWS)[number];
export const isShowCommand = (n: string): n is Show =>
  (SHOWS as readonly string[]).includes(n);

/** The commands for this page: `lab` only when the Lab has posts. */
export function commandList(hasPosts: boolean): CommandDef[] {
  return COMMANDS.filter((c) => c.name !== "lab" || hasPosts);
}

/** Every first word the shell knows (highlighting, pipe errors). */
export function knownWords(cmds: readonly CommandDef[]): Set<string> {
  return new Set([
    ...cmds.map((c) => c.name.split(" ")[0] ?? c.name),
    ...Object.keys(ALIAS),
    "cat",
    "cd",
    "mellon",
    "alba",
    "q",
    "fus",
    "dear",
  ]);
}

/** Listed commands: hidden ones appear once their loot is found. */
export function visibleCommands(
  cmds: readonly CommandDef[],
  found: (trigger: string) => boolean,
): CommandDef[] {
  return cmds.filter((c) => !c.hide || found(c.hide));
}

/** How many secrets are still unlisted. */
export function hiddenLeft(
  cmds: readonly CommandDef[],
  found: (trigger: string) => boolean,
): number {
  return cmds.filter((c) => c.hide && !found(c.hide)).length;
}
