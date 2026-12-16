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
