# KazeOS v2: SEO, structured data, security headers (P9)

Everything here takes the locale as an argument. Nothing reads the request,
so the sitemap, robots, OG images and feeds work outside a page render.

## Where things live

| Piece                                                                                                  | File                                                                                           |
| ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| URL helpers (canonical paths, OG and feed paths)                                                       | `src/lib/seo/urls.ts`                                                                          |
| `<head>` per page: canonical, hreflang, OG, Twitter card, feed link                                    | `src/lib/seo/pageMeta.ts`                                                                      |
| What the SEO layer knows about every public page (title, description, breadcrumb, OG art, last change) | `src/server/seo/pages.ts`                                                                      |
| JSON-LD builders (pure) and the `<script>` writer                                                      | `src/lib/seo/jsonld.ts`, `src/lib/seo/JsonLdScript.tsx`                                        |
| JSON-LD per page (`SectionJsonLd`, `QuestJsonLd`, `PostJsonLd`)                                        | `src/server/seo/PageJsonLd.tsx`                                                                |
| Last-change dates (`updated_at`; seed: `publishedAt`)                                                  | `src/server/data/freshness.ts`                                                                 |
| Sitemap                                                                                                | `src/app/sitemap.ts` + `src/lib/seo/sitemap.ts`                                                |
| robots.txt                                                                                             | `src/app/robots.ts`                                                                            |
| OG images                                                                                              | `src/app/[locale]/og/[[...path]]/route.tsx` + `src/server/seo/OgCard.tsx`                      |
| RSS                                                                                                    | `src/app/[locale]/(os)/research/feed.xml/route.ts` + `src/lib/seo/rss.ts`                      |
| Manifest and icons                                                                                     | `src/app/manifest.ts`, `src/app/icon.svg`, `src/app/apple-icon.png`, `src/app/favicon.ico`     |
| CSP                                                                                                    | `src/lib/security/csp.ts`, applied in `next.config.ts`                                         |
| Analytics                                                                                              | `src/features/os/ui/VercelInsights.tsx` (rendered by `app/[locale]/layout.tsx` on Vercel only) |
| Checks                                                                                                 | `scripts/seo-check.mjs`, `e2e/seo.spec.ts`; IndexNow: `scripts/indexnow.mjs`                   |

## Rules

- **One source per fact.** `pages.ts` mirrors each page's `generateMetadata`
  (same title, same description). The JSON-LD page name, the OG card and
  the sitemap are built from it, and `seo-check` fails if a page's JSON-LD
  name differs from its `<title>`. If you change a page's metadata, change
  `pages.ts` too.
- **A new section page** = its path in `SECTION_PATHS` (+ a `case` in
  `section()`), `<SectionJsonLd locale path>` next to its h1. Sitemap and
  OG image follow automatically.
- **JSON-LD `@graph`** with stable ids: `https://kazeai.dev/#kaze` (Person),
  `/#site` (WebSite), `<url>#page`, `<url>#breadcrumb`, `<url>#quest`
  (CreativeWork), `<url>#post` (BlogPosting, finished articles only;
  samples are pages). The English version of a quest or post lists its
  translations (`workTranslation`), the others point back
  (`translationOfWork`). No FAQPage, no HowTo. Person facts come only from
  the profile and links rows.
- **Dates are the content's.** Supabase: newest `updated_at` of the
  published base row and translation. Seed: the translation's
  `publishedAt`. Blocks have no date in the seed. Never `new Date()`.
- **OG images**: `/<locale>/og/<page path>` (e.g. `/tr/og/quests/leanbot`),
  1200×630 PNG, 34–50 KB, rendered at build for every published page.
  Fonts are TTF copies of the site's woff2 (Satori reads no woff2) in
  `src/app/fonts/og/`; they are read inside `"use cache"`, because uncached
  file I/O during a prerender silently turns the route dynamic.
- **RSS**: published `article` posts only, newest first, every value
  escaped (`escapeXml` also drops characters XML forbids).
- **Sitemap**: every published page per language with hreflang alternates
  and x-default; no 404, admin or dev pages.
- **x-default** comes from `xDefaultPath()` (`urls.ts`) for both the
  `<head>` and the sitemap: the home page → the root (it negotiates the
  language), any other page → its English version, or its first published
  language when there is no English one.
- **`/start` is linked from the Desk hero** (next to the name) as a plain
  `<a href>` in the server HTML, so crawlers reach it without the sitemap.

## CSP (static, no nonces)

Public pages are prerendered and cached, so a per-request nonce is not
possible, and Next's RSC payload is inline `<script>` that differs per page,
so hashes are not either. `script-src` is `'self' 'unsafe-inline'`; XSS is
prevented structurally (no innerHTML with content, sanitized markdown,
zod-checked URLs). The policy still blocks every foreign script origin,
plugins (`object-src 'none'`), framing (`frame-ancestors 'none'`), foreign
form posts and `<base>` hijacking.

- `img-src` and `connect-src` add the Supabase origin (Storage images, admin
  uploads); `connect-src` adds `vitals.vercel-insights.com`.
- The admin (`/admin/*` and the admin host) gets the same policy without
  the analytics host. The plan's "nonce CSP for the admin" is not possible
  either: admin pages are partially prerendered (◐), and a nonce cannot be
  put into a prerendered shell.
- Vercel previews also allow the Vercel toolbar (`vercel.live`).
- `next dev` adds `'unsafe-eval'` (React's dev overlay).

Verified in Chrome (Playwright, `e2e/seo.spec.ts`): no violations on the
Desk, a quest, a post, About, the 404 window and the admin login.

## Cache growth from junk URLs (evaluated, not mitigated)

Every unknown path under a language (`/en/quests/<anything>`,
`/en/<anything>`) renders the 404 window and is stored per URL in Next's
route cache (about 180 KB on disk with `next start`; one ISR write on
Vercel). Repeats are served from that entry. The ways to stop it do not fit
this app: `connection()` in the 404 path violates `ensureStatic =
"navigation"` (and is a 500 in a statically generated route handler), and
rewriting unknown paths to the prerendered `/<locale>/404` in the proxy
would serve HTML rendered for another pathname, so the client's
`usePathname()` would disagree with the server-rendered shell. On Vercel the
cost is a few cents per ten thousand junk URLs; if bots ever make it
matter, rate-limit with a Vercel Firewall rule. OG images look slugs up in
the cached page lists, so a junk OG URL stores only a 9-byte 404.
