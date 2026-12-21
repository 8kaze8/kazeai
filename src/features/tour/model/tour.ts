/**
 * Alba's guided tour as a pure state machine (no React, no DOM): the offer,
 * the main stops, the offer of the bonus stops, the bonus stops and the
 * closing line. Every transition also says what to remember (`save`), so the
 * offer is made once and a "no" is never asked again.
 *
 * Nothing here advances on a timer: only the visitor moves the tour.
 */
import type { Block } from "@/content/blocks";
import type { TourStop } from "@/content/blocks/tour";
import type { TourStatus } from "@/features/loot/model/game";
import type { Floor } from "@/features/os/model/bus";

/**
 * What the shell gets: the `tour` block with `{others}`/`{loot}` filled and
 * the Lab stop's href resolved to the newest article (or left null), plus
 * the screen-reader step line ("Step {n} of {total}").
 */
export type TourCopy = Omit<Block<"tour">, "start" | "command"> & {
  step: string;
};

export type TourPhase = "offer" | "main" | "bonusOffer" | "bonus" | "done";

export interface TourState {
  phase: TourPhase;
  /** The stop within the current list (main or bonus); 0 otherwise. */
  i: number;
}

export type TourAction = "yes" | "no" | "next" | "back" | "skip";

export interface TourSizes {
  main: number;
  bonus: number;
}

export interface TourStep {
  /** The next state; null when the tour is over. */
  state: TourState | null;
  /** What to remember now, if anything. */
  save: TourStatus | null;
}

const at = (phase: TourPhase, i = 0): TourState => ({ phase, i });
const go = (state: TourState | null, save: TourStatus | null = null) => ({
  state,
  save,
});

/**
 * The idle offer ("Want the tour?"). Showing it is enough to never show it
 * again: a visitor who ignores it, or leaves, is not asked on the next visit
 * (Kaze: only on the first visit). "Yes" upgrades the save to "done".
 */
export const offerTour = (): TourStep => go(at("offer"), "declined");

/** Restart (Strip button, terminal `tour`): straight to the first stop. */
export const startTour = (): TourStep => go(at("main"), "done");

export function tourStep(s: TourState, a: TourAction, n: TourSizes): TourStep {
  if (a === "skip") return go(null, s.phase === "offer" ? "declined" : "done");
  switch (s.phase) {
    case "offer":
      if (a === "yes" || a === "next") return go(at("main"), "done");
      if (a === "no") return go(null, "declined");
      return go(s);
    case "main":
      if (a === "next")
        return go(s.i + 1 < n.main ? at("main", s.i + 1) : at("bonusOffer"));
      if (a === "back") return go(at("main", Math.max(0, s.i - 1)));
      return go(s);
    case "bonusOffer":
      if (a === "yes" || a === "next")
        return go(n.bonus > 0 ? at("bonus") : at("done"));
      if (a === "no") return go(at("done"));
      if (a === "back") return go(at("main", Math.max(0, n.main - 1)));
      return go(s);
    case "bonus":
      if (a === "next")
        return go(s.i + 1 < n.bonus ? at("bonus", s.i + 1) : at("done"));
      if (a === "back")
        return go(s.i > 0 ? at("bonus", s.i - 1) : at("bonusOffer"));
      return go(s);
    case "done":
      if (a === "back") return go(s);
      return go(null, "done");
  }
}

/** The stop on screen, if the state is a stop. */
export function stopOf(
  s: TourState,
  copy: Pick<TourCopy, "stops" | "bonus">,
): TourStop | null {
  if (s.phase === "main") return copy.stops[s.i] ?? null;
  if (s.phase === "bonus") return copy.bonus.stops[s.i] ?? null;
  return null;
}

/** "n of total" within the current list, for stops only. */
export function progressOf(
  s: TourState,
  n: TourSizes,
): { n: number; total: number } | null {
  if (s.phase === "main") return { n: s.i + 1, total: n.main };
  if (s.phase === "bonus") return { n: s.i + 1, total: n.bonus };
  return null;
}

/** Back is possible (the button stays visible, disabled otherwise). */
export const canGoBack = (s: TourState): boolean =>
  (s.phase === "main" && s.i > 0) ||
  s.phase === "bonus" ||
  s.phase === "bonusOffer";

export const FLOOR_OF: Readonly<Record<NonNullable<TourStop["floor"]>, Floor>> =
  { roof: 0, desk: 1, dungeon: 2, lab: 3 };

/** What a stop does to the desktop. */
export interface StopPlan {
  /** Move the camera here (null: stay). */
  floor: Floor | null;
  /** Open this window (locale-less href). */
  route: string | null;
  /** Open this routeless tool window. */
  app: "terminal" | "adforge" | null;
  /** Close the window: the stop is about a floor or the toolbar. */
  close: boolean;
  /** Point at the tool strip. */
  strip: boolean;
}

export function planStop(stop: TourStop): StopPlan {
  const floor = stop.floor ? FLOOR_OF[stop.floor] : null;
  if (stop.href)
    return { floor, route: stop.href, app: null, close: false, strip: false };
  if (stop.action === "terminal" || stop.action === "adforge")
    return { floor, route: null, app: stop.action, close: false, strip: false };
  return {
    floor,
    route: null,
    app: null,
    close: true,
    strip: stop.action === "toys",
  };
}
