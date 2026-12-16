# Verification scripts (local, run by hand)

Run against a production build: `npm run build && npx next start -p 3555`.

- `cdp-shot.mjs <url> <out.png> <w> <h> <mobile 0|1> [waitMs] [js]` uses headless Chrome
  over CDP with **real device emulation** (`Emulation.setDeviceMetricsOverride`).
  It prints `innerWidth`/`scrollWidth`, the result of the optional JS, and the number of
  JS exceptions, and saves a screenshot.
  It needs `PROF=<tmp profile dir>` set in the environment.
- `cdp-term.mjs <url> <outprefix> <w> <h> <mobile> cmd…` opens the terminal, types each
  command and takes a screenshot after each one (`WAIT=ms` sets the delay).
- `visible-text.py <url>` prints the HTTP status and the visible body text, with
  scripts, templates and hidden streaming divs removed.

Never take "mobile" screenshots with `--window-size`. Chrome does not shrink below about
500px, so the result is not a real mobile render. See `tasks/lessons.md`.

## Reading-view end-to-end

The finished post is an unpublished draft, so `e2e/research.spec.ts` reads it from a build
that serves drafts: `CONTENT_PREVIEW_DRAFTS=1 npm run build`, then `npm run e2e`. Against
a normal build its reading-view tests are skipped and the rest of the suite still runs.

## Admin end-to-end (`admin/`)

The admin cannot be signed into on the live project from a script, so writes are proven
against a local copy: PostgreSQL 17 + PostgREST (Homebrew) with the repo's migrations and
seed, behind `admin/gateway.mjs` (a small Supabase stand-in: PostgREST proxy, password
sign-in, Storage signed uploads; Storage permissions run the real RLS policies in
Postgres). Test accounts: `admin@local.test` / `local-admin-password` (admin) and
`user@local.test` / `local-user-password` (not admin).

1. `scripts/verify/admin/stack.sh up` (later: `reset` for a fresh database, `down`).
2. Copy `admin/public-probe.tsx` to `src/app/[locale]/(os)/zz-verify/page.tsx` (local
   only, never commit it): it prints what the cached public data layer returns.
3. Build and serve against the stack:
   `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54341 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$(scripts/verify/admin/stack.sh anon) CONTENT_SOURCE=supabase npm run build`,
   then `next start -p 3100` with the same variables.
4. `npx playwright test -c scripts/verify/admin/playwright.config.ts` (uses the installed
   Chrome). Run `stack.sh reset` before each run: the suite edits data.

## SEO check (`scripts/seo-check.mjs`)

`node scripts/seo-check.mjs <base-url>` crawls `<base>/sitemap.xml` and fetches every
listed path from `<base>` (the sitemap's own URLs are production URLs). Per page it checks
status 200, title ≤ 60 characters, description ≤ 160, canonical = self, exactly one
`<h1>`, reciprocal hreflang with x-default, an og:image that is a 1200×630 PNG, and JSON-LD
that parses and names the page like its `<title>`. It also checks robots.txt, that junk URLs
404 and that both RSS feeds are RSS 2.0. Duplicate titles or descriptions within one
language are printed as warnings. Exit code 1 on any failure.

- Local: `npm run build && npx next start -p 3231`, then
  `node scripts/seo-check.mjs http://localhost:3231`.
- Protected Vercel preview: `node scripts/seo-check.mjs https://<preview-url> --vercel`
  goes through `vercel curl` (needs `vercel link` once). Alternatively set
  `VERCEL_PROTECTION_BYPASS=<secret>` and leave out `--vercel`.

## IndexNow (`scripts/indexnow.mjs`, after a production deploy)

Bing (which feeds ChatGPT search and Copilot), Yandex, Seznam, Naver and Yep pick up
changed pages within minutes. Google does not use IndexNow (Search Console), and Claude's
search uses Brave (search.brave.com/submit-url).

- The key file is `public/<key>.txt` (its content is the key; public by design).
- `INDEXNOW_KEY=<key> node scripts/indexnow.mjs` submits every sitemap URL;
  pass paths (`/en/research/x`) to submit only those, `--dry-run` to print without sending.
- The script refuses to run unless the key file is live on `NEXT_PUBLIC_SITE_URL`
  (default `https://kazeai.dev`), so deploy first.
- To rotate: create a new `public/<new>.txt`, delete the old one, deploy, use the new
  value for `INDEXNOW_KEY`.
