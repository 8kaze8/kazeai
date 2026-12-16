---
name: kazeai-ship
description: Verify and release kazeai.dev (KazeOS v2) — the definition of done, the exact check commands, browser verification, preview checks, production deploy (v2 → main), domains, SEO checks and IndexNow. Use before saying any change is done, and whenever deploying.
---

# Done = verified, then shipped

Working copy: `~/Projeler/kazeai-v2` (branch `v2`). Production = `main` on Vercel project `kazeai` (team `8kaze8s-projects`), domain https://kazeai.dev (apex is primary; `www` 308 → apex — keep it that way, or pages get noindex). Old site tag: `pre-v2-main`.

## Definition of done (every change)
1. `npx tsc --noEmit && npx eslint . && npx vitest run` (≈ 700+ tests) — all green.
2. `npm run db:extract -- --check` → "seed files are up to date".
3. `npm run build` — content routes ○/◐, never ƒ.
4. Look at it: Playwright screenshots (desktop 1440×900, iPhone 13; EN + TR) and Read them; `document.documentElement.scrollWidth - innerWidth === 0`; no console errors. (Use a temp script inside the repo so `@playwright/test` resolves; delete it after.)
5. `npx playwright test` (both projects; ≈ 400+ tests). Known flake: the yarn flick test under parallel load — rerun alone.
6. Prettier: `npx prettier --write <touched files>` (hook does it on save).
7. `tasks/todo.md` review line; `tasks/lessons.md` if Kaze corrected something.

## Ship
1. Migrations → live seed (kazeai-content "Live DB") → THEN `git push origin v2`.
2. Wait for the preview (`vercel ls kazeai --scope 8kaze8s-projects`), then `node scripts/seo-check.mjs --vercel <preview-url>` (all pages, OG images, titles ≤ 60, descriptions ≤ 160, canonical, hreflang reciprocity).
3. Protected previews: use `vercel curl <url> --scope 8kaze8s-projects`, never disable protection.
4. Production: `git push origin v2:main` (Kaze approves big releases). Then:
   - `curl -sI https://kazeai.dev/en` → 200, no `x-robots-tag`; canonical `https://kazeai.dev/en`.
   - `node scripts/seo-check.mjs https://kazeai.dev` → all checks passed.
   - `INDEXNOW_KEY=270ce4d197afbbb98cf87467681c162f node scripts/indexnow.mjs` (all sitemap URLs) or with specific paths.
5. Rollback: Vercel instant rollback, or `git push -f origin pre-v2-main:main` only with Kaze's OK.

## Commits
Imperative, explain why; end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never commit `.env*`, creds, `tasks/`. Push to `v2` freely; `main` = production.

## Parallel agents
Give each agent disjoint files, a brief file, and "no build/dev/git/db" unless it's the only one running; one `next build` at a time (shared `.next`). Never run agents or worktrees under ~/Desktop (iCloud).
