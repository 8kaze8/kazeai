import { createServerClient } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";
import { AUTH_COOKIE_OPTIONS } from "./cookies";
import { isAdminClaims } from "@/server/auth/claims";

/**
 * Refreshes the admin auth session cookies onto `response` and reports
 * whether the request belongs to an admin.
 */
export async function refreshAdminSession(
  request: NextRequest,
  response: NextResponse,
): Promise<{ response: NextResponse; isAdmin: boolean }> {
  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookieOptions: AUTH_COOKIE_OPTIONS,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet, headers) => {
          for (const { name, value, options } of toSet) {
            response.cookies.set(name, value, options);
          }
          // Auth-cookie responses must never be cached by a CDN.
          for (const [key, value] of Object.entries(headers ?? {})) {
            response.headers.set(key, value);
          }
        },
      },
    },
  );
  const { data, error } = await supabase.auth.getClaims();
  return { response, isAdmin: !error && isAdminClaims(data?.claims) };
}
