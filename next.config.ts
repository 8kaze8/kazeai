import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { LOCALE_CODES } from "./src/i18n/locales";
import { adminCsp, publicCsp } from "./src/lib/security/csp";

const PRODUCTION_HOST = "kazeai.dev";

/** Static CSPs (src/lib/security/csp.ts explains why no nonces). */
const cspOptions = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  dev: process.env.NODE_ENV === "development",
  preview: process.env.VERCEL_ENV === "preview",
  posthog: Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY),
};
const csp = (value: string) => [{ key: "Content-Security-Policy", value }];
const adminHost = process.env.ADMIN_HOST?.toLowerCase();

const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-Frame-Options", value: "DENY" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  typedRoutes: true,
  experimental: { globalNotFound: true },
  poweredByHeader: false,
  async redirects() {
    // v1 URLs (an English-only site, no locale prefix) → their v2 English
    // equivalents, permanently and in one hop. v1's /about was the research
    // lab; its /research/<id> ids were database ids with no v2 counterpart,
    // so they land on the Lab. The locale switch and hreflang lead on.
    const v1: Array<[string, string]> = [
      ["/projects", "/en/quests"],
      ["/skills", "/en/about"],
      ["/timeline", "/en/archives"],
      ["/about", "/en/research"],
      ["/research", "/en/research"],
      [
        "/research/:id(\\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})",
        "/en/research",
      ],
      ["/contact", "/en/contact"],
    ];
    return v1.map(([source, destination]) => ({
      source,
      destination,
      permanent: true,
    }));
  },
  async rewrites() {
    // `afterFiles` runs AFTER public files and static routes but BEFORE the
    // dynamic `[locale]` segment. Any path whose first segment is not a
    // locale (e.g. /wp-login.php — dotted paths skip the proxy) is sent to a
    // path no route matches, so `global-not-found` renders a real 404 page.
    const reserved = [...LOCALE_CODES, "admin", "api", "_next", "_vercel"];
    return {
      beforeFiles: [],
      afterFiles: [
        {
          source: `/:first((?!(?:${reserved.join("|")})(?:/|$))[^/]+)/:rest*`,
          // Under a real locale + a path no route matches → global-not-found.
          destination: `/${LOCALE_CODES[0]}/__not-found__`,
        },
      ],
      fallback: [],
    };
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Pages (not files: a markdown twin's own Link names its canonical)
      // point agents at llms.txt and the full record (Mintlify's rel names).
      {
        source: "/:path((?!.*\\.).*)",
        headers: [
          {
            key: "Link",
            value: '</llms.txt>; rel="llms-txt", </kaze.md>; rel="llms-full-txt"',
          },
        ],
      },
      // Later rules win for the same header: the admin's CSP replaces the
      // public one under /admin and on the admin host.
      { source: "/:path*", headers: csp(publicCsp(cspOptions)) },
      { source: "/admin", headers: csp(adminCsp(cspOptions)) },
      { source: "/admin/:path*", headers: csp(adminCsp(cspOptions)) },
      ...(adminHost
        ? [
            {
              source: "/:path*",
              has: [{ type: "host" as const, value: adminHost }],
              headers: csp(adminCsp(cspOptions)),
            },
          ]
        : []),
      {
        // Previews and any non-production host must never be indexed.
        source: "/:path*",
        missing: [{ type: "host", value: PRODUCTION_HOST }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");
export default withNextIntl(nextConfig);
