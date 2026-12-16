---
name: kazeai-quest
description: Add, change or remove a quest (a Dungeon room + its window, demo and loot) on kazeai.dev (KazeOS v2), or rework a quest's interactive demo. Step-by-step checklist with every file that must change, the demo rules, icon rules, Dungeon layout math, loot rules, tests and the live-DB order.
---

# Quests on KazeOS v2

A quest = a Dungeon room (floor 2) + a route window `/[locale]/quests/<slug>` with body, facts, an interactive demo, "built with" chips, related buttons, a bonus die, and the loot it grants when opened. 15 quests on 2026-12-16 (8 from the prototype + 7 added) + the Sealed Door room (not a quest).

Read first: `docs/v2/architecture.md`, `docs/v2/engine-api.md` (§14 quests), `src/content/quest.ts`, `src/content/demo.ts`, one added quest (`scripts/prototype/added/night.ts`) and its demo (`src/features/quests/demos/night/`), `scripts/prototype/added/{types,index,merge}.ts`, `.claude/skills/kazeai-blog/facts.md` (numbers; publish only what `.claude/skills/kazeai-blog/public-safe.md` allows), `demo-brief.md` (this folder: the demo contract given to builders).

## Where things live
| Piece | File |
|---|---|
| Quest copy EN+TR, demo copy, loot | `scripts/prototype/added/<key>.ts` (type `AddedQuest<K>`), listed in `added/index.ts` `ADDED_QUESTS` |
| Dungeon order + room width | `added/index.ts` `DUNGEON` (single source; also for prototype quests) |
| Result-loot order | `added/merge.ts` `LOOT_ORDER` (results in Dungeon order, then `l10`, then curios) |
| Prototype quests' EN rewrites | `scripts/prototype/rewrites.ts` (`QUEST_REWRITES`, `LOOT_REWRITES`) — whole-field; TR in `scripts/prototype/tr.ts` |
| Small EN corrections to prototype text | `scripts/prototype/edits.ts` (`from`/`to`, fails if `from` drifts) |
| Demo copy schema | `src/content/demos/<key>.ts` → wired in `src/content/demo.ts` (`DEMO_KEYS`, `demoContentSchemas`, `questDemoSchema` union) |
| Demo UI | `src/features/quests/demos/<key>/{<Name>Demo.tsx, model.ts, model.test.ts, content.test.ts, <key>.module.css}` |
| Demo registry (lazy) | `src/features/quests/demos/registry.ts` |
| Room icon (12×12) | `src/features/os/ui/pixels.ts` `PIX` + `src/features/admin/model/options.ts` `ICON_KEYS` |
| DB enum | new migration `supabase/migrations/<ts>_<name>.sql`: `alter type public.demo_key add value if not exists '<key>' before 'none';` |

## Add a quest — checklist (all of it, in order)
1. Facts: only from `.claude/skills/kazeai-blog/facts.md` (ask Kaze for anything missing; never invent). Keep "~"/"estimate" qualifiers.
2. `scripts/prototype/added/<key>.ts`: `base` (key, icon = key, accent from cyan|amber|lilac|coral|sky|mint|rose|lime, demoKey = key), `en` and `tr` (slug — same in both languages, English kebab; name ≤ 80 (quest names stay ENGLISH in TR, Kaze 2026-12-16); location ≤ 120 starting "NativeMinds. …" for work quests; summary ≤ 200 (one playful line); headlineMetric ≤ 40 (the amber number); bodyMd (1 paragraph, first person, concrete); facts {heading "On the record"/"Kayıtlarda", 3–7 items term ≤ 80 / detail ≤ 400}; builtWith or null; seoTitle null; seoDescription ≤ 155; demoContent), `loot` (next free `l<n>` key — NEVER rename or reuse a loot key, saved games point at them; tier; icon; en/tr name + value ≤ 160).
3. Add it to `ADDED_QUESTS` and `DUNGEON`; add its loot key to `LOOT_ORDER`.
4. Dungeon math: desktop grid is 12 columns × 5 rows (`src/styles/shell.css .map`, rows `minmax(150px, 1fr)`, the floor scrolls when short). Allowed spans: 3, 4, 5, 7. Every row must sum to 12 INCLUDING the Sealed Door (span 3, always last). Current rows: [forge 7, catapult 5] [dna 4, scrying 4, babel 4] [mcp 3, watch 3, night 3, treasury 3] [workshop 5, guild 4, leanbot 3] [mimario 3, social 3, medi 3, door 3]. A 16th quest needs a 6th row: add `grid-template-rows: repeat(6, …)` and rebalance. Update the span list in `src/server/data/seed-source.test.ts`.
5. Demo: key in `DEMO_KEYS` (before "none"), schema file, union entry, registry entry, migration. Build the demo per `demo-brief.md`: all copy from content (EN+TR), shared scheduler only (`onFrame`/`anim`/`wait` from `demos/shared.ts`, `useDemoScope`), no innerHTML, DPR ≤ 2, no per-frame layout reads, reduced-motion path, real buttons ≥ 44 px, one `aria-live` status, canvas `role="img"` + label, no overflow at 360 px, CSS Module for local styles (global `.wall` etc. are taken — prefix your classes), honest `note` line ("The counts are real. Which dot goes where is not."). Component ≤ ~350 lines (split into files beyond that), logic in `model.ts` with unit tests, `content.test.ts` parsing both languages.
6. Icon: 12 strings × 12 chars, `#` solid, `+` 45 % tone, `.` empty, readable at 52–88 px, same family as `forge`/`dna`/`night`. Add to `PIX` and `ICON_KEYS`.
7. Related buttons on the Creative Factory: `forge` demo `related` (EN in `edits.ts`, TR in `tr.ts`) if the quest belongs there.
8. Counts that tests pin (update all): quests (`seed-source.test.ts` list + spans, `index.test.ts`, `supabase-source.test.ts`, `schemas.test.ts` demo keys), body count in `src/features/quests/ui/body.test.tsx` (quests × 2), loot total in e2e (`game`, `terminal`, `research`, `adforge`: "x/26"-style strings, "of 26", "26 parçadan"), lit rooms in `e2e/shell.spec.ts` + `e2e/terminal.spec.ts` (quests + door), `e2e/quests-added.spec.ts` (add the quest), `e2e/terminal.spec.ts` `quests` button count.
9. `npm run db:extract` → `npx tsc --noEmit && npx eslint . && npx vitest run` → `npm run build` → screenshots (Dungeon + the quest window, 1440×900 and iPhone 13, EN + TR) → `npx playwright test`.
10. Docs: a P-DEC line in `docs/v2/parity.md` for product decisions.
11. Ship: `supabase db push` (migration) → seed the live DB → THEN push code (see kazeai-content "Live DB").

## DON'T
- Don't put new English into `scripts/prototype/en.ts` (it is verified verbatim against the frozen prototype; the agent that tried got a hard failure). Use `added/` or `rewrites.ts`. Never weaken `verify.ts`.
- Don't let a demo import another demo's folder; copy small helpers.
- Don't show numbers in a demo that aren't in the quest's facts; toy data must be labelled.
- Don't hard-code copy in components; don't add a second rAF loop; don't use `localStorage` directly (game state goes through `src/features/loot/model/game.ts`, persisted `kazeos:game` v1, add fields with safe defaults).
- Don't translate quest names in TR (decision). Don't rename slugs of live quests (SEO); if you must, add a redirect.
- Don't push before the live DB is seeded when a schema/enum changed.
