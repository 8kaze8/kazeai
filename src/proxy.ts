import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "@/i18n/routing";
import { env } from "@/lib/env";
import { refreshAdminSession } from "@/lib/supabase/session";

const handleLocale = createMiddleware(routing);
const LOGIN = "/admin/login";

/** Host the client asked for (Host header, port stripped, lowercased). */
function requestHost(request: NextRequest): string | undefined {
  return request.headers.get("host")?.split(":")[0]?.toLowerCase();
}

function isAdminPath(pathname: string) {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

/** Copies cookies and cache headers from one response onto a redirect. */
function carry(from: NextResponse, to: NextResponse) {
  for (const cookie of from.cookies.getAll()) to.cookies.set(cookie);
  const cacheControl = from.headers.get("cache-control");
  if (cacheControl) to.headers.set("cache-control", cacheControl);
  return to;
}

/** Admin responses carry a session: never stored by a CDN or the browser. */
function noStore(response: NextResponse) {
  response.headers.set("cache-control", "private, no-store");
  return response;
}

/**
 * Admin requests: refresh the session and send non-admins to the login page
 * before anything renders. Pages and actions re-check with `requireAdmin()`.
 */
async function handleAdmin(
  request: NextRequest,
  internalPath: string,
  onAdminHost: boolean,
) {
  const url = request.nextUrl.clone();
  url.pathname = internalPath;
  const next = onAdminHost ? NextResponse.rewrite(url) : NextResponse.next();
  const { response, isAdmin } = await refreshAdminSession(request, next);

  const onLogin = internalPath === LOGIN;
  // Server Action and RSC (client navigation / prefetch) requests are not
  // redirected here: a 307 replays them against the login URL, which the
  // client cannot use (a failed save, 404s for RSC payloads). They reach
  // the action or page, whose requireAdmin() redirect() Next turns into a
  // proper client navigation to the login page.
  const fromRouter =
    request.headers.has("next-action") || request.headers.has("rsc");
  if (isAdmin === onLogin && !fromRouter) {
    const dest = onLogin ? "/admin" : LOGIN;
    const target = request.nextUrl.clone();
    target.pathname = onAdminHost ? dest.slice("/admin".length) || "/" : dest;
    target.search = "";
    return noStore(carry(response, NextResponse.redirect(target, 307)));
  }
  return noStore(response);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const adminHost = env.ADMIN_HOST;

  if (adminHost && requestHost(request) === adminHost) {
    // admin.kazeai.dev/quests → /admin/quests; the URL stays clean.
    const internal = isAdminPath(pathname)
      ? pathname
      : pathname === "/"
        ? "/admin"
        : `/admin${pathname}`;
    return handleAdmin(request, internal, true);
  }

  if (isAdminPath(pathname)) {
    if (adminHost && process.env.VERCEL_ENV === "production") {
      // Assigning `pathname` can never change the host (no open redirect).
      const target = new URL(`https://${adminHost}`);
      target.pathname = pathname.slice("/admin".length) || "/";
      return NextResponse.redirect(target, 307);
    }
    return handleAdmin(request, pathname, false);
  }

  // Dev-only engine harnesses (src/app/dev) have no locale; their layout
  // 404s in production unless built with ENABLE_DEV_HARNESS=1.
  if (pathname === "/dev" || pathname.startsWith("/dev/")) {
    return NextResponse.next();
  }

  return handleLocale(request);
}

export const config = {
  matcher: [
    // Everything except Next/Vercel internals, /api and files with an extension…
    "/((?!api/|_next/|_vercel/|.*\\..*).*)",
    // …but admin paths always, even with dots in them.
    "/admin/:path*",
  ],
};
