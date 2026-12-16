/**
 * What the window manager knows about a view: its tab title, icon, accent
 * and size class. Route views are keyed by their locale-less href; app views
 * (no route) by their id. Built on the server from the data layer.
 */
import type { Accent } from "@/content/common";

/** Views that live only in the window (no URL of their own). */
export const APP_IDS = [
  "terminal",
  "adforge",
  "alba",
  "road",
  "friend",
] as const;
export type AppId = (typeof APP_IDS)[number];

export function isAppId(v: string): v is AppId {
  return (APP_IDS as readonly string[]).includes(v);
}

/** Top-nav entries that light up for a view (`wm.js mark`). */
export type NavKey = "quests" | "about" | "cv" | "contact";

export interface ViewMeta {
  /** Tab/pane id (`tab-<id>`, `pane-<id>`); quests use their key. */
  id: string;
  title: string;
  icon: string;
  accent: Accent;
  /** Reading view: wider, taller frame (posts). */
  read?: boolean;
  /** A quest: grants its loot, counts as one world bump kind. */
  quest?: boolean;
  /** Which top-nav button is current while this view is active. */
  nav?: NavKey;
}

/** Accent per view id (wm.js `ACC`) for the views that are not content. */
export const VIEW_ACCENT: Record<string, Accent> = {
  adforge: "amber",
  terminal: "mint",
  inventory: "amber",
  friend: "lilac",
  "404": "coral",
  about: "cyan",
  cv: "cyan",
  contact: "cyan",
  quests: "cyan",
  archives: "cyan",
  alba: "rose",
  road: "coral",
};

export interface ViewRegistry {
  /** Route views by locale-less href ("/about", "/quests/watchtower"). */
  routes: Record<string, ViewMeta>;
  /** App views by id. */
  apps: Record<AppId, ViewMeta>;
  /** The 404 window (any path no route knows). */
  notFound: ViewMeta;
}

/** Meta for a window href: a known route, or the 404 window. */
export function viewForHref(reg: ViewRegistry, href: string): ViewMeta {
  return reg.routes[href] ?? reg.notFound;
}
