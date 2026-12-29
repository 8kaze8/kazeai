import { describe, expect, it } from "vitest";
import {
  classifyPath,
  floorHref,
  initialFloor,
  sectionIndex,
} from "@/features/os/model/routes";
import { clampDrag, frameRect } from "./frame";
import {
  activeTab,
  closeTab,
  cycleTab,
  EMPTY_TABS,
  openTab,
  tabLimit,
  type Tab,
  type TabsState,
} from "./tabs";

const r = (id: string): Tab => ({ id, kind: "route", href: `/${id}` });
const openAll = (ids: string[], limit = 5) =>
  ids.reduce<TabsState>((s, id) => openTab(s, r(id), limit), EMPTY_TABS);

describe("tabs (wm.js)", () => {
  it("opening an open view switches to it without a duplicate", () => {
    const s = openTab(openAll(["a", "b"]), r("a"), 5);
    expect(s.tabs.map((t) => t.id)).toEqual(["a", "b"]);
    expect(s.activeId).toBe("a");
  });

  it("keeps 5 tabs on desktop and 4 on mobile, dropping the oldest", () => {
    expect(tabLimit(false)).toBe(5);
    expect(tabLimit(true)).toBe(4);
    const d = openAll(["a", "b", "c", "d", "e", "f"]);
    expect(d.tabs.map((t) => t.id)).toEqual(["b", "c", "d", "e", "f"]);
    const m = openAll(["a", "b", "c", "d", "e"], 4);
    expect(m.tabs.map((t) => t.id)).toEqual(["b", "c", "d", "e"]);
  });

  it("never drops the current tab to make room", () => {
    let s = openAll(["a", "b", "c", "d", "e"]);
    s = openTab(s, r("a"), 5); // current = oldest
    s = openTab(s, r("f"), 5);
    expect(s.tabs.map((t) => t.id)).toEqual(["a", "c", "d", "e", "f"]);
    expect(s.activeId).toBe("f");
  });

  it("closing the current tab shows the one that took its place", () => {
    const s = openTab(openAll(["a", "b", "c"]), r("b"), 5);
    const { state, next } = closeTab(s, "b");
    expect(next?.id).toBe("c");
    expect(state.tabs.map((t) => t.id)).toEqual(["a", "c"]);
    const last = closeTab(openAll(["a", "b"]), "b");
    expect(last.next?.id).toBe("a");
  });

  it("closing an inactive tab keeps the current one", () => {
    const { state, next } = closeTab(openAll(["a", "b", "c"]), "a");
    expect(next?.id).toBe("c");
    expect(state.activeId).toBe("c");
  });

  it("closing the last tab closes the window", () => {
    const { state, next } = closeTab(openAll(["a"]), "a");
    expect(next).toBeNull();
    expect(state).toEqual(EMPTY_TABS);
  });

  it("arrow keys wrap around", () => {
    const s = openTab(openAll(["a", "b", "c"]), r("a"), 5);
    expect(cycleTab(s, -1)?.id).toBe("c");
    expect(cycleTab(s, 1)?.id).toBe("b");
    expect(cycleTab(EMPTY_TABS, 1)).toBeNull();
    expect(activeTab(EMPTY_TABS)).toBeNull();
  });

  it("re-points a view at a new href (the 404 window)", () => {
    const s = openTab(
      openTab(EMPTY_TABS, { id: "404", kind: "route", href: "/x" }, 5),
      { id: "404", kind: "route", href: "/y" },
      5,
    );
    expect(s.tabs).toEqual([{ id: "404", kind: "route", href: "/y" }]);
  });
});

describe("routes", () => {
  it("knows the three floor routes; everything else is a window", () => {
    expect(classifyPath("/")).toEqual({ kind: "floor", floor: 1, href: "/" });
    expect(classifyPath("/quests/")).toMatchObject({ floor: 2 });
    expect(classifyPath("/research")).toMatchObject({ floor: 3 });
    expect(classifyPath("/about?x=1")).toEqual({
      kind: "window",
      href: "/about",
    });
  });

  it("lands deep links on the floor where the content lives", () => {
    expect(initialFloor("/quests/watchtower")).toBe(2);
    expect(initialFloor("/research/hydro-lab-v2")).toBe(3);
    expect(initialFloor("/about")).toBe(1);
    expect(floorHref(0)).toBe("/");
    expect(floorHref(2)).toBe("/quests");
    expect(sectionIndex("/quests/x")).toBe("/quests");
    expect(sectionIndex("/cv")).toBe("/");
  });
});

describe("frame placement (P-WM-12)", () => {
  it("matches wm.js build at common sizes", () => {
    expect(frameRect(1440, 900, false, false)).toEqual({
      left: 216,
      top: 200,
      width: 900,
      height: 628,
    });
    expect(frameRect(1440, 900, true, false)).toMatchObject({
      width: 1000,
      top: 152,
      height: 676,
    });
    expect(frameRect(1280, 720, false, false).top).toBe(150);
    // a phone on its side: the text gets every line it can
    expect(frameRect(844, 390, true, false)).toMatchObject({
      top: 48,
      height: 286,
    });
    expect(frameRect(844, 390, false, false).top).toBe(110);
    expect(frameRect(390, 844, false, true)).toEqual({
      left: 0,
      top: 172,
      width: 390,
      height: 608,
    });
  });

  it("keeps a dragged frame partly on screen", () => {
    expect(clampDrag(-2000, 0, 900, 1440, 900)).toEqual({
      left: -780,
      top: 74,
    });
    expect(clampDrag(5000, 5000, 900, 1440, 900)).toEqual({
      left: 1320,
      top: 780,
    });
  });
});
