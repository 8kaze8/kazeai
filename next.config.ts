import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { LOCALE_CODES } from "./src/i18n/locales";

const PRODUCTION_HOST = "kazeai.dev";

const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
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
