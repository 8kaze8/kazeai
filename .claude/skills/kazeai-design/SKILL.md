---
name: kazeai-design
description: The visual language, voice and front-end rules of kazeai.dev (KazeOS v2) — use whenever building or changing any UI, animation, demo, easter egg, CSS, icon, copy tone, or reviewing how something looks/feels. Tokens, fonts, pixel art, motion, Alba, accessibility, mobile, performance budgets and the house voice in EN/TR.
---

# KazeOS look, feel and voice

KazeOS is a retro-futuristic pixel desktop OS with four floors (Roof · Desk · Dungeon · Lab), D&D/RPG vocabulary (quests, loot, D20 moon), light LOTR winks (Mordor progress bar, "You shall not pass" 404, "speak friend") and one Skyrim wink (the Word Wall, "FUS RO DAH"). It must make people smile in 3 seconds and think "hire him" when they leave. Content is never locked behind play: Quests, About, CV, Contact are one click away.

Source of truth for behaviour: `docs/v2/prototype/` (frozen "B wild"), `docs/v2/parity.md` (+ its Decisions section), `docs/v2/architecture.md`, `docs/v2/engine-api.md`.

## Visual
- Tokens only: `src/styles/tokens.css` (`--cyan #25f4f4`, `--amber`, `--ink`, `--line`, `--bg`, `--deep`, spacing `--s1…--s7`). Dark teal world (#102222 / #152a2a). Light theme exists — use tokens, never raw hex in components.
- Fonts: Jersey 10 (`--display`, pixel headings/numbers), IBM Plex Sans 400/600 (text), IBM Plex Mono 500 (`--mono`, terminals/logs). Self-hosted; latin + latin-ext (Turkish).
- Pixel art: hard edges, `image-rendering: pixelated`, 12×12 icon family in `src/features/os/ui/pixels.ts` (`#` solid, `+` 45 % tone) rendered via `PixelIcon` (the only audited SVG path). Canvas art at integer scales, DPR ≤ 2.
- BANNED (AI slop look): gradient heroes, glassmorphism, card grids with soft shadows, stock icons, emoji, "Hi, I'm X 👋", rounded pastel SaaS UI. Buttons are `.btn` / `.btn.main` (cyan block), square.
- Global CSS is the prototype's (class names kept for parity) in `src/styles/*.css`; new self-contained UI uses a CSS Module. Name-clash risk: `.wall`, `.room`, `.lab`, `.row`, `.note`(only inside `.lab`) are taken — prefix (`.wordwall`, `.ww-*`).

## Motion
- One rAF owner: `onFrame` from `src/engine/scheduler.ts` (pauses on hidden tab / off-screen). Engines are framework-free factories `create(host, opts) → { destroy }` with one AbortController; React bridges via `useEngine`, `useSignal`, `useBusEvent`. No setInterval animation loops, no per-frame `getBoundingClientRect`.
- Springy, physical, short. Every effect has a reduced-motion path (`reducedMotion` signal): no shakes/shockwaves/flying, but the outcome (text, loot, state) still happens.
- Alba: brown tabby, white chest, turquoise collar (`coat=tabby`), skeletal canvas rig (`src/features/alba`), never a sprite sheet, never black (that's a joke in the first post). She may sit on things; she must never cover text people need.

## Accessibility & mobile
- Real `<button>`/`<a>`, visible focus, ≥ 44 px targets, `aria-live="polite"` status lines, canvases `role="img"` + label, roving tablist for window tabs, Esc closes.
- No horizontal overflow at 360/390/1024/1440 px. Mobile: windows cover the tool strip; bottom nav has Quests/About/CV/Contact. Check the Desk hero at 390×844 (long intros push the world meter under the bar).

## Performance budget
Lighthouse mobile ~90–91 (the boot overlay caps LCP; Kaze accepted it — don't "fix" by removing the boot). First-load JS ~169 KB gz; heavy things (terminal, Ad Forge, demos, ASCII shows, shout engine) are lazy. Content routes stay ○/◐ in `next build`, never ƒ.

## Voice (EN and TR)
Short, dry, concrete, a little wit; first person; numbers with their caveats; game words as seasoning ("loot", "quest"), not a costume. One joke per screen at most. Example: "Plan first, launch second. Then the ads fly." / TR: "Önce plan, sonra yayın. Sonra reklamlar uçar." Turkish is natural spoken-professional, "sen", no translated-English syntax. Every new string exists in both languages.

## DON'T
- Don't recreate another game's art/sound/logos (Skyrim/LOTR are word-level references only).
- Don't add third-party scripts (only Vercel Analytics/Speed Insights). Don't use innerHTML with content.
- Don't ship UI you haven't looked at: Playwright screenshots desktop 1440×900 + iPhone 13, EN + TR, then Read them.
