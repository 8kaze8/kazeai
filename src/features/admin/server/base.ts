import "server-only";
import type { Route } from "next";
import { adminHref } from "@/server/auth/admin";

/**
 * The prefix admin links need: "" on the admin host (admin.kazeai.dev/x is
 * rewritten to /admin/x by the proxy), "/admin" everywhere else.
 */
export async function adminBase(): Promise<"" | "/admin"> {
  const home: string = await adminHref("/admin");
  return home === "/" ? "" : "/admin";
}

/** `to("/quests")` → "/quests" or "/admin/quests" for the current host. */
export async function adminLinker() {
  const base = await adminBase();
  return (path: `/${string}` | "") => `${base}${path}` as Route;
}
