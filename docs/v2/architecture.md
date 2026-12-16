# KazeOS v2: architecture contract

Every implementer (human or agent) follows this document. Product decisions are in
`docs/v2/brief.md`. The full plan is `~/.claude/plans/encapsulated-watching-star.md`.
The source of truth for behaviour is the frozen prototype in `docs/v2/prototype/` (main
page `v2-b-wild.html`). The acceptance contract is `docs/v2/parity.md` (519 items,
including the decisions section).

## 0. Non-negotiables

- **Parity.** Every item in `parity.md` works exactly as in the prototype, except for the
  items in its "Decisions" section. Port the prototype's algorithms, numbers, timings,
  copy and pixel art **as-is** before refactoring. "Looks similar" is not parity.
- **No `innerHTML` / `dangerouslySetInnerHTML` with content.**
  - Content is rendered through JSX.
  - ASCII art goes to `<canvas>` or `textContent`.
  - Static, code-owned SVG strings (pixel icons) may be rendered through a single audited
    helper (`features/os/ui/PixelIcon.tsx`).
- **Strict TS.**
  - No `any`, no non-null `!` assertions on data (narrow instead).
  - `noUncheckedIndexedAccess` is on.
- **Server/client split.**
  - Server Components by default; `"use client"` only for interactive leaves.
  - Content text is rendered on the server as semantic HTML (SEO).
- **Performance budget** (see the plan):
  - Heavy engines load lazily (`next/dynamic`, ssr:false, or `import()` on intent).
  - One rAF scheduler.
  - Canvases pause when off-screen or hidden.
  - DPR ≤ 2.
  - No per-frame layout reads.
- **Code style.** Prettier (80 columns, double quotes, semicolons). Run
  `npm run format` before finishing.

## 1. Directory layout (`src/`)

```
app/[locale]/                root layout (html lang via next/root-params)
app/[locale]/(os)/           desktop shell layout + content routes (server-rendered)
app/admin/                   admin root layout (Tailwind) — English only
engine/                      framework-free core (no react/next imports — ESLint-enforced)
  scheduler.ts  bus.ts  signals.ts  lifecycle.ts  rng.ts  math.ts  canvas.ts
features/<name>/engine/      framework-free engine for a feature
features/<name>/ui/          React components ("use client" where needed)
features/<name>/model/       zustand stores / pure logic
content/                     zod schemas: single source of truth for content shapes
server/data/                 'server-only' cached content reads (seed | supabase source)
server/actions/              'server-only' admin mutations
server/markdown/             markdown → React pipeline
lib/                         env, supabase clients, urls, small utils
styles/                      tokens.css + base.css + per-feature CSS
```

Feature names: `os` (shell, floors, bars, status line), `windows`, `alba`, `sky`, `dice`,
`mordor`, `loot` (loot + world level), `quests` (+ `demos/<demo_key>`), `ad-forge`,
`terminal`, `ascii-fx`, `love`, `research`, `admin`.

## 2. Engine contract (`src/engine`)

```ts
// lifecycle.ts — every engine is a factory
export interface Engine { destroy(): void }
export type EngineFactory<O> = (host: HTMLElement, opts: O) => Engine;
// All DOM listeners go through one AbortController: addEventListener(…, { signal }).

// scheduler.ts — the ONLY requestAnimationFrame owner
export function onFrame(cb: (dt: number, now: number) => void, opts?: { priority?: number; element?: Element }): () => void;
// Pauses when document.hidden, and per-callback when `element` is off-screen
// (IntersectionObserver). dt is clamped (max 50ms).

// bus.ts — typed event bus, `on` returns an unsubscribe function
export function createBus<M extends Record<string, unknown>>(): {
  on<K extends keyof M>(k: K, fn: (p: M[K]) => void): () => void;
  emit<K extends keyof M>(k: K, p: M[K]): void;
};
// The app-wide bus lives in features/os/model/bus.ts with ONE EventMap type covering
// every prototype event (open, close, loot, rolled, crit, panic, reboot, fed, made, ship,
// say, moon, train, router, rmrf, lab-run, clock, cat events…). Payloads are normalized
// (e.g. rolled: { n: number; source: "moon" | "popup" | "terminal" | "quest"; forced: boolean }).

// signals.ts — reactive values with subscribe(); usable from React via useSyncExternalStore
export const reducedMotion: Signal<boolean>;   // live matchMedia change listener
export const viewport: Signal<{ w: number; h: number; small: boolean }>; // small = innerWidth <= 760
export const pageVisible: Signal<boolean>;

// rng.ts — seeded mulberry32: createRng(seed) → () => number
```

The React bridge lives in `features/os/ui/hooks.ts`:

- `useEngine(factory, opts, deps)`: mounts on a ref and destroys on unmount. Must be
  Strict-Mode safe.
- `useSignal`
- `useBusEvent`

Engines never import React and never set React state directly. They communicate only
through the bus, stores (`store.getState()` / `setState()`) and callbacks.

## 3. State (zustand v5, `features/*/model`)

- **`windows` store.**
  - `tabs: Tab[]` (max 5, max 4 when small), `activeId`, `floor: 0|1|2|3`
    (Roof/Desk/Dungeon/Lab).
  - Each `Tab` is `{ id, kind: "route" | "app", href?, app? }`.
  - Route tabs mirror the URL. App tabs are terminal / adforge / alba / road / friend.
- **`game` store**, persisted via `persist` with key `kazeos:game`, `version: 1`,
  `skipHydration: true`, rehydrated in an effect after mount:
  - `loot: string[]` (loot keys)
  - `world: 0..5` (plus its bump bookkeeping)
  - `secrets: string[]`
  - `door: boolean`
  - `coat`
  - `fed: number`
  - `rollsSinceCrit: number`
  - `reset()`
- **`terminal` store**: history, active session.

## 4. Routing (window = route)

- `app/[locale]/(os)/layout.tsx` renders the persistent shell: sky, floors, top bar,
  bottom bar, Alba, WindowHost.
- Content routes render their window body on the server:
  - `quests/[slug]`
  - `research/[slug]`
  - `about`
  - `cv`
  - `contact`
  - `archives` (timeline)
  - `inventory`
- `(os)/page.tsx` is the desk with no window open. The quest list is the Dungeon floor,
  and the Lab is the research list (`research/page.tsx` opens the Lab floor).
- `WindowHost` shows route content inside the window frame, and clicking uses `Link`.
  Tool windows (terminal, Ad Forge, etc.) are client-only app tabs with no route.
- Section segments are English for every locale. Content slugs are per locale (from the
  data).
- Every page exports `generateMetadata` built with `pageMeta()` (see SEO in the plan).

## 5. Content model

All user-visible content comes from the data layer, per locale. UI chrome strings come
from `messages/<locale>.json` (next-intl). Code-owned assets (pixel icon matrices,
palettes, engine numbers) stay in code.

- **`content/` zod schemas:**
  - `profile`, `link`, `quest` (+ `demoContent` as a discriminated union on `demoKey`),
    `lootItem`, `timelineEntry`, `skill`, `post`
  - `contentBlocks` (one schema per block key: `dice.notes`, `terminal.fortunes`,
    `terminal.catLines`, `terminal.quips`, `terminal.help`, `terminal.cv`, `adforge.copy`,
    `love`, `friendDoor`, `boot.lines`, `world.levels`, `alba.lines`, `status.lines`,
    `notFound`, …)
  - Types are inferred from these schemas (`z.infer`).
- **`server/data/`**: one function per need, e.g. `getProfile(locale)`,
  `getQuests(locale)`, `getQuest(locale, slug)`, `getPosts(locale)`,
  `getPost(locale, slug)`, `getBlock(locale, key)`, `getAlternates(entity)`.
  - Each is wrapped in `"use cache"` + `cacheLife(...)` + `cacheTag(...)`. The life is
    "max", except that reads filtered on `publishedAt` expire when the next scheduled
    translation goes live (`server/data/schedule.ts`, SQL `next_publish_at()`).
  - It reads from the source selected by `CONTENT_SOURCE`:
    - `seed`: the validated JSON in `supabase/seed/*.json`; the default for local and
      preview.
    - `supabase`: the cookie-less public client.
  - Both sources return the SAME zod-parsed types. Callers never know which source ran.
- **DB** (`supabase/migrations/`): base tables + `*_translations` (`PK(entity_id, locale)`,
  `UNIQUE(locale, slug)`), `locales`, `content_blocks(key, locale, data jsonb)`, enums,
  CHECKs, RLS (anon reads published only; writes only when `is_admin()` =
  `app_metadata.role = 'admin'`), and Storage buckets `media` and `documents`.

## 6. Styling

- `styles/tokens.css` holds the prototype's CSS variables. Feature CSS is ported from
  `docs/v2/prototype/kazeos/*.css` into `src/styles/` (global, imported once by the
  `(os)` layout) or into CSS Modules where a selector is local to a component.
- Keep the prototype's class names where practical; it makes parity review easier.
- Fonts: self-hosted woff2 from `docs/v2/prototype/kazeos/fonts`, copied into
  `src/app/fonts/` and loaded with `next/font/local`, latin + latin-ext.
  - Jersey10: display.
  - IBM Plex Sans 400/600: text.
  - IBM Plex Mono 500: mono.
- Admin uses Tailwind 4 only.

## 7. i18n rules

- Locales: `en` (default), `tr`. Read the locale with `next/root-params` in Server
  Components.
- **Server Actions, Route Handlers, sitemap/robots/opengraph-image must pass the locale
  explicitly.**
- A client component gets the strings it needs as props or a small
  `NextIntlClientProvider` subset. Never send the whole catalogue.
- Every new key is added to BOTH `messages/en.json` and `messages/tr.json`. A unit test
  enforces equal keys. Turkish is natural Turkish, not literal.

## 8. Definition of done (per task)

1. `npx next typegen && npx tsc --noEmit && npx eslint . && npx vitest run` all pass.
2. `npm run build` passes. Content routes are ○ or ◐, never ƒ, unless justified.
3. Each covered `parity.md` item is behaviourally verified (production server + CDP
   script, see `scripts/verify/`), then checked off with a one-line evidence note.
4. No console errors and no JS exceptions; mobile is checked via CDP device emulation
   (`scrollWidth == innerWidth`). See `tasks/lessons.md`.
5. Prettier has been run.
