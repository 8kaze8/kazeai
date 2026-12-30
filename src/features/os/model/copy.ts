/**
 * Everything the client shell says, assembled on the server from the data
 * layer (content blocks, profile) and `messages/` (UI chrome that is not
 * content). Plain data, so it can cross the server/client boundary.
 */
import type { Block } from "@/content/blocks";
import type { LootKind, LootTier, LootTrigger } from "@/content/loot";
import type { Accent } from "@/content/common";
import type { DiceCopy } from "@/features/dice/model/copy";
import type { FeedingCopy } from "@/features/alba/model/feeding";
import type { TourCopy } from "@/features/tour/model/tour";

export interface ShellUiCopy {
  /** Locale switch nav label. */
  language: string;
  reset: {
    heading: string;
    lead: string;
    button: string;
    confirm: string;
    cancel: string;
    done: string;
  };
  /** Placeholder for tools that arrive in later phases (P5, P6). */
  soon: string;
  /** The world meter's label and what its two buttons do (E-04). */
  world: { label: string; openAllHint: string; calmHint: string };
  /** The phone's shell: the sheet, the short intro, the close word. */
  phone: {
    more: string;
    close: string;
    floors: string;
    tools: string;
    settings: string;
    blog: string;
    intro: string;
    tapAlba: string;
    albaToys: string;
  };
  /** An unfound result of a quest with several: "result {i} of {n}". */
  resultOf: string;
  /** Ad Forge format names: "4:5 Feed", "9:16 Reels · TikTok" (C-20). */
  adFormats: Record<"4:5" | "9:16" | "1:1", string>;
}

export interface ShellCopy {
  chrome: Block<"os.chrome">;
  roof: Block<"roof.sign">;
  /** The Word Wall on the Roof (P-DEC-11). */
  wall: Block<"roof.wall">;
  /** Casper's constellation on the Roof (P-DEC-14). */
  casper: Block<"roof.casper">;
  status: Block<"status.lines">;
  world: Block<"world.levels">;
  alba: Block<"alba.lines">;
  feeding: FeedingCopy;
  dice: DiceCopy;
  boot: Block<"boot.lines">;
  reboot: { line1: string; line2: string; name: string };
  loot: Block<"loot.copy">;
  friend: Block<"friendDoor">;
  albaFile: Block<"albaFile">;
  road: Block<"mordor.quips">["road"];
  /** The Ad Forge window and the ad vocabulary the quest toys share. */
  adforge: Block<"adforge.copy">;
  profile: {
    name: string;
    intro: string;
    motto: string;
    mottoLines: string[];
  };
  /**
   * What the terminal's `agent` command says to AI agents; lines are filled
   * ({site}).
   */
  agent: {
    terminal: string[];
  };
  /** The Desk's link to /start, in that page's own title. */
  startLabel: string;
  /** Alba's guided tour (lines filled, the Lab stop's href resolved). */
  tour: TourCopy;
  /** The Dungeon floor's heading (an h1 on /quests). */
  dungeonHeading: string;
  ui: ShellUiCopy;
}

/** A Dungeon room (v2-b-wild.html `map`). */
export interface Room {
  key: string;
  name: string;
  summary: string;
  metric: string;
  icon: string;
  span: number;
  /** Locale-less href of the quest window (null: the Sealed Door). */
  href: string | null;
}

/** A loot item as the shell shows it (toast, Loot window). */
export interface LootCard {
  key: string;
  kind: LootKind;
  tier: LootTier;
  trigger: LootTrigger;
  /** The quest a result belongs to (its window href and name). */
  questKey: string | null;
  questHref: string | null;
  questName: string | null;
  icon: string;
  name: string;
  value: string;
  how: string | null;
}

export type { Accent };
