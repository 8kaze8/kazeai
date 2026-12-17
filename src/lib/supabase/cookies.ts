import type { CookieOptionsWithName } from "@supabase/ssr";

/**
 * Admin auth cookies. Nothing in the browser reads the session (sign-in
 * runs in server actions, uploads PUT to signed URLs), so the cookies are
 * HttpOnly: an injected script could not lift the session. Secure outside
 * `next dev` (plain-http localhost in Safari would drop them).
 */
export const AUTH_COOKIE_OPTIONS: CookieOptionsWithName = {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
};
