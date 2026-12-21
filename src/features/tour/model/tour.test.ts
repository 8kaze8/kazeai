import { describe, expect, it } from "vitest";
import type { TourStop } from "@/content/blocks/tour";
import {
  canGoBack,
  offerTour,
  planStop,
  progressOf,
  startTour,
  stopOf,
  tourStep,
  type TourAction,
  type TourState,
} from "./tour";

const SIZES = { main: 6, bonus: 3 };
const run = (s: TourState, ...as: TourAction[]) => {
  let cur: TourState | null = s;
  const saves: Array<string | null> = [];
  for (const a of as) {
    if (!cur) break;
    const r = tourStep(cur, a, SIZES);
    saves.push(r.save);
    cur = r.state;
  }
  return { state: cur, saves };
};
const stop = (o: Partial<TourStop>): TourStop => ({
  id: "x",
  title: "X",
  line: "x",
  href: null,
  floor: null,
  action: "none",
  ...o,
});

describe("tour machine", () => {
  it("offers, and a yes starts at the first stop and remembers it", () => {
    const o = offerTour();
    // Shown once is enough: ignoring the offer also means "never again".
    expect(o).toEqual({ state: { phase: "offer", i: 0 }, save: "declined" });
    expect(tourStep(o.state!, "yes", SIZES)).toEqual({
      state: { phase: "main", i: 0 },
      save: "done",
    });
  });
  it("a no, or skipping the offer, is a decline", () => {
    const s = offerTour().state!;
    expect(tourStep(s, "no", SIZES)).toEqual({ state: null, save: "declined" });
    expect(tourStep(s, "skip", SIZES)).toEqual({
      state: null,
      save: "declined",
    });
    // Back on the offer goes nowhere
    expect(tourStep(s, "back", SIZES).state).toEqual(s);
  });
  it("walks every main stop, then offers the bonus", () => {
    const s = startTour().state!;
    const { state } = run(s, "next", "next", "next", "next", "next");
    expect(state).toEqual({ phase: "main", i: 5 });
    expect(run(s, ...Array<TourAction>(6).fill("next")).state).toEqual({
      phase: "bonusOffer",
      i: 0,
    });
  });
  it("goes back, never before the first stop", () => {
    const s: TourState = { phase: "main", i: 2 };
    expect(run(s, "back").state).toEqual({ phase: "main", i: 1 });
    expect(run(s, "back", "back", "back").state).toEqual({
      phase: "main",
      i: 0,
    });
    expect(run({ phase: "bonusOffer", i: 0 }, "back").state).toEqual({
      phase: "main",
      i: 5,
    });
    expect(run({ phase: "bonus", i: 0 }, "back").state).toEqual({
      phase: "bonusOffer",
      i: 0,
    });
    expect(run({ phase: "bonus", i: 2 }, "back").state).toEqual({
      phase: "bonus",
      i: 1,
    });
  });
  it("takes the bonus stops to the closing line, and finishes", () => {
    const s: TourState = { phase: "bonusOffer", i: 0 };
    const r = run(s, "yes", "next", "next", "next");
    expect(r.state).toEqual({ phase: "done", i: 0 });
    expect(run(r.state!, "next")).toEqual({ state: null, saves: ["done"] });
  });
  it("declining the bonus goes to the closing line", () => {
    expect(run({ phase: "bonusOffer", i: 0 }, "no").state).toEqual({
      phase: "done",
      i: 0,
    });
    expect(
      tourStep({ phase: "bonusOffer", i: 0 }, "yes", { main: 6, bonus: 0 })
        .state,
    ).toEqual({ phase: "done", i: 0 });
  });
  it("skip ends it from anywhere, and marks it done after the offer", () => {
    for (const s of [
      { phase: "main", i: 3 },
      { phase: "bonusOffer", i: 0 },
      { phase: "bonus", i: 1 },
      { phase: "done", i: 0 },
    ] as TourState[])
      expect(tourStep(s, "skip", SIZES)).toEqual({ state: null, save: "done" });
  });
  it("restart skips the offer and remembers the tour as taken", () => {
    expect(startTour()).toEqual({
      state: { phase: "main", i: 0 },
      save: "done",
    });
  });
  it("ignores buttons a phase does not have", () => {
    const s: TourState = { phase: "main", i: 1 };
    expect(tourStep(s, "yes", SIZES).state).toEqual(s);
    expect(tourStep(s, "no", SIZES).state).toEqual(s);
    expect(tourStep({ phase: "done", i: 0 }, "back", SIZES).state).toEqual({
      phase: "done",
      i: 0,
    });
  });
  it("names the stop, the progress and whether Back works", () => {
    const copy = {
      stops: [stop({ id: "a" }), stop({ id: "b" })],
      bonus: {
        offer: "",
        yes: "",
        no: "",
        stops: [stop({ id: "c" })],
      },
    };
    expect(stopOf({ phase: "main", i: 1 }, copy)?.id).toBe("b");
    expect(stopOf({ phase: "bonus", i: 0 }, copy)?.id).toBe("c");
    expect(stopOf({ phase: "offer", i: 0 }, copy)).toBeNull();
    expect(progressOf({ phase: "main", i: 1 }, SIZES)).toEqual({
      n: 2,
      total: 6,
    });
    expect(progressOf({ phase: "bonus", i: 2 }, SIZES)).toEqual({
      n: 3,
      total: 3,
    });
    expect(progressOf({ phase: "done", i: 0 }, SIZES)).toBeNull();
    expect(canGoBack({ phase: "main", i: 0 })).toBe(false);
    expect(canGoBack({ phase: "main", i: 1 })).toBe(true);
    expect(canGoBack({ phase: "bonus", i: 0 })).toBe(true);
    expect(canGoBack({ phase: "offer", i: 0 })).toBe(false);
    expect(canGoBack({ phase: "done", i: 0 })).toBe(false);
  });
});

describe("stop plans", () => {
  it("opens a window, keeping its floor", () => {
    expect(
      planStop(stop({ href: "/quests/creative-factory", floor: "dungeon" })),
    ).toEqual({
      floor: 2,
      route: "/quests/creative-factory",
      app: null,
      close: false,
      strip: false,
    });
  });
  it("opens the terminal", () => {
    expect(planStop(stop({ action: "terminal" }))).toMatchObject({
      app: "terminal",
      route: null,
      close: false,
    });
  });
  it("opens the Ad Forge", () => {
    expect(
      planStop(stop({ floor: "desk", action: "adforge" })),
    ).toMatchObject({ floor: 1, app: "adforge", route: null, close: false });
  });
  it("moves floors and closes the window for a floor or the toys", () => {
    expect(planStop(stop({ floor: "roof" }))).toEqual({
      floor: 0,
      route: null,
      app: null,
      close: true,
      strip: false,
    });
    expect(planStop(stop({ floor: "desk", action: "toys" }))).toMatchObject({
      floor: 1,
      close: true,
      strip: true,
    });
  });
});
