/**
 * Everything the terminal says, for one locale, as plain JSON. Assembled on
 * the server from the data layer (`server/data/terminal.ts`) and fetched
 * from `/api/terminal/<locale>` when the terminal first opens, so none of
 * it weighs on the pages that never open it.
 */
import type { Block } from "@/content/blocks";

export interface TerminalLink {
  label: string;
  text: string;
  href: string;
}

export interface TerminalQuest {
  /** Quest key (`open forge`). */
  id: string;
  name: string;
  /** Headline metric ("13 pipelines"). */
  num: string;
  /** Locale-less window href. */
  href: string;
}

export interface TerminalPost {
  title: string;
  href: string;
  /** "7 min" or "draft, sample". */
  meta: string;
}

export interface TerminalData {
  help: Block<"terminal.help">;
  chips: string[];
  outputs: Block<"terminal.outputs">;
  cv: Block<"terminal.cv">;
  neofetch: Block<"terminal.neofetch">;
  fortunes: string[];
  catLines: string[];
  shows: Block<"terminal.shows">;
  hackkaze: Block<"terminal.hackkaze">;
  love: Block<"love">;
  /** `fusrodah` (P-DEC-11): its palette line and its last word. */
  shout: Block<"roof.wall">["terminal"];
  /** `casper` (P-DEC-14): his line and the listening copy. */
  casper: Block<"roof.casper">;
  /** `agent`: its palette line and what it prints (filled). */
  agent: { description: string; lines: string[] };
  /** `tour`: its palette line and the tour's name (it starts the tour). */
  tour: { description: string; label: string };
  /** Mordor quips by threshold (`walk`). */
  quips: Array<[number, string]>;
  links: TerminalLink[];
  quests: TerminalQuest[];
  posts: TerminalPost[];
}

/** Narrow check for the fetched JSON (it is our own route's output). */
export function isTerminalData(v: unknown): v is TerminalData {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.help === "object" &&
    Array.isArray(o.chips) &&
    typeof o.outputs === "object" &&
    Array.isArray(o.quests) &&
    Array.isArray(o.links) &&
    Array.isArray(o.posts) &&
    typeof o.love === "object" &&
    typeof o.shout === "object" &&
    typeof o.casper === "object"
  );
}
