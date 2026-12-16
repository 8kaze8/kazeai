import "server-only";
import type { Route } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";
import { isAdminClaims } from "./claims";

/**
 * Maps an internal `/admin/...` path to what the browser should see: on the
 * admin host the `/admin` prefix is hidden.
 */
export async function adminHref(path: `/admin${string}`): Promise<Route> {
  const host = (await headers()).get("host")?.split(":")[0]?.toLowerCase();
  if (env.ADMIN_HOST && host === env.ADMIN_HOST) {
    return (path.slice("/admin".length) || "/") as Route;
  }
  return path as Route;
}

/**
 * Must be called by EVERY admin page, data function and server action
 * (actions are reachable by direct POST; layouts don't guard pages).
 */
export async function requireAdmin() {
  // Admin output is per request. Without this, a runtime prerender of an
  // admin page reaches supabase-js session code that reads the clock
  // (Date.now), which Cache Components reports as an error.
  await connection();
  const supabase = await createAdminClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = error ? null : (data?.claims ?? null);
  if (!claims || !isAdminClaims(claims)) {
    redirect(await adminHref("/admin/login"));
  }
  return { supabase, claims };
}
