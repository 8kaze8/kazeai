# Brief: build one quest demo for KazeOS v2

You are building ONE interactive quest demo for Kadir Zeyrek's ("Kaze") portfolio, KazeOS v2: a retro pixel "desktop OS" site (Next.js 16, React 19, TS strict, React Compiler). Quests are D&D-flavoured case studies of real work; each quest window shows facts plus a small playful interactive demo that *shows* what the system does. Quality bar: delightful, clear in 10 seconds, no AI slop, works on a 360px phone, keyboard and screen-reader friendly, honest (never invent facts).

## Where
- Repo: `/Users/kaze/Projeler/kazeai-v2` (NEVER use the copy under ~/Desktop). Branch v2. Do NOT commit, push, run `npm run build`, `next dev/start`, `npm run db:extract` or `db:seed`. Other agents are working in the same tree on other demos at the same time.
- You own ONLY these files (create/edit freely):
  - `src/content/demos/<key>.ts` — the zod schema `<key>DemoSchema` for the demo's copy (currently an empty placeholder). Import helpers from `@/content/common` (`text(max)`, `template(...)`; relative parent imports are lint errors in src/content) like `src/content/demo.ts` does.
  - `src/features/quests/demos/<key>/` — `<Name>Demo.tsx` (a stub exists; keep its export name and the `demo.demoKey` guard), `model.ts` (pure logic), `model.test.ts`, a CSS Module (e.g. `<key>.module.css`), `pixel.ts`, and a `content.test.ts` (see below).
  - `scripts/prototype/added/<key>.ts` — ONLY the two `demoContent: {}` values (en and tr). The quest copy around them is final; read it, don't change it.
- Do not edit any other file. If you believe a shared file must change, say so in your final report instead.

## Read first
- `scripts/prototype/added/<key>.ts` — your quest: its facts are the ONLY numbers you may show. Everything illustrative must be labelled as such in a short `note` line (house style: "The counts are real. Which dot goes where is not.").
- `src/content/demo.ts` — how existing demo schemas look (`text()`, `template()`, counts as numbers).
- `src/features/quests/demos/shared.ts` — `useDemoScope`, `anim`, `ctxOf` etc. Use them: the shared rAF scheduler (`onFrame` from `@/engine/scheduler`) is the only animation loop allowed; scope timers via the demo scope (`s.timeout`, `s.interval`) so hidden tabs stop cleanly.
- Two reference demos: `src/features/quests/demos/watch/` (canvas + DOM) and `src/features/quests/demos/leanbot/` (DOM, timers). Also look at `dna/` and `mcp/`. Their CSS lives in `src/styles/quests.css` (look at the classes they use: `.demo`, buttons `.btn`, `.btn.main`, headings, `.note`, etc. — reuse these global classes where they fit, put the rest in your CSS Module).
- `src/styles/tokens.css` — colours and fonts (`--cyan`, `--amber`, `--ink`, `--line`, `--display` = Jersey 10 pixel font, `--mono`). Pixel aesthetic, hard edges, no gradients-for-the-sake-of-it, no glassmorphism, no emoji.
- `scripts/prototype/tr.ts` header — Turkish style rules (natural Turkish, not literal; dev words like pipeline/agent/workflow stay English).

## Rules
- Every user-visible word and number comes from the demo content (both `en` and `tr`); no hard-coded copy in components. Placeholders `{n}` via `template()`.
- No `innerHTML`/`dangerouslySetInnerHTML`. Canvas DPR ≤ 2. No per-frame layout reads. Honour reduced motion (`reducedMotion` signal from `@/engine/signals`, or `anim` which already does): the demo must still make sense without animation.
- a11y: real `<button>`s, visible focus, an `aria-live="polite"` status line, canvases get `role="img"` + `aria-label` from content.
- Mobile: no horizontal overflow at 360px; touch targets ≥ 44px.
- Strict TS, no `any`, no `!` on data. Prettier (80 cols, double quotes). Keep it focused: one demo, roughly 150–350 lines of TSX, logic in `model.ts` with unit tests.
- `pixel.ts`: `export const PIXEL = [ ...12 strings of 12 chars... ] as const;` — a 12×12 icon for the quest's Dungeon room, `#` solid, `+` 45 % tone, `.` empty, same family as `src/features/os/ui/pixels.ts` (look at `forge`, `dna`, `watch`). It must read at 52–88px.
- `content.test.ts`: import your quest from `scripts/prototype/added/<key>` and assert `<key>DemoSchema.parse(...)` passes for both `en` and `tr` demoContent.

## Verify before you report
`npx vitest run src/features/quests/demos/<key>` passes; `npx tsc --noEmit` shows no errors in YOUR files (ignore other agents' in-progress files); `npx eslint <your files>` clean; `npx prettier --write <your files>`.

## Report (final message, short)
What the demo does (3–5 lines), the files you touched, anything you could not do, and any shared-file change you need from me.
