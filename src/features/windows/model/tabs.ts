/**
 * Tab bookkeeping for the one window (wm.js `open`/`drop`/`show`), as pure
 * functions so the rules are testable without a DOM:
 *
 * - opening an open view switches to its tab (no duplicate);
 * - at most 5 tabs (4 on mobile); the oldest tab that is neither the new
 *   one nor the current one is dropped;
 * - closing the current tab shows the tab that took its place (or the new
 *   last one); closing the last tab closes the window.
 */
import type { AppId } from "./views";

export interface Tab {
  /** View id (also the tab/pane DOM id suffix). */
  id: string;
  kind: "route" | "app";
  /** Locale-less href, for route tabs. */
  href?: string;
  app?: AppId;
}

export interface TabsState {
  tabs: Tab[];
  activeId: string | null;
}

export const EMPTY_TABS: TabsState = { tabs: [], activeId: null };

export const tabLimit = (small: boolean) => (small ? 4 : 5);

export function activeTab(s: TabsState): Tab | null {
  return s.tabs.find((t) => t.id === s.activeId) ?? null;
}

/** Opens (or re-activates) `tab`. Returns the new state. */
export function openTab(s: TabsState, tab: Tab, limit: number): TabsState {
  const had = s.tabs.find((t) => t.id === tab.id);
  if (had) {
    // Same view, maybe a new href (a 404 window for another path).
    const tabs =
      had.href === tab.href
        ? s.tabs
        : s.tabs.map((t) => (t.id === tab.id ? tab : t));
    return { tabs, activeId: tab.id };
  }
  const tabs = [...s.tabs, tab];
  while (tabs.length > limit) {
    const old = tabs.findIndex((t) => t.id !== tab.id && t.id !== s.activeId);
    if (old < 0) break;
    tabs.splice(old, 1);
  }
  return { tabs, activeId: tab.id };
}

/** Closes one tab. `next` is the tab to show now (null: window closes). */
export function closeTab(
  s: TabsState,
  id: string,
): { state: TabsState; next: Tab | null } {
  const i = s.tabs.findIndex((t) => t.id === id);
  if (i < 0) return { state: s, next: activeTab(s) };
  const tabs = s.tabs.filter((t) => t.id !== id);
  if (s.activeId !== id) {
    return { state: { tabs, activeId: s.activeId }, next: activeTab(s) };
  }
  const next = tabs[Math.min(i, tabs.length - 1)] ?? null;
  return { state: { tabs, activeId: next?.id ?? null }, next };
}

/** The tab `d` steps away from the active one, wrapping (Arrow keys). */
export function cycleTab(s: TabsState, d: 1 | -1): Tab | null {
  const n = s.tabs.length;
  if (!n) return null;
  const i = s.tabs.findIndex((t) => t.id === s.activeId);
  return s.tabs[((((i < 0 ? 0 : i) + d) % n) + n) % n] ?? null;
}
