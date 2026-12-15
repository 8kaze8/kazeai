/**
 * The live Alba stage, for code that needs to talk to her directly (the
 * terminal's `pet alba`/`feed alba`, the post's coat phrases, the love
 * drawing hiding her). There is only one Alba.
 */
import type { AlbaStage } from "../engine/stage";
import type { Feeding } from "./feeding";

let stage: AlbaStage | null = null;
let feeding: Feeding | null = null;
const subs = new Set<() => void>();

export function setAlba(s: AlbaStage | null, f: Feeding | null = null): void {
  stage = s;
  feeding = f;
  subs.forEach((fn) => fn());
}

export function getAlba(): AlbaStage | null {
  return stage;
}

/** `KOS.feed()`: false if she is already eating (or not on the page). */
export function feedAlba(): boolean {
  return feeding?.feed() ?? false;
}

export function subscribeAlba(fn: () => void): () => void {
  subs.add(fn);
  return () => {
    subs.delete(fn);
  };
}
