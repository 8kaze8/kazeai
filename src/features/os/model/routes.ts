/**
 * Window = route (architecture §4). Paths here are locale-less, as
 * next-intl's `usePathname()` returns them ("/", "/about", "/quests/x").
 *
 * - Floor routes have no window: "/" (Desk), "/quests" (Dungeon) and
 *   "/research" (Research Lab). The Roof has no route of its own.
 * - Every other path is a window route: a content window, or the 404
 *   window for a path no route knows.
 */
import type { Floor } from "./bus";

export type FloorHref = "/" | "/quests" | "/research";

export type RouteInfo =
  | { kind: "floor"; floor: Floor; href: FloorHref }
  | { kind: "window"; href: string };

/** Drops a trailing slash and the query/hash, keeps "/" for the root. */
export function normalizePath(path: string): string {
  const p = path.split(/[?#]/, 1)[0] ?? "/";
  const trimmed = p.length > 1 ? p.replace(/\/+$/, "") : p;
  return trimmed === "" ? "/" : trimmed;
}

export function classifyPath(path: string): RouteInfo {
  const p = normalizePath(path);
  if (p === "/") return { kind: "floor", floor: 1, href: "/" };
  if (p === "/quests") return { kind: "floor", floor: 2, href: "/quests" };
  if (p === "/research") return { kind: "floor", floor: 3, href: "/research" };
  return { kind: "window", href: p };
}

/** The floor a direct visit lands on (quests live downstairs, posts in the
 *  Lab, everything else opens over the Desk). */
export function initialFloor(path: string): Floor {
  const p = normalizePath(path);
  const r = classifyPath(p);
  if (r.kind === "floor") return r.floor;
  if (p.startsWith("/quests/")) return 2;
  if (p.startsWith("/research/")) return 3;
  return 1;
}

/** The URL that says "this floor, no window". */
export function floorHref(floor: Floor): FloorHref {
  return floor === 2 ? "/quests" : floor === 3 ? "/research" : "/";
}

/** The section index a locale switch falls back to when a page has no
 *  translation (P4 brief: "falls back to section index"). */
export function sectionIndex(path: string): FloorHref {
  const p = normalizePath(path);
  if (p.startsWith("/quests/")) return "/quests";
  if (p.startsWith("/research/")) return "/research";
  return "/";
}

/**
 * Where a page lives in another language: the same path for static pages,
 * the translated slug for quests and posts (`links`, from getAlternates),
 * or the section index when that language has no translation.
 */
export function equivalentPath(
  path: string,
  target: string,
  links: Readonly<Record<string, Readonly<Partial<Record<string, string>>>>>,
): string {
  const p = normalizePath(path);
  const known = links[p];
  if (known) return known[target] ?? sectionIndex(p);
  return p;
}
