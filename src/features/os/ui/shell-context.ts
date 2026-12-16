"use client";
/** What the shell shares with the views inside it. */
import { createContext, use } from "react";
import type { LootRef } from "@/features/loot/model/loot";
import type { Floor } from "../model/bus";
import type { LootCard, ShellCopy } from "../model/copy";

export interface ShellApi {
  copy: ShellCopy;
  /** Loot triggers (data layer) for `grantTrigger`. */
  catalog: readonly LootRef[];
  loot: readonly LootCard[];
  /** Move the camera (P-LAY-02). `quiet` keeps an open window open. */
  go(n: Floor, opts?: { quiet?: boolean }): void;
  /** The print stylesheet shows only the CV pane (P-VIEW-09). */
  printCv(): void;
  /** P-DEC-03: forget loot, world level, secrets, the door and the coat. */
  resetProgress(): void;
}

export const ShellContext = createContext<ShellApi | null>(null);

export function useShell(): ShellApi {
  const s = use(ShellContext);
  if (!s) throw new Error("useShell() outside the shell");
  return s;
}
