# KazeOS v2 — Feature-parity checklist (prototype → production)

Source of truth: `docs/v2/prototype/v2-b-wild.html` + `docs/v2/prototype/kazeos/*.js|*.css` + `docs/v2/prototype/content/`.
Rule: everything below must exist and behave the same in the new site. Each item is one testable behaviour.
"B" = `v2-b-wild.html` (the target). Paths in backticks are relative to `docs/v2/prototype/`.
"Desktop" = viewport > 760px, "mobile" = ≤ 760px (`KOS.small()`), "RM" = `prefers-reduced-motion: reduce` (`KOS.still`).

## Decisions on ambiguous prototype behaviour (Kaze + Claude, 2026-12-16)

These override a literal copy. They are part of the parity contract.

**Kaze's decisions**
- [x] P-DEC-01 **Old Alba interactions are added** to the new skeletal Alba, and every prototype behaviour stays: — ✓ P3: prod CDP: hover→curious 1.0; click1 "mrrp", click2 "Mrrow?", click3 "HISSSS! 😾" + `.alba-aura` 5 s; mouse+touch drag held→air→land; sway oscillation measured (±0.43 rad, damped)
  - drag and drop, swinging on the spring physics
  - double click → "Mrrow?"
  - hover → curious look
  - triple click (within 2s) → angry mode "HISSSS! 😾" with a red aura for 5s
- [ ] P-DEC-02 `/cv.pdf` = `~/Downloads/Kadir-Zeyrek-Resume.pdf` **as is**. It goes to the Storage `documents` bucket and is replaceable from admin.
- [x] P-DEC-03 Loot, world level, discovered secrets, door state and coat are **persisted** (localStorage, versioned, with a "reset progress" control). — ✓ P4: e2e game.spec: loot 2/18 + world level survive reload; Loot window "Reset progress" (confirm) → 0/18, level 0, door closed; door stays open after reload

**Prototype bugs: fixed, not copied**
- [x] P-DEC-04 The status line (`.side`) is also visible at ≤1180px (tablet/mobile placement), so cat lines, tips, "Your ad is on the moon." and feeding quotes reach everyone. — ✓ P4: e2e floors.spec on 1440 and 390; measured at 761/1024/1180 (bottom-right, clear of hero) and phones (under the hero, sky-top backing over the moon)
- [x] P-DEC-05 Mobile: each tab can be closed on its own; Esc on desktop keeps its current behaviour. — ✓ P4: mobile keeps the × on the current tab; e2e windows.spec (mobile project) closes a tab on its own, URL follows
- [x] P-DEC-06 Mobile: swipe up/down changes floors (in addition to the lift buttons). — ✓ P4: e2e floors.spec (CDP touch events, 390×844): swipe up → Dungeon (/en/quests), swipe down from the top of the Dungeon list → Desk; respects inner scroll
- [x] P-DEC-07 The TOC shows minutes left (the styled-but-unused `.toc .left` is implemented). — ✓ P7: `.toc p.left` (desktop) and `.toc-b .left` (≤1000) show “N min left” (minutes from read_time × remaining text), “The end” at the bottom; e2e research.spec (EN + TR “dk kaldı”)
- [x] P-DEC-08 The love uptime counter works for any date: no stalled interval at 0, and it counts days correctly across the date. — ✓ P6: unit daysTogether + love.ts: refresh starts after the count-up, also at 0 (engine-api §12 deviation 3)
- [x] P-DEC-09 URLs always reflect the active window: every content window is a real route; tab switch/close updates the URL. This replaces the stale `#lab/<slug>` hash. — ✓ P4: every content window is a route; e2e windows.spec: open/switch/close/Back/Forward keep URL and tabs in step; app tabs → floor URL

**Kept as designed**
- The D20 pity rule.
- "Quests" moves to the Dungeon floor; the 404 "Back to the quest log" goes to the Dungeon.
- The boot overlay: any input dismisses it.
- The dice location depends on whether a window is open.
- Opening a window stops a running terminal show.
- The 12h LeanBot "Before" timer.

**Not ported:** code that is dead in B (see "Not in B").

## Summary (item count per area)

| Area | Prefix | Items |
|---|---|---|
| Boot / reboot | `P-BOOT` | 12 |
| Mordor bar component | `P-MDR` | 15 |
| Layout, floors, chrome | `P-LAY` | 27 |
| Wake-the-world meter | `P-WORLD` | 12 |
| Navigation & routing | `P-NAV` | 6 |
| Headline / motto | `P-HEAD` | 12 |
| Sky | `P-SKY` | 9 |
| Moon (D20) | `P-MOON` | 10 |
| Alba | `P-ALBA` | 37 |
| Feeding | `P-FEED` | 10 |
| Dice, crits, panic | `P-DICE` | 20 |
| Loot | `P-LOOT` | 11 |
| Window manager | `P-WM` | 18 |
| Dungeon rooms & quest shell | `P-Q` | 7 |
| Quest: Creative Factory | `P-QF` | 15 |
| Quest: Creative DNA | `P-QD` | 6 |
| Quest: Summoning Circle (MCP) | `P-QM` | 7 |
| Quest: Watchtower | `P-QW` | 4 |
| Quest: LeanBot | `P-QL` | 4 |
| Quest: Mimario | `P-QMI` | 4 |
| Quest: Social Media Agent | `P-QS` | 4 |
| Quest: Medi AI | `P-QME` | 3 |
| Sealed Door & secret files | `P-DOOR` | 5 |
| About, CV, Contact, Timeline, Alba file, progress.bar | `P-VIEW` | 16 |
| Ad Forge | `P-AD` | 19 |
| Terminal shell, palette, chips, pipes, shows | `P-TERM` | 39 |
| Terminal command registry | `P-TCMD` | 32 |
| hackkaze | `P-HACK` | 9 |
| love | `P-LOVE` | 12 |
| Research Lab list | `P-LAB` | 14 |
| Post reading view | `P-POST` | 25 |
| Easter eggs | `P-EGG` | 10 |
| Accessibility | `P-A11Y` | 11 |
| Reduced motion | `P-RM` | 13 |
| Responsive / mobile | `P-MOB` | 19 |
| Copy inventory | `P-COPY` | 15 |
| Assets & tokens | `P-ASSET` | 8 |
| Not in B (reference only) | `P-NOTB` | 10 |
| **Total (B contract)** | | **500** |
| Total incl. reference section | | 510 |

---

## 1. BOOT — first load and reboot

- [x] P-BOOT-01 On first load a full-screen dark overlay (`--night` #081212, z 1280) shows a Mordor walk bar ("mid" size, 4px pixels, max 560px wide, centred) labelled **"Waking the cat"**, without a percentage. `kazeos/mordor.js` `KOS.mordorBoot`, `mordor.css .md-boot` — ✓ P3: prod CDP screenshot vs prototype at 800 ms (identical scene, "Waking the cat", no %)
- [ ] P-BOOT-02 The boot bar is real progress: it advances to 80% as the 13 page scripts finish loading (`n/13*0.8`). `mordor.js mordorBoot tick` (`KOS.mordorBoot(13)` in `v2-b-wild.html`)
- [x] P-BOOT-03 After `DOMContentLoaded` + fonts ready (or 1.5 s, whichever first) the bar goes to 100% (ring-drop moment, see P-MDR-08) and the overlay fades out (200 ms opacity) no earlier than 1350 ms after boot start. `mordorBoot fin` — ✓ P3: prod CDP: fade starts 1387 ms after nav (≥1350), removed 208 ms later
- [ ] P-BOOT-04 Any `pointerdown`, `keydown` or `wheel` (captured) dismisses the boot overlay immediately. `mordorBoot off`
- [ ] P-BOOT-05 Hard timeout: the boot overlay is always gone after 4 s. `mordorBoot setTimeout(off,4000)`
- [x] P-BOOT-06 Boot is skipped entirely when the URL hash starts with `#lab` (deep link to Research Lab / a post). `mordorBoot /^#lab/` — ✓ P4: deep links into the Lab (/…/research*) skip the boot walk; e2e shell.spec
- [x] P-BOOT-07 Boot overlay is an ARIA `progressbar` named "Loading KazeOS" with `aria-valuenow`/`aria-valuetext` ("NN%. Waking the cat"). `KOS.mordor aria()` — ✓ P3: prod CDP: role=progressbar, aria-label "Loading KazeOS", valuetext "100%. Waking the cat"
- [ ] P-BOOT-08 RM: boot never animates to 100%; overlay is removed instantly at "fin". `mordorBoot fin if(still)`
- [x] P-BOOT-09 Reboot overlay: after leaving a kernel panic (P-DICE-20) a full-screen overlay shows a cyan paw icon (132px) that "presses" twice, heading **"Alba is holding / the power button."** and a Mordor bar named "Restarting" (no %), set straight to 100%. `v2-b-wild.html KOS.on('reboot')`, `.boot`, `@keyframes press` — ✓ P3: prod CDP screenshot after panic exit (paw, two lines, "Restarting" bar)
- [x] P-BOOT-10 Reboot overlay disappears after 1.5 s or on click; it is not shown at all under RM. `v2-b-wild.html KOS.on('reboot')` — ✓ P3: prod CDP: gone after 1.5 s, click dismisses, not shown under emulated RM
- [x] P-BOOT-11 Document `<title>` is "KazeOS · Kadir Zeyrek (Kaze)", `lang="en"`, meta description "Kadir Zeyrek (Kaze), Creative Technologist and MarTech AI Engineer. Product Brain, Developer Hands.", `theme-color` #0a1717, `viewport-fit=cover`. `v2-b-wild.html <head>` — ✓ P4: /en head: title "KazeOS · Kadir Zeyrek (Kaze)", lang en, description from profile.seoDescription, theme-color #0a1717, viewport-fit=cover (Playwright read)
- [x] P-BOOT-12 When the browser tab is hidden the title changes to **"Alba is judging your other tabs"** and is restored on return. `play.js visibilitychange` — ✓ P4: e2e shell.spec (emulated visibilitychange): title swaps and is restored

## 2. MDR — the Mordor progress bar component ("the one progress bar KazeOS has")

- [x] P-MDR-01 Pixel-art scene: Shire hill with a door/window on the left, road with dashed track, a walker (hooded traveller with lantern/staff, 3 leg frames) and Mount Doom on the right; all sizes are multiples of `--px`. `mordor.js art/TOP/LEGS/SHIRE/DOOM/BIG`, `mordor.css` — ✓ P3: SVG path data hash of the full bar identical to prototype `road` view
- [x] P-MDR-02 Three sizes: `full` (4px, 5px > 760px, 3px ≤ 480px; dark sky band with 5 pixel stars; big 32px Jersey percentage), `mid` (3px), `thin` (2px, single line with amber label to the right, smaller volcano `DOOM`). `mordor.css .md-full/.md-thin` — ✓ P3: full and thin SVG hashes identical to prototype; mordor.css verbatim; mid in boot screenshot
- [x] P-MDR-03 Walker follows the target value on a "short lead" (spring/velocity capped), legs cycle frames 1-0-2-0 by distance walked, bobs 1px on steps, faces backwards (mirrored) when progress decreases. `mordor.js step` — ✓ P3: unit (MordorBar.test: md-back walking back, frames) + CDP pose frames
- [x] P-MDR-04 Trail behind the walker turns cyan (dashed `md-done` clip); remaining track stays `--line`. `mordor.js put` — ✓ P3: prod CDP screenshot vs prototype (cyan trail)
- [x] P-MDR-05 Optional campfires (`camps`): N−1 fires evenly along the road, unlit (grey wood) until the walker passes, then lit (amber flame). `mordor.js .md-camp.on` — ✓ P3: unit + CDP: 4 of 4 fires `.on` at 100 % (5 camps)
- [ ] P-MDR-06 Optional percentage text (`pct`) shows `NN%` in cyan tabular numerals; label text on the left; when both are empty the text row is hidden. `mordor.js say/put`, `.md-mute`
- [x] P-MDR-07 `fly()` = "the eagles": an eagle (2 flapping frames, 260 ms) appears above the walker, walker lifts 5px, moves faster (max .9) — arriving by eagle does NOT trigger arrival unless `eaglesCount`. `mordor.js fly/arrive`, `.md-air` — ✓ P3: unit + CDP: `md-air` while flying, no `md-fin` without eaglesCount, arrival with it
- [x] P-MDR-08 The "100% moment": once per real arrival a ring arcs from the walker into the crater (620 ms), the lava turns amber, a flame flares up (420 ms after 560 ms), 5 ash pixels fly out; `onArrive` fires 620 ms later. Going below 100% re-arms it. `mordor.css .md-fin`, `@keyframes md-ring/md-flame/md-ash` — ✓ P3: unit: md-fin + onArrive exactly 620 ms, once, re-armed below 100; CDP screenshot (lit lava, flame)
- [x] P-MDR-09 `down(true)` = "lantern out": walker lies down rotated −90°, 75% opacity, lantern goes grey; `down(false)` restores. `mordor.css .md-down` — ✓ P3: unit + CDP: `md-down` toggled, CSS verbatim
- [x] P-MDR-10 `reset()` jumps instantly back to the Shire (no walking), clears arrived/eagle/down states. `mordor.js reset` — ✓ P3: unit: reset clears fin/down/air, progress 0
- [x] P-MDR-11 Component is `role="progressbar"` with min 0/max 100, `aria-valuenow`, `aria-valuetext` "NN%. <label>", `aria-label` = option `name`. `mordor.js aria` — ✓ P3: unit: role, min/max, valuenow, valuetext "NN%. label", aria-label
- [x] P-MDR-12 RM variant (`md-still`): bar jumps directly to value, no ring/flame/ash animation, still picture stays correct (lit lava at 100%). `mordor.js wake if(still)`, `.md-fin:not(.md-still)` — ✓ P3: unit + live CDP: `md-still` follows RM, set() jumps (translateX 62 %)
- [x] P-MDR-13 Text variant for terminals: `[🧙‣‣‣···🌋] NN%` with `‣` cyan, `·` dim, emoji in colour font; volcano glows coral at 100%. `KOS.mordor.text/plain/html`, `.md-e/.md-on/.md-off/.md-hot` — ✓ P6: e2e terminal.spec: md-on/md-off/md-hot spans, emoji font (mordor.css)
- [x] P-MDR-14 Quips by threshold: 0 "Leaving the Shire. Forgot nothing, probably." · 16% "Second breakfast. Build cache is warm." · 36% "Avoiding the mines. Entering the mines." · 56% "One does not simply ship to prod." · 82% "99%. It has been 99% for a while." · 100% "Delivered. The ring is in, the build is green." `mordor.js QUIPS` — ✓ P3: unit (text.test: every threshold)
- [ ] P-MDR-15 (P6: terminal `walk` and hackkaze "walking to the mainframe" use the shared `mordorParts` text bar ✓; Ad Forge/Factory/MCP are P5, post road P7) Every place the bar is used in B: boot (P-BOOT-01), reboot (P-BOOT-09), progress.bar window (P-VIEW-13..16), Ad Forge pipeline (P-AD-12), Creative Factory pipeline (P-QF-05), MCP "Servers called" (P-QM-06), post reading road (P-POST-09), terminal `walk` (P-TERM-33), hackkaze "walking to the mainframe" (P-HACK-04). Each must use the same component/art.

## 3. LAY — layout, floors, camera, chrome

- [x] P-LAY-01 The world is one tall tower of 4 floors (top → bottom): **Roof** (0), **Desk** (1), **Dungeon** (2), **Research Lab** (3). Page loads on Desk. `v2-b-wild.html .tower .f0–.f3`, `lab.css .f3` — ✓ P4: four floors in one tower, a load of / lands on the Desk (data-scene 1); deep links land where the content lives (e2e floors.spec)
- [x] P-LAY-02 Moving floors is a camera move: tower translates by 100vh per floor with 820 ms `cubic-bezier(.6,0,.15,1)`; sky canvas and moon move with their own parallax offsets per floor. `--cam`, `[data-scene] .tower/#sky/.moon` — ✓ P4: page.css/lab.css ported verbatim (tower translate per floor, --cam); screenshots identical to the prototype on all four floors
- [x] P-LAY-03 Only the current floor is interactive; the others are `inert`. `go()` `floors.forEach(f=>f.inert=i!==n)` — ✓ P4: e2e floors.spec: only the current floor lacks `inert`
- [x] P-LAY-04 Lift (floor switcher) in the top bar, right side: 4 buttons **Roof** (moon icon), **Desk** (desk icon), **Dungeon** (quests icon), **Lab** (flask icon); current one is cyan with `aria-current=true`; text labels hidden ≤ 1180px (icons only). `v2-b-wild.html .lift` — ✓ P4: lift buttons with aria-label/aria-current; labels hidden ≤1180 (screenshots 1440 vs 1024); e2e floors.spec
- [x] P-LAY-05 Mouse wheel / trackpad switches floors one at a time (≥ 12 delta, 1 s cooldown), ignored when the pointer is over a window, panic screen or dice popup. `addEventListener('wheel')` — ✓ P4: e2e floors.spec: one floor per notch, 1 s cooldown, ignored over the window
- [x] P-LAY-06 Wheel respects inner scroll: if the current floor has a scrollable `.scroll` area that is not at its top/bottom edge, the wheel scrolls it instead of switching floor. `wheel handler s.scrollHeight>…` — ✓ P4: Playwright 900×700: wheel over the scrollable Dungeon scrolls it (scrollTop 150) and stays on floor 2
- [x] P-LAY-07 `PageDown` / `PageUp` switch floors (only when no window is open). `keydown PageDown/PageUp` — ✓ P4: e2e floors.spec PageDown/PageUp
- [ ] P-LAY-08 Other ways to change floor: "Quests" nav/any `data-open="quests"` → Dungeon (P-NAV-04); `lab` route/any `data-open="lab"` → Lab (P-LAB-14); Ad on the moon → Roof (P-AD-17); post `sl` button → Desk (P-POST-15); `#lab…` hash → Lab (P-POST-23).
- [x] P-LAY-09 Changing floor closes any open window (except "quiet" moves from hash/`sl`). `go(n,quiet)` — ✓ P4: Playwright flow: lift → Desk from a quest window closes it (URL /en)
- [x] P-LAY-10 Changing floor makes Alba re-enter: going down she falls in from above, going up she leaps in from below; on the Lab floor she lands on the top post of the pile (78% across) after 700 ms. `go()` `stage.enter`, `alba.js enter` — ✓ P4: Playwright (motion): Lab via lift → Alba lands on the top post of the pile (screenshot); enter(n>was) wired per engine-api §5 checklist
- [x] P-LAY-11 Entering Roof, Dungeon or Lab counts as a world "bump" (`floor0/2/3`). `go()` `w.bump('floor'+n)` — ✓ P4: world level rises on floor moves (Playwright flow: floor0/2/3 bumps)
- [x] P-LAY-12 Roof floor content: sign "The moon is a D20." (Jersey, big), lead "Go on, throw it. It always lands on something true, except when it lands on a one.", buttons **Throw the moon** (rolls) and **Project an ad on it** (opens Ad Forge); pixel roof tiles + chimney along the bottom. `.f0 .sign`, `.roof` — ✓ P4: Roof screenshot 1440 and 390 identical to the prototype; Throw → throwDie, Project → Ad Forge tab
- [x] P-LAY-13 On Roof the moon is enlarged (scale 1.22) and shifted left; Alba's floor is the roof top (66px above the bottom bar). `[data-scene="0"] .moon`, `floor()` — ✓ P4: Roof screenshots identical (moon ×1.22 shifted, Alba on the roof top)
- [x] P-LAY-14 Desk floor content: falling-letter motto h1, "Kadir Zeyrek (Kaze)", role line "Creative Technologist & MarTech AI Engineer. I build AI pipelines that run from ad creative to campaign launch. The cat is Alba. She was here first.", the toy switch (Laser/Yarn/Nap), and the status line bottom-right. `.f1 .hero`, `.side` — ✓ P4: Desk screenshots 1440/390 identical; motto/who/role from the profile, toys, status line
- [x] P-LAY-15 Dungeon floor: checker-rock background, 9 quest rooms on a 12-column/3-row grid (spans forge 7, dna 5, mcp/watch/leanbot 4, mimario/social/medi/friend 3). `.f2 .map`, `span` map, `dungeon.css` — ✓ P4: Dungeon screenshots 1440/390 identical (12-col grid, spans from data)
- [x] P-LAY-16 Lab floor: dusty bookshelf wall canvas behind, index card on the left, pile of posts on a wooden bench on the right (see §11). `lab.css`, `lab.js KOS.lab` — ✓ P7: wall canvas + index card + pile on the bench; Playwright screenshots vs prototype (pixel diff) at 1440×900: 0.00 % differing outside Alba
- [x] P-LAY-17 Top bar (48px, `--deep`): logo **KazeOS** (Jersey, cyan), main nav **Quests / About / CV / Contact** with pixel icons (desktop only), lift, clock at far right. `os.js KOS.chrome` — ✓ P4: top bar screenshots identical (+ EN/TR switch); nav links are real links
- [x] P-LAY-18 Main nav buttons show `aria-current` (cyan underline) for the view in the current window tab; any quest view marks "Quests". `wm.js mark` — ✓ P4: e2e windows.spec: nav aria-current follows the active tab; any quest marks Quests
- [x] P-LAY-19 Clock shows local time `HH:MM` (en-GB, 24h), refreshes every 10 s. `os.js tick` — ✓ P4: e2e shell.spec: HH:MM; unit: hobbit meals match os.js for all 24 hours
- [x] P-LAY-20 Bottom tool strip (desktop 56px): left = world meter (§3b); right = tools **Feed Alba** (bowl), **Roll D20** (d20), **Ad Forge** (adforge), **Terminal** (terminal), **Loot** (loot) + amber counter `n/18`. `play.js KOS.strip` — ✓ P4: strip screenshots identical at 1440/390 (deviation: icons-only at 761–1000, see §Shell notes)
- [x] P-LAY-21 Strip Feed → feed flow (P-FEED-01); Roll → `KOS.throwDie()`; Ad Forge/Terminal/Loot open those windows. `play.js data-do` — ✓ P4: Playwright: Feed → "Alba heard that." → eats → Alba: “Acceptable.”; Roll → moon / popup die with a window; Ad Forge/Terminal open their tabs; Loot opens /inventory
- [x] P-LAY-22 Loot counter updates live on every grant. `KOS.on('loot',n)` — ✓ P4: e2e game.spec: counter 2/18 right after opening the Watchtower
- [x] P-LAY-23 CRT scanline overlay over the whole page (20% opacity), reduced to 5% while a post is being read. `.crt`, `lab.css body:has(.frame[data-id^="post-"]) .crt` — ✓ P4: Playwright: .crt opacity 0.2 on the Desk, 0.05 with a post window open
- [x] P-LAY-24 Status line ("side", Desk only, bottom-right, dim, `role=status`): initial text **"Letters are clickable. So is the moon."** `v2-b-wild.html say(...)` — ✓ P4: SSR text "Letters are clickable. So is the moon." (status.lines.initial), role=status
- [ ] P-LAY-25 Status line messages: cat events (P-ALBA-30), world tips (P-WORLD-07), "Your ad is on the moon.", "Alba heard that." (feed), `Alba: “<line>”` (after eating). `say`, `KOS.on('say')`
- [x] P-LAY-26 Self-play demo: 1.9 s after load, if the world is not calm, no window is open and camera is on Desk, a laser dot moves by itself for 5.5 s so Alba wakes even for visitors who don't move. `setTimeout(stage.demo,1900)`, `alba.js demo` — ✓ P4: Playwright: with no input, the status line turns to cat lines within seconds (self-play laser at 1.9 s)
- [x] P-LAY-27 On the Desk floor the body has a crosshair cursor while the toy is Laser. `[data-scene="1"].laser{cursor:crosshair}` — ✓ P4: computed cursor on the Desk with the laser: crosshair

### 3b. WORLD — "wake the world" meter

- [x] P-WORLD-01 World meter = 5 pips + status text + **Open the whole world** + **Keep it calm** (toggle, `aria-pressed`). Level names: 0 "The world is asleep", 1 "Something stirs", 2 "The desk fills up", 3 "Lights on the hills", 4 "There is a door", 5 "Wide awake". `play.js KOS.world names` — ✓ P4: e2e shell.spec: pips, level names (world.levels), both buttons
- [x] P-WORLD-02 Pips light amber up to the level; status text has `role=status`; status text hidden ≤ 1100px in the strip. `.world .pips`, `v2.css @media(max-width:1100px)` — ✓ P4: amber pips per level, role=status text (hidden up to 1260 px in the strip, deviation: was 1100, see notes)
- [x] P-WORLD-03 Each *new kind* of interaction raises the level by 1 (each key counts once): opening any quest (`quest`), opening any other view (by id), `fed`, `rolled`, `made` (Ad Forge), `ship` (pipeline finished), cat events `wake/pounce/catch/bonk/pet/topple`, floors `floor0/floor2/floor3`. `play.js bump`, `KOS.catEvent COUNT` — ✓ P3: unit (world.test)
- [x] P-WORLD-04 Level-ups are spaced at least 2.2 s apart (queued, not dropped). `bump t-last>2200` — ✓ P3: unit: queued 2.2 s apart (see engine-api.md deviations)
- [x] P-WORLD-05 **Open the whole world**: jumps to level 5, turns calm off, moves focus to the calm button; the button hides at level 5. `[data-w=all]` — ✓ P4: e2e shell.spec: level 5, button hidden, focus on the calm toggle
- [x] P-WORLD-06 **Keep it calm**: freezes bumps, resets to level 0, switches toy to Nap, label becomes **Let it wake up**; clicking again re-enables waking, sets toy Laser and clears the "already counted" set. `[data-w=calm]`, `onCalm` — ✓ P4: e2e shell.spec: calm → level 0, toy Nap, "Let it wake up"; again → Laser
- [x] P-WORLD-07 Status-line tips on level up (only when rising): 1 "Something stirs. It might be the letters." · 2 "There is a roof. And a basement." · 3 "Somebody lives on those hills." · 4 "The sealed door is in the basement." · 5 "Wide awake. Every torch is lit." `v2-b-wild.html tips` — ✓ P4: e2e shell.spec: "Wide awake. Every torch is lit."; Playwright: "Something stirs. It might be the letters." after the first bump
- [x] P-WORLD-08 Sky per level: world 0→sky 1, 1→2, 2→2, 3→3, 4→4, 5→5, crossfaded with an ordered-dither dissolve (~900 ms). `SKY=[1,2,2,3,4,5]`, `sky.js level/draw fade` — ✓ P3: per-level sky hash identical to prototype
- [x] P-WORLD-09 Level 5 reached: all dungeon torches light one after another (90 ms stagger) and Alba does a backflip. `onLevel n===5` — ✓ P4: e2e shell.spec: all 9 rooms lit (90 ms stagger), alba:trick emitted
- [x] P-WORLD-10 Level 0: all dungeon rooms are unlit again. `onLevel n===0` — ✓ P4: e2e shell.spec: calm (level 0) unlights every room
- [x] P-WORLD-11 Meter location: desktop = left part of the bottom strip; mobile = inside the Desk hero under the toys (re-homed on resize). `home()` — ✓ P4: both placements rendered, CSS shows one (strip > 760, Desk hero ≤ 760); screenshots match
- [x] P-WORLD-12 Terminal `wake` = Open the whole world; `calm` = Keep it calm (only if not already calm). `KOS.w.wakeAll/calmDown` — ✓ P6: e2e terminal.spec: wake / calm

### 3c. NAV — navigation & routing specifics (B)

- [x] P-NAV-01 Any element with `data-open="<id>"` opens that view (delegated click). `os.js document click` — ✓ P4: replaced by real links/buttons (window = route); every prototype data-open target is reachable (e2e)
- [x] P-NAV-02 Any element with `data-close` closes the window. `os.js` — ✓ P4: × (frame) and "Turn around" close the window (e2e windows.spec)
- [x] P-NAV-03 Unknown view id opens the 404 view. `wm.js KOS.open !KOS.views[id]` — ✓ P4: unknown paths/slugs → 404 window with a real 404 status and server-rendered localized body (e2e routes.spec)
- [x] P-NAV-04 `quests` is not a window in B: it closes any open window, moves the camera to the Dungeon and focuses the first room's button. `KOS.hooks.route id==='quests'` — ✓ P4: e2e floors.spec: Quests closes the window, Dungeon, first room focused
- [x] P-NAV-05 `lab` is not a window: closes any window, moves to the Lab floor, focuses the first visible post (or "Put everything back"). `KOS.hooks.route id==='lab'` — ✓ P4: Playwright: post "Back to the pile" → /en/research, first post focused
- [x] P-NAV-06 Clock click toggles "hobbit time" (meal names instead of digits): <6 "asleep, obviously", <9 "breakfast", <11 "second breakfast", <12 "elevenses", <15 "luncheon", <17 "afternoon tea", <20 "dinner", <22 "supper", else "one last snack". `aria-label="Clock. Switch to hobbit time"`. `os.js meal` — ✓ P4: e2e shell.spec + unit (meals, aria-label)

## 4. HEAD — headline / motto

- [x] P-HEAD-01 Motto "Product Brain, / Developer / Hands." on three lines; every character is its own element (spaces kept); h1 keeps `aria-label="Product Brain, Developer Hands."` and letters are `aria-hidden`. `v2-b-wild.html $('h1').innerHTML` — ✓ P4: SSR: motto lines from the profile, every character a .word, aria-label = motto (h1 on /, h2 elsewhere)
- [x] P-HEAD-02 Clicking a letter kicks it: it flies off with random horizontal speed (±300), tumbles (rotation), falls with gravity, bounces on the floor (−0.38 restitution) and walls. `letters click → stage.kick`, `alba.js kick/propStep` — ✓ P3: CDP: clicked letter flies (translate + rotate)
- [x] P-HEAD-03 Recovery: after ~1.7 s of free flight the letter springs back to its original place (damped spring), then re-locks (transform cleared). `propStep else-branch` — ✓ P3: CDP: transform back to ~0 after 2.6 s
- [ ] P-HEAD-04 A kicked letter cannot be kicked again for 2.4 s (cooldown). `kick q.cool=2.4`
- [x] P-HEAD-05 Kicking a letter emits `topple` → status "Load-bearing letter. Probably fine." `onEvent L.topple` — ✓ P4: Playwright: clicking a letter → "Load-bearing letter. Probably fine."
- [x] P-HEAD-06 Alba running/jumping fast (>180 px/s) through letters knocks them over. `alba.js knock` — ✓ P3: CDP: letters knocked by Alba jumping through the motto
- [ ] P-HEAD-07 Yarn ball moving fast (>320) knocks letters and bounces back; the yarn thread drapes over letters. `ballStep props`
- [x] P-HEAD-08 Train knock: wide `sl` train passing across Desk knocks each letter it reaches once per pass (letters below train height always, others 40% chance), kicked to the left. `KOS.on('train')` — ✓ P6: e2e terminal.spec: letters kicked while the wide train passes (shell `train` handler)
- [x] P-HEAD-09 Alba backflips when the train reaches her. `KOS.on('train') c.trick()` — ✓ P6: shell `train` handler calls cat.trick() once per pass; seen in side-by-side screenshots
- [x] P-HEAD-10 Nat 1 / `rm -rf` / hackkaze nat 1 ("router"): quake — hero, post pile and moon shake (460 ms steps), and on Desk ALL letters are thrown (kickAll ×1.3). `quake()` — ✓ P6: e2e terminal.spec: rm -rf → .hero.quake + .moon canvas.quake; hackkaze 1 → quake (Moon now also listens to router/rmrf)
- [ ] P-HEAD-11 The first motto line ("Product Brain,") is a surface Alba can jump onto and sit on (desktop only, only if there is room above it). `surfaces scene===1 line1`
- [x] P-HEAD-12 RM: letters cannot be kicked (no kick/kickAll). `alba.js kick if(still)return` — ✓ P3: CDP (RM): clicked letter keeps no transform

## 5. SKY — dithered night & moon

- [x] P-SKY-01 Full-viewport pixel sky canvas (4px pixels, ordered 4×4 Bayer dithering): night gradient, two layers of hills, water below the horizon (horizon at 88.75%). `sky.js paint`, `KOS.sky(...horizon:.8875)` — ✓ P3: sky canvas hash (rows ≥ .8·horizon) identical to prototype at levels 0–5, desktop 1440×900 and mobile 390×844
- [x] P-SKY-02 Twinkling stars (density W·H/420) avoid the moon and the hero text block. `sky.js stars filter opt.clear` — ✓ P3: same filter; screenshots show no stars in the moon disc or the hero box
- [x] P-SKY-03 Sky level ≥ 1: halo around the moon position and moonlight reflection column on the water. `paint lv>0` — ✓ P3: per-level canvas hash identical (halo + reflection rows)
- [x] P-SKY-04 Sky level ≥ 2: horizontal stripes on the far hills. `paint lv>1` — ✓ P3: per-level canvas hash identical (level 2)
- [x] P-SKY-05 Sky level 3: 12 lantern pixels on the near hills (amber, every 5th coral); level ≥ 4: 26 lanterns. `paint lv>2` — ✓ P3: per-level canvas hash identical (levels 3 and 4)
- [ ] P-SKY-06 Sky level 5: a periodic shooting star crosses the top. `draw level>=5`
- [x] P-SKY-07 In B the painted moon disc is OFF (`moon:false`): the moon is the DOM D20 instead; only a faint dithered disc/halo remains. `opt.moon===false` — ✓ P3: moon:false; hashes identical; screenshots show only the D20
- [x] P-SKY-08 Sky repaints on resize; animation runs ~11 fps and pauses when the tab is hidden; RM: one static frame. `sky.js loop` — ✓ P3: CDP: re-rasterized on resize (360→250 px), 20 draws / 2 s (~10 fps), loop stops when hidden, RM frames identical
- [x] P-SKY-09 Sky moves with the camera per floor (Roof shows more sky, lower floors push it up). `[data-scene] #sky` — ✓ P3: CDP: Roof computed transform translateY(522px) = 58vh

### 5b. MOON — the moon is a D20

- [x] P-MOON-01 A fixed button at 74vw/42vh, size min(60vh,42vw), containing a real 3D icosahedron (20 faces numbered 1–20, `6.` and `9.` dotted) drawn on a 172px canvas; pale-teal faces lit by angle, dark edges. `v2-b-wild.html .moon`, `os.js KOS.die` — ✓ P3: 172 px moon canvas hash identical to prototype at rest (RM)
- [ ] P-MOON-02 `aria-label` "Throw the moon. It is a twenty-sided die." Hover brightens it (hover devices). `.moon:hover`
- [x] P-MOON-03 Idle: the die slowly wobbles (sin-based rotation), redrawn every ~90 ms; RM: static. `spin`, `die.idle` — ✓ P3: RM rest hash identical; wobble visible across timed screenshots
- [x] P-MOON-04 Click/Roof button/strip Roll/terminal (when no window is open and camera on Roof or Desk) throws the moon: hop animation (900 ms), 900 ms cubic-out spin, lands on the rolled face, winning face highlighted. `throwMoon`, `die.roll` — ✓ P3: CDP: click → `.hop`; landed-on-14 canvas hash identical to prototype (highlight); RM instant
- [ ] P-MOON-05 Result caption under the moon (`role=status`, max 400px, cyan border): big amber number + note text (P-DICE-05); for 1 it says **"Oh no."** and disappears after 600 ms; for 20 no caption (eclipse instead); otherwise visible 5.2 s. Idle wobble resumes 4.2 s after landing. `cap`
- [x] P-MOON-06 Cannot throw while it is already rolling or while an eclipse is on screen. `throwMoon guard` — ✓ P3: CDP: second throw while rolling → 0; throw during eclipse → 0
- [x] P-MOON-07 On Dungeon/Lab the moon is moved out of view and rolls use the popup die instead. `KOS.hooks.throwDie scene>1?null` — ✓ P3: CDP: Dungeon moon transform -1080px (-120vh), roll used the popup die
- [ ] P-MOON-08 Ad projected onto the moon: the generated 1:1 ad is painted onto the die faces (centre 66%, 90% opacity, pixelated) and the face numbers are hidden while it is skinned (numbers return during a roll). `skin()`, `hide:()=>!!ad&&!die.busy`
- [x] P-MOON-09 Eclipse (nat 20, see P-DICE-12). — ✓ P3: see P-DICE-12
- [ ] P-MOON-10 Mobile: moon smaller (min(48vw,25vh)) at bottom-right above the bars; on Roof it grows ×1.45 and moves up-left; caption centred above the bottom bars. `@media(max-width:760px) .moon/.mooncap`

## 6. ALBA — the cat

### States, poses, coats
- [x] P-ALBA-01 Alba is a procedurally animated cat (skeleton + springs + IK) drawn every frame into a small canvas, snapped to a fixed palette, with a black outline and a 1px cyan rim (coral rim when angry). No sprite sheets. `alba.js KOS.Alba render` — ✓ P3: renderAlbaStill hash identical to prototype `KOS.ad.still` for 6 poses × 3 scales (same render/palette/outline code as live)
- [x] P-ALBA-02 Poses: stand, run, sit, stalk, air, land, loaf, sleep, stretch, eat, angry. `alba.js POSE` — ✓ P3: stills for all poses identical; live sleep/stretch/sit/loaf/stalk/run/air/land/eat/angry seen in CDP
- [ ] P-ALBA-03 Behaviour states: sleep, peek, stretch, sit, loaf, groom, walk, chase, stalk, wiggle, prep, air, land, bat, dizzy, pet, angry, eat, tobowl. `think()`
- [x] P-ALBA-04 Coats: **tabby** (default: brown/warm/dark stripes, white chest & paws, turquoise collar, cyan bell, lilac hock mark) and **black**. `KOS.coats` — ✓ P3: CDP screenshots tabby + black
- [x] P-ALBA-05 Eye colours: calm lilac #b9a5ff, hunting mint #5ff0d8 (chase/stalk/wiggle/air/bat), angry orange #ff8a4d + angry brows and open mouth; eyes blink every 2–6 s; pupils dilate when hunting. `EYE`, `render eyes` — ✓ P3: screenshots: lilac calm, mint hunting, orange + brows + open mouth angry
- [x] P-ALBA-06 Details animate: breathing, tail as a 10-segment spring chain, ear flattening, head tilt toward the toy, whiskers, bell swinging with speed, squash on landing. `animate`, `render` — ✓ P3: same rig code; springs/tail/squash unit-tested (rig.test)
- [x] P-ALBA-07 Starts asleep on the Desk floor at 62% width, facing left. `stage({at:.62,dir:-1})`, `start:'sleep'` — ✓ P3: CDP trace: sleep at x=893 (=.62×1440), facing left

### Idle cycle
- [x] P-ALBA-08 Sleeping: "z" puffs drift up every ~1.9 s. `case'sleep'` — ✓ P3: CDP: "z" puff while sleeping
- [x] P-ALBA-09 Wakes when an active toy is near (alert builds faster within 260 units): peek (0.6 s, one eye) → stretch (0.75 s) → sit; emits `wake` ("One eye. That is all you get for now."). `wake/peek/stretch` — ✓ P3: CDP trace sleep→peek(.6 s)→stretch(.75 s)→sit; status "One eye…"
- [ ] P-ALBA-10 Idle loop when no toy: after each state's duration random choice — from loaf: 60% sleep else sit 2–4 s; from sit/groom/walk: 34% walk to a random spot ±200 units on the current surface (only if no window to perch on), 28% groom 1.6–3 s, else loaf 4–8 s. `think idle`
- [ ] P-ALBA-11 On the Dungeon floor sitting becomes loafing (low ceiling); on a window top with no room above she loafs instead of sitting. `o.low`, `animate this.y<84*U`

### Reactions
- [x] P-ALBA-12 Click/tap on Alba (not on a button/link/input) = pet: sit (or loaf if she was lying) with closed eyes, purr puff "prrr" or "mrrp", tail sway; status "Approved." `pet()` — ✓ P3: CDP: pet state, "mrrp"/"prrr" puff, status "Approved."
- [x] P-ALBA-13 More than 6 pets in a row (gaps < 2.5 s) = angry: arched/fluffed pose, coral rim, "hss" puff, status "Too much. You were warned."; returns to sit after 1.1 s. `pet() pets>6` — ✓ P3: CDP: 7 pets 2.2 s apart → angry, "hss", "Too much. You were warned."
- [x] P-ALBA-14 Pet is ignored while she is in the air, preparing a jump, eating or walking to the bowl. `pet guard` — ✓ P3: CDP: click while eating ignored (state stays eat); same guard for air/prep/tobowl
- [x] P-ALBA-15 No hover reaction and no drag-to-move exist in the prototype (decide, see Ambiguities). — ✓ P3: decided: P-DEC-01 implemented
- [ ] P-ALBA-16 Bonk: running into a window's side at speed (>250) or the screen edge mid-air → "bonk" puff, the window shakes (280 ms), she gets dizzy (head wobble) then grooms; status "The window was always there." `move/bonk`
- [x] P-ALBA-17 Backflip trick (`trick()`): straight-up jump with a full rotation; used on nat 20 eclipse end, world level 5, train passing. Not in RM. `trick` — ✓ P3: CDP: eclipse dismiss → air with spinT 1; RM trick no-op

### Toys
- [ ] P-ALBA-18 Toy switch on Desk: **Laser** (default, pressed), **Yarn**, **Nap** — segmented buttons with pixel icons, `aria-pressed`, `role=group` "Alba’s toy"; also set from terminal `laser/yarn/nap`. `toys`, `KOS.setToy`
- [ ] P-ALBA-19 Laser: the pointer (mouse or finger) is a red laser dot drawn on an overlay with a short trail; active while the pointer moved in the last 4.2 s and is not over a "quiet" zone (windows, top bar, bottom nav, `[data-quiet]` elements: toys, lift, bowl, dice popup, world meter); leaving the page deactivates it. `stage toy() laser`, `quiet()`, `paint`
- [ ] P-ALBA-20 Laser hunting: far → chase (run), medium & slow dot → stalk (crouch, slow creep), close → wiggle (butt wiggle) → pounce (ballistic jump at the dot; high dot = high leap up to 55% of screen), land → if caught "catch" else chase again; close & low → bat (paw swipes). After 4 catches she takes a 2.6 s break. `think chase/stalk/wiggle/land/bat`
- [x] P-ALBA-21 She hops onto a different surface (window top, headline, room, pile) if the dot is above it. `o.under(toy) hop` — ✓ P3: CDP: hopped onto headline line 1 chasing the yarn
- [x] P-ALBA-22 Pounce emits "Physics is doing its best."; catch emits "She caught it. She has no plan for this." `onEvent L` — ✓ P3: CDP status lines "Physics is doing its best." / "She caught it…"
- [x] P-ALBA-23 Yarn: a lilac yarn ball (with drawn stripes) and a 30-segment thread (verlet rope) appears near the pointer; gravity, bounces on floor/window tops/screen edges, rolls with friction. `ballStep`, `mode('yarn')` — ✓ P3: CDP screenshot (ball + thread); rope unit-tested (yarn.test)
- [ ] P-ALBA-24 Yarn interactions: press within 48px of the ball to grab and drag it, release to throw with drag velocity; clicking empty space flicks the ball toward the click (+ upward); Alba's bat swipes knock the ball away. `pointerdown`, `swat`
- [ ] P-ALBA-25 Yarn is "active" for Alba only while no window is open and it moved in the last 5.2 s. `toy() yarn`
- [x] P-ALBA-26 Nap: no toy, any lure is cleared, she lies down (loaf) and the idle cycle continues. `mode('nap')` — ✓ P3: CDP: nap → lure cleared, loaf/sit/sleep only

### Windows, surfaces, layering
- [x] P-ALBA-27 When a window is open and she is idle/asleep and not eating, she hops onto the window's top edge (62–85% across on desktop, 42–60% on mobile) and sits there "like every cat" (1.5 s cooldown). `perch` — ✓ P3: CDP: perch at 80 %/63 % desktop, 55 % mobile
- [x] P-ALBA-28 Layering: on a window top (or above a window's top edge) she is drawn above windows; on the ground she walks *behind* open windows. `animate zi 1050/15` — ✓ P3: CDP: z 15 on the floor with a window open, 1050 on the window
- [ ] P-ALBA-29 Surfaces she can stand on: floor of the current floor, headline line 1 (Desk), far (right 58%) half of each dungeon room's bottom edge (the near half has text), top post on the Lab pile, top edges of the open window. On mobile with a window open only the floor and that window. `stage surfaces`, `v2-b-wild.html surfaces`
- [ ] P-ALBA-30 Status-line messages per event: wake "One eye. That is all you get for now." · pounce "Physics is doing its best." · catch "She caught it. She has no plan for this." · bonk "The window was always there." · topple "Load-bearing letter. Probably fine." · pet "Approved." · angry "Too much. You were warned." `onEvent L`
- [x] P-ALBA-31 Speech puffs (Jersey 26px, cyan, float up 1.1 s; "z" 1.9 s drifting right): `z`, `prrr`, `mrrp`, `hss`, `nom`, `bonk`, `•` (kibble), feeding lines, `who is that?`, `No.`, `Correct.`, `You can read!`. `stage fx` — ✓ P3: CDP: z, prrr, mrrp, hss, nom, bonk, •, who is that?, No., Correct. seen
- [x] P-ALBA-32 Size scales with viewport (unit 1.7–2.2 desktop Desk, 1.2–1.6 Dungeon/Lab, 1.6 mobile, 1.35 mobile Dungeon); canvas is resized on resize; she is clamped inside the viewport. `unit()`, `size()` — ✓ P3: CDP: unit 2.14 (900 h), 1.7 (700 h), 1.5 Dungeon, 1.6 mobile; canvas resized on resize
- [x] P-ALBA-33 Alba is hidden (opacity 0) on the page while she is sitting on the love drawing (there is only one Alba). `.alba-moved #alba-layer` — ✓ P6: e2e terminal.spec: body.alba-moved, #alba-layer opacity 0 while she sits; removed on close

### Coat change
- [x] P-ALBA-34 In the blog post, clicking the dotted phrase **"a black cat."** turns Alba black + puff "who is that?"; 2.2 s later she turns back to tabby, goes angry for 1 s (if calm state, not RM) and puffs **"No."** `lab.js coat('black')` — ✓ P3: CDP: black + "who is that?" → 2.2 s → tabby, angry, "No."
- [x] P-ALBA-35 Clicking **"brown tabby with a white chest and a turquoise collar"** keeps/sets tabby, puff **"Correct."** and a 2 s pet pose. `coat('tabby')` — ✓ P3: CDP: "Correct." + pet pose

### Mobile / RM
- [x] P-ALBA-36 Mobile: floor is above both bottom bars (126px); a finger acts as the laser; perch/bowl positions use mobile ratios. `bot()`, `KOS.small()` — ✓ P3: CDP mobile: floor y 718 (=844−126), finger laser → pounce, perch 55 %, bowl 30 %
- [ ] P-ALBA-37 RM: toys never activate her, no random idle changes, perching/feeding place her instantly, no backflip, no letter kicks, re-entering a floor just places her on the floor, no demo laser. `KOS.still` checks in `alba.js`

## 7. FEED — feeding flow end to end

- [ ] P-FEED-01 Feed triggers: strip **Feed Alba**, clicking the bowl, terminal `feed alba`, Loot card "Feed someone". `play.js KOS.feed`, `makeBowl`
- [x] P-FEED-02 Bowl = pixel SVG (teal bowl, rim, 4 kibble layers), 84×48 (68×39 mobile), `aria-label` "Fill Alba’s bowl", `data-quiet`; rim turns cyan on hover. `makeBowl`, `.bowl` — ✓ P3: markup + CDP: 68 px wide on mobile, aria-label, data-quiet
- [ ] P-FEED-03 Bowl location: on the floor at 56% width (50% on Dungeon; x=58px on mobile); visible on the floor only on the Desk floor (or while a meal is in progress). `bowlX`, `bowlShow`
- [ ] P-FEED-04 If a window is open when feeding, the bowl is **served on the window's top edge** (68% across desktop, 30% mobile) and drawn above the window; it returns to the floor 2.6 s after the meal ends. `bw.serve`, `bowlStep`
- [x] P-FEED-05 Feeding fills the bowl (all 4 kibble layers) and drops 5 "•" kibble puffs (70 ms apart); status "Alba heard that."; any active lure is cancelled. `feed()`, `KOS.feed` — ✓ P3: CDP: data-fill 4, "•" puffs, say "Alba heard that."
- [x] P-FEED-06 Food beats everything: Alba walks (or hops between surfaces) to the bowl's side (45 units offset, side flipped if no room), faces it, and eats. `think meal` — ✓ P3: CDP: tobowl → eat beside the bowl (desktop and served on window)
- [x] P-FEED-07 Eating lasts 3.4 s: head bobs, "nom" puff every 0.55 s, kibble layers disappear progressively (4→0). `case'eat'` — ✓ P3: CDP: nom puffs, fill 4→0
- [x] P-FEED-08 After eating: purr pose 2.8 s with "prrr", loot **Licked-Clean Bowl** granted, a feeding line puffs above her 0.5 s later and appears in the status line as `Alba: “<line>”`. Lines cycle in order: "Acceptable." / "Same time in five minutes." / "This was breakfast. Second breakfast is next." / "You may continue hiring him." / "Four stars. The portions are small." `play.js LINES`, `KOS.onFed` — ✓ P3: CDP: loot c1, say "Alba: “Acceptable.”"; line order unit-tested (eat index)
- [x] P-FEED-09 Feeding while she is already eating does nothing (terminal says "She is already eating. Give her a second."). `feed() return false` — ✓ P3: CDP: feed() while eating → false
- [x] P-FEED-10 Feeding counts as a world bump (`fed`). `KOS.on('fed')` — ✓ P3: unit (world.test)

## 8. DICE — D20, outcomes, crits

- [ ] P-DICE-01 Roll triggers: moon click, Roof "Throw the moon", strip **Roll D20**, Loot curio cards (nat20/nat1), terminal `roll d20`, the bonus die at the end of every quest window. `KOS.throwDie`, `wm.js roller`
- [x] P-DICE-02 Where the throw happens: on Roof/Desk with no window open → the moon; otherwise → a popup die (bottom centre, 132px die, cyan border, "…" / "The die is in the air."). `play.js throwDie` — ✓ P3: CDP: moon with no window on Desk; popup with a window open and on the Dungeon
- [x] P-DICE-03 Popup die result: big amber number + note; for 1 "Oh no."; auto-removes after 0.9 s (1), 3.6 s (20), 5.2 s (other); click dismisses after landing; only one popup at a time; can't throw while one is rolling. `throwDie` — ✓ P3: CDP: number + note, 20 removed at 3.6 s, click dismisses after landing, one at a time
- [x] P-DICE-04 The die is a real projected icosahedron (no 3D library), lands on the face showing the rolled number with that face highlighted cyan; roll lasts 900 ms (cubic ease-out, random axis, 5π spin); RM: lands instantly. `os.js KOS.die roll` — ✓ P3: landed-face canvas hash identical to prototype; RM instant
- [x] P-DICE-05 Outcome notes (`n ≤ threshold`): 1 "Critical miss. Alba sat on the keyboard. The workflow resumed from its last checkpoint anyway." · 2–4 "218 overnight incidents walked into a triage agent. 16 jobs walked out." · 5–7 "More than 25 n8n workflows run in production. They add up to over 450 nodes." · 8–10 "“Storyboard to Video” was taught at İzmir’s first official n8n workshop, in May 2026." · 11–13 "Creative DNA reads a whole video for about $0.07." · 14–16 "Designers and UA managers produce, upload, analyse and publish ads without leaving the chat." · 17–19 "134 people registered for the n8n × fal Meetup in İzmir. Kaze was on stage." · 20 "Natural 20. You may now pet the cat. (You always could.)" `content.js KOS.notes/noteFor` — ✓ P3: unit (rolls.test) + CDP captions
- [ ] P-DICE-06 Quest bonus die: 96px die + **Roll for a bonus note** + caption "Twenties are celebrated. Ones are remembered." (`aria-live=polite`); while rolling "Rolling…" and button disabled; then button **Roll again** and text `<n>. <note>`. `quests2.js roll`, `wm.js roller`
- [x] P-DICE-07 Pity rule: after 4 consecutive normal rolls (not 1/20) the 5th random roll is forced to a 1 or a 20 (50/50); any 1 or 20 resets the counter. `play.js KOS.rollN dry` — ✓ P3: unit (rolls.test, game.test with persisted counter)
- [x] P-DICE-08 Forced rolls (`roll d20 N`, `KOS.throwDie(N)`) bypass randomness and the pity counter. `rollN(f)` — ✓ P3: unit + CDP throwDie(N)
- [x] P-DICE-09 Terminal `roll d20 N` / `roll 20 N` (N 1–20) prints "A loaded die. Noted." and lands on N; result line `d20 → N. <note>` (20: ". Critical success!" amber, 1: ". Critical failure." coral). `terminal.js a==='roll'` — ✓ P6: unit loadedRoll + e2e terminal.spec: roll d20 7 note, roll 20 20 crit (Golden Hairball)
- [x] P-DICE-10 Every roll emits `rolled` → world bump. `KOS.on('rolled')` — ✓ P3: unit (world.test)
- [x] P-DICE-11 Nat 20: grants **Golden Hairball**, then the eclipse. `play.js win` — ✓ P3: CDP: loot c3 + eclipse
- [x] P-DICE-12 Eclipse (B): full-screen night overlay fading in/out over 3.4 s, a black disc with a pulsing sun corona (4-step), a giant silhouette of Alba sitting (her sit pose at ×2.2, recoloured black with amber rim and eyes) rising from below, text **"Critical success"** + small **"Natural 20. She is usually smaller than this."**; confetti burst (220 particles) at 0.7 s; click to dismiss; on dismiss Alba backflips. `KOS.hooks.success`, `.eclipse` — ✓ P3: CDP screenshot identical to prototype; dismiss → backflip
- [ ] P-DICE-13 Confetti: pixel particles in cyan/amber/lilac/coral/mint/ink, gravity, 2.4 s; not under RM. `KOS.party`
- [x] P-DICE-14 Nat 1: grants **The Reverted PR**; quake (P-HEAD-10); popup die is "shoved" off screen (spins away 620 ms) and the kernel panic opens 650 ms later (250 ms when not from popup). `KOS.on('rolled') n===1`, `.dice.shoved` — ✓ P3: CDP: loot c4, letters thrown, popup `shoved`, panic opened
- [x] P-DICE-15 Kernel panic screen: full-screen coral, `role=alertdialog`, `aria-modal`, label "Pretend crash. Press any key to go back."; ASCII cat `( x.x )`; headline cycling through: "You rolled a 1. Your PR was reverted." / "You rolled a 1. Alba deployed on a Friday." / "You rolled a 1. The bowl was null." / "You rolled a 1. Alba pushed the die off the table, and then pushed to main." `play.js OOPS` — ✓ P3: CDP: alertdialog, aria-modal, label, cat, first headline
- [x] P-DICE-16 Panic body text: `*** KazeOS KERNEL PANIC ***  critical_failure: 0x01` / `process   1 (alba)  state: smug` / `whiskers  0xCAFEBABE   tail 0x000PUFF   paws 4/4 on keyboard` / `stack     table → edge → floor → nobody saw anything`. `KOS.panic` — ✓ P3: CDP screenshot
- [x] P-DICE-17 Panic counter: "Collecting hairballs… N%" rises every 110 ms by 3–11, ends "Collecting hairballs… done. Found 37." `KOS.panic setInterval` — ✓ P3: CDP: "…66%" then "Collecting hairballs… done. Found 37."
- [x] P-DICE-18 Panic footer "Nothing was lost. Everything you opened is still open." + **Reboot** button (focused on open). `KOS.panic` — ✓ P3: CDP: footer + Reboot focused on open
- [ ] P-DICE-19 Exit panic: any key except Shift/Ctrl/Alt/Meta (captured, swallowed) or any click, ignored for the first 350 ms; focus returns to the previously focused element. Only one panic at a time. `KOS.panic out`
- [x] P-DICE-20 Exiting panic emits `reboot` → reboot overlay (P-BOOT-09). A running terminal show is stopped when panic opens. `KOS.emit('reboot')`, `ascii.js ['open','close','panic']` — ✓ P3: CDP: reboot overlay after exit

## 9. LOOT — 18 items

- [ ] P-LOOT-01 Results shelf (10): `l1` forge **Hammer of Thirteen Pipelines** — "13 pipelines, written solo" — Epic · `l2` dna **Codex of 565 Runes** — "1.42M tags on 50K+ creatives" — Legendary · `l3` mcp **Horn of Summoning** — "~90K agent calls a month" — Legendary · `l4` watch **Boots of Haste** — "Dashboard: 9 s to 0.7 s" — Rare · `l5` watch **Ward against Failure** — "Error rate: 5.7% to 1.8%" — Rare · `l6` leanbot **Quickened Tongue** — "Replies: 12 hours to 3 seconds" — Epic · `l7` mimario **Scroll of Regulations** — "Building code, in plain answers" — Uncommon · `l8` social **Paper Plane of Command** — "A content crew run from Telegram" — Uncommon · `l9` medi **Hourglass, Two Days** — "48-hour Google ideathon" — Uncommon · `l10` friend **Alba’s Trust** — "Not a metric. Harder to earn." — Mythic. `content.js KOS.loot`
- [x] P-LOOT-02 Results are granted by opening the quest window (l4+l5 both by Watchtower) and l10 by opening the Sealed Door (password or push). `wm.js open v.quest→grant`, `friend mount` — ✓ P4: e2e: Watchtower grants l4+l5, the door grants l10
- [ ] P-LOOT-03 Curios shelf (8): `c1` **Licked-Clean Bowl** — "Alba has eaten. Alba claims otherwise." — Common — how "Feed someone" · `c2` **Your First Creative** — "Forged by you, starring a cat." — Crafted — "Use the Ad Forge" · `c3` **Golden Hairball** — "Natural 20. Please do not touch it." — Rare — "Roll a 20" · `c4` **The Reverted PR** — "Natural 1. It had two approvals." — Cursed — "Roll a 1" · `c5` **Root Access, Revoked** — "Alba is the root user." — Forbidden — "Be rude in the terminal" (sudo or rm -rf) · `c6` **Root Access Badge** — "You can’t hack Kaze. You can hire him." — Legendary — "An unlisted command. Very cinematic." (hackkaze success) · `c7` **Sheet A-01** — "REV: forever." — Priceless — "An unlisted command. Four letters." (love, after closing the drawing) · `c8` **Scholar’s Bookmark** — "Every chapter. Alba checked." — Learned — "Read a post, all of it". `play.js KOS.loot.push`, `lab.js KOS.loot.push`
- [x] P-LOOT-04 Each item can only be granted once; a grant emits `loot` and shows a toast. `os.js KOS.grant` — ✓ P4: each key once (store), toast on fresh keys only
- [x] P-LOOT-05 Toast: amber card top-right under the top bar (`role=status`), `<b>Name</b>` + "<Tier> loot. <value>"; multiple items in one toast; replaces previous toast; 3.6 s. `KOS.grant`, `.toast` — ✓ P4: toast "<b>name</b><tier> loot. <value>" (loot.copy), 3.6 s (e2e game.spec)
- [x] P-LOOT-06 Loot window ("Loot", amber accent): "N of 18 found. The first shelf holds real results from real work. The second shelf does not." then **Results** and **Curios** card grids. `play.js KOS.views.inventory` — ✓ P4: Loot window screenshot identical
- [x] P-LOOT-07 Found card: amber border/icon, item name, "<Tier>. <value>". Unfound result card: quest name + "Open it to collect the result" (friend: "A sealed folder"). Unfound curio: its "how" hint + "Curio, not found yet". `card()` — ✓ P4: e2e: found cards get .got (amber); texts from the loot.copy found/unfound templates; unfound state identical to the prototype (screenshot)
- [x] P-LOOT-08 Every card is actionable: result → opens its quest (friend → Sealed folder); curios → Feed / open Ad Forge / roll / roll / open terminal ×3 / Lab floor (Scholar). `card() act` — ✓ P4: results link to their quest, door → sealed folder, curios feed/roll/Ad Forge/terminal/Lab (e2e opens a quest from a card)
- [x] P-LOOT-09 Loot window is "live": re-opening it while open re-renders with current counts. `live:true`, `wm.js v.live` — ✓ P4: store-driven (e2e: counts change while open)
- [x] P-LOOT-10 Terminal `loot` / `ls loot` / `inventory` lists count + found items. (P-TCMD)  — ✓ P6: e2e terminal.spec: loot / ls loot / inventory alias
- [x] P-LOOT-11 Loot state lives in memory only (lost on reload). `KOS.state.loot` (decide persistence — see Ambiguities) — ✓ P4: decided by P-DEC-03: persisted (e2e game.spec)

## 10. WM — window manager (one cat-eared frame with tabs)

- [x] P-WM-01 There is only ever one window ("frame"); every view opens as a tab inside it. `wm.js build/open` — ✓ P4: one frame, views as tabs (e2e windows.spec)
- [x] P-WM-02 Tab limit: 5 on desktop, 4 on mobile; when exceeded, the oldest tab that is neither the new nor the current one is closed. `tabs.length>(KOS.small()?4:5)` — ✓ P4: unit tabs.test + e2e: 5 desktop / 4 mobile, oldest neither new nor current goes
- [x] P-WM-03 Opening an already-open view switches to its tab (no duplicate); live views (Loot) re-render. `tabs.find` — ✓ P4: unit + e2e: re-opening switches to the tab; Loot window is live (store-driven)
- [x] P-WM-04 Cat-ear chrome: two pixel ears above the frame (accent colour with dark inner ear), top bar in accent colour, accent side borders, paw strip at the bottom with offset shadow. `EAR`, `.frame .ear`, `.fr-top`, `.fr-paws` — ✓ P4: ears/accent bar/paw strip identical in screenshots
- [x] P-WM-05 Eyes in the top bar follow the cursor anywhere on the page, blink every 5.2 s, and squint while hovering the close button (RM: no blink). `pointermove --ex/--ey`, `.eyes` — ✓ P4: e2e shell.spec: --ex follows the pointer; blink/squint CSS verbatim
- [x] P-WM-06 Paw-print reading progress: 14 paw icons in the bottom strip light up in accent colour proportional to the current tab's scroll position (all lit if not scrollable). Hidden for post views (the Mordor road replaces it). `paws()`, `lab.css .frame[data-id^="post-"] .fr-paws` — ✓ P4: e2e shell.spec: 0 → 7 → 14 paws with scroll; hidden for post views (CSS)
- [x] P-WM-07 Accent colour per view: forge amber, dna lilac, mcp cyan, watch coral, leanbot sky, mimario mint, social rose, medi lime, adforge amber, terminal mint, inventory amber, friend lilac, 404 coral, about/cv/contact/quests/archives cyan, alba rose, road coral; finished posts amber, sample drafts lilac. Frame accent follows the active tab; each tab's icon uses its own accent. `ACC`, `v.acc` — ✓ P4: accents per view in screenshots (forge amber, medi lime, friend lilac, 404 coral, loot amber, road coral, sample lilac)
- [x] P-WM-08 Tabs: icon + title (Jersey 22px), close × per tab; inactive titles truncated to 92px; active tab title up to 320px (desktop); horizontally scrollable tab strip that scrolls the active tab into view. `.tab`, `show()` — ✓ P4: tab CSS verbatim; active tab scrolled into view
- [x] P-WM-09 Frame close button (×, right) closes the whole window and all tabs (150 ms fade/scale out). `fr-x data-close`, `KOS.close` — ✓ P4: × closes all tabs (e2e); `.bye` fade then removal after 150 ms, instant under RM (e2e)
- [x] P-WM-10 Keyboard: in the tab list ArrowLeft/ArrowRight cycle tabs (wrapping), Delete closes the current tab; Esc anywhere closes the whole window. Tabs are `role=tablist/tab/tabpanel` with roving tabindex. `wm.js tabs keydown`, `os.js Escape` — ✓ P4: e2e windows.spec: arrows wrap, Delete closes, Esc closes; roving tabindex
- [x] P-WM-11 Drag: the top bar drags the frame on desktop (not from buttons), kept partly on screen (≥120px visible, top ≥ 74px); no dragging on mobile. `bar pointerdown` — ✓ P4: e2e shell.spec: drag by the bar, clamped (≥120 px visible, top ≥ 74); no drag on phones
- [x] P-WM-12 Placement: width min(900px — 1000px for reading views, viewport−32); left at 40% of free space (`KOS.winSide=.4`); top 200/150/110px by viewport height (152/132/100 for reading); height min(760/980px, viewport − top − 16 − bottom bars); re-clamped on resize. `build` — ✓ P4: unit frame.ts vs wm.js numbers + screenshots identical at 1440×900 and 390×844
- [x] P-WM-13 Focus: opening focuses the pane (or the view's own `focus`, e.g. terminal input on desktop); closing returns focus to the element that opened the window (if outside a window and still visible), else to the first visible Quests button. `show focus`, `KOS.close` — ✓ P4: e2e: pane focused on open; Esc returns focus to the opener
- [x] P-WM-14 "Paw-in" frame animation (B, first open only): window slides in from the right edge (520 ms overshoot) with Alba's striped pixel arm + paw pushing it, the arm then pulls back off screen; mobile slides up from the bottom with the arm rotated. Not under RM. `KOS.hooks.frame`, `ARM`, `.win.paw-in`, `.arm` — ✓ P4: e2e windows.spec: arm + paw-in on the first open, gone after 920 ms; none under RM
- [x] P-WM-15 Opening any view: emits `open` (dungeon room lights, world bump, laser goes quiet, demo lure cancelled, running terminal show stops). `KOS.emit('open')` — ✓ P4: open → world bump, lit room, quest loot (e2e game/shell specs)
- [x] P-WM-16 Frame is `role=dialog` labelled with the active view's title; close buttons labelled "Close window" / "Close <title>". `build` — ✓ P4: role=dialog labelled with the active title, "Close window" / "Close <title>" (non-modal on purpose, see engine-api §11)
- [x] P-WM-17 404 view (coral): **"404. You shall not pass."** + "The bridge is out, the page is gone, and there is a cat sitting exactly where you wanted to walk." + **Back to the quest log** (→ Dungeon) + **Turn around** (closes). `content.js V[404]` — ✓ P4: 404 window identical to the prototype (screenshot), Back to the quest log → /quests, Turn around closes
- [x] P-WM-18 Mobile: frame pinned at top 172px, full width, fills to the bottom nav; ears smaller; inactive tab titles and per-tab × hidden (icons only); active title max 40vw; paw strip 20px; z-index above strip. `v2.css @media(max-width:760px) .frame` — ✓ P4: mobile screenshots identical (top 172, full width, icon tabs)

## 11. Q — Dungeon rooms & quest views

### Dungeon rooms
- [x] P-Q-01 9 rooms: the 8 quests + **The Sealed Door** ("It wants a friend." / "No key needed", door icon). Each room: name button (Jersey), short text, amber number, unlit torch top-right, large pixel icon bottom-right; the whole room is clickable (button pseudo-overlay). `v2-b-wild.html map`, `dungeon.css .room` — ✓ P4: Dungeon screenshots identical; each room a real link (door: button → sealed folder)
- [x] P-Q-02 Room numbers/shorts: forge "A brief goes in. Finished ads come out." 13 pipelines · dna "Teaching a machine why an ad works." 1.42M tags · mcp "Five servers, one conversation." ~90K calls a month · watch "Agents that read the numbers at night." 5.7% to 1.8% errors · leanbot "E-commerce support with several agents." 12 h to 3 s · mimario "Ask the building code a question." RAG · social "A content team you run from Telegram." Multi-agent · medi "One idea, one weekend, no sleep." 48 hours. `content.js KOS.quests` — ✓ P4: shorts/numbers from the data layer (screenshots)
- [x] P-Q-03 A room becomes "lit" when its view is opened (amber border, amber icon, flickering torch glow) and stays lit; all lit at world level 5, all unlit at level 0. `KOS.on('open')`, `.room.lit` — ✓ P4: e2e shell.spec: lit on open, all at 5, none at 0
- [x] P-Q-04 Hover: cyan border/icon; keyboard focus outlines the whole room. `.room:hover`, `.room:has(.enter:focus-visible)` — ✓ P4: dungeon.css hover/focus rules ported verbatim (.room:has(.enter:focus-visible))
- [x] P-Q-05 Room descriptions hidden when the viewport is short (≤ 740px high, desktop). `dungeon.css` — ✓ P4: dungeon.css short-screen rule ported verbatim
- [x] P-Q-06 Every quest window starts with **← All quests** (→ Dungeon), title (Jersey h2, focus target), "where" meta line, and ends with the bonus die (P-DICE-06). `quests2.js head/roll` — ✓ P4: quest window: ← All quests (link to /quests), h1 title, where line, bonus die (screenshots + e2e shell.spec)
- [x] P-Q-07 Quest "where" lines: forge "NativeMinds, kitUP. Active since December 2025" · dna "NativeMinds" · mcp "NativeMinds. Company knowledge over MCP" · watch "NativeMinds. Performance agents" · leanbot "OBK Automation, 2025" · mimario "Project" · social "Project" · medi "Google ideathon". `content.js KOS.quests` — ✓ P4: where lines from quest.location (screenshots)

### QF — The Creative Factory (forge)
- [ ] P-QF-01 Lead "kitUP has more than 37 million users, and it needs a lot of ads. I build the in-house platform that takes a brief and returns finished video and static creative, around the clock." `quests2.js V.forge`
- [ ] P-QF-02 "Make one, step by step": 6 stage buttons in a 3×2 grid (Brief, Create, Check, Tag, Launch, Read); clicking a stage shows its description in the box below without running it. `ST`, `sel()`
- [ ] P-QF-03 Stage descriptions: Brief "A designer or a UA manager describes the ad in chat. That conversation is the interface." · Create "Pipelines turn the brief into finished video and static ads. fal.ai, Gemini, ElevenLabs, MiniMax and Pixabay each sit behind their own MCP server." · Check "Brand rules and compliance are part of the pipeline, so an ad is inside the lines before anyone sees it." · Tag "Creative DNA labels the result across 14 layers, choosing from 565 tags, for about $0.07 a video." · Launch "Upload and publish through the Meta, TikTok and Google Ads APIs, still from the same chat." · Read "Performance agents read campaign data, pick out winners and catch creative fatigue. Then it is time for the next brief." `ST`
- [ ] P-QF-04 Controls: **Run step N** (one step, 1300 ms), **Run the rest** (auto-runs remaining steps with 350 ms gaps; hidden at step ≥ 5), **Pull the plug** (enabled only while a step runs); after step 6 the main button reads **Start over** (new random ad spec, road reset, "A new brief. Ready."). `ui()`, `run()`
- [ ] P-QF-05 A Mordor bar (6 camps, "Creative pipeline") walks (i+p)/6 as steps run. `road`
- [ ] P-QF-06 Side canvas (4:5 toy ad, Midnight palette, "loud" layout) is built step by step: Brief = typed brief text (BRIEF / Product / Hook / Talent: cat / Mood: confident); Create = backdrop → product → cat → copy → button animate in; Check = dashed safe-area frame + scan line; Tag = up to 6 lilac tag labels stack on the right; Launch = "✓ Meta", "✓ TikTok", "✓ Google" badges; Read = an amber performance curve over a dark panel. `over()`, `paint()`
- [ ] P-QF-07 Log line per step: running "Step i of 6: <stage>…"; done "✓ <result>. Checkpoint N written." with results: brief.md saved / creative rendered / rules passed / DNA attached / three uploads confirmed / report posted. Initial "Ready. A toy model of the real thing." `ST[i][2]`
- [ ] P-QF-08 Pull the plug: stage bar turns coral ("dead"), canvas shows dark overlay + coral "no signal", Mordor walker lies down, log "Process killed in step N."; after 1.1 s: walker stands, road back to checkpoint, log "Awake again. Checkpoint N found, so steps 1 to N are not repeated." (or "Awake again. Nothing was lost." at step 1), and 1.3 s later the killed step re-runs automatically. `kl click`
- [ ] P-QF-09 Finishing all 6 emits `ship` (world bump). `at===6`
- [ ] P-QF-10 "A library you can question": 12 toy ads (fixed specs) in a 6-col wall (4-col mobile); 9 filter chips: Question, Proof, Offer (hook), Talent first, Headline first (layout), Loafing, Mid-leap (pose), The Red Dot, The Box (product); one value per dimension, toggle off by re-click; non-matching ads fade to 16%; counter "N of 12" or "0 of 12. Nobody has made that ad yet. That is also an answer." `LIB`, `opts`, `apply()`
- [ ] P-QF-11 Clicking an ad in the wall clears filters and applies the first filterable attribute of that ad (finds "more like this"). `wall click`
- [ ] P-QF-12 "Before and after" — "Tap a number to change the year." 3 toggle cards (`aria-pressed`): Pipeline error rate 5.7% ↔ 1.8% with 1000-dot grid (57 vs 18 coral/amber dots) "57 of every 1,000 runs failed" / "18 of every 1,000 runs fail"; Dashboard load 9 s ↔ 0.7 s with a load bar animating at true speed (9 s coral / 0.7 s cyan) "Time for a sip of coffee" / "Time for none"; Overnight incidents 218 ↔ 16 with dot grid "Things to read before coffee" / "Jobs left after the triage agent". Label "Before." / "After." `sw`, `pSw`
- [ ] P-QF-13 "Ads get tired": 30-bar fatigue curve canvas, slider Day 1–30 (`Day N`), bars up to the day are coloured (amber fresh, coral when tired >7 days and <45%), status text: "Agent: fresh. Leave it alone." / "Agent: past its best, still earning its place." / "Agent: this one is tired. Time for a new creative."; **Swap in a new creative** restarts the curve from the current day (cyan bars); moving the slider before the swap day cancels it. Note "An illustration of creative fatigue, not campaign data." `pc()`, `val0`
- [ ] P-QF-14 "One ad, three front doors": the same toy ad rendered as Meta 4:5, TikTok 9:16, Google Ads 16:9 with captions; three toggle chips (all on) dim/undim each format. `[data-plat]`, `.homes`
- [ ] P-QF-15 Facts "What is real": 13 pipelines / 24/7 (durable, crash-safe… "which is why pulling the plug is not dramatic.") / 3 platforms / 25+ workflows (450+ nodes). Buttons **Make your own ad** (Ad Forge), **Creative DNA**, **The MCP layer**, **The Watchtower**. `facts`

### QD — Creative DNA
- [ ] P-QD-01 Lead "“This ad works” is not useful until you can say why. Creative DNA is a taxonomy of 14 layers and 565 tags, and Gemini applies it to every creative." `V.dna`
- [ ] P-QD-02 "Scan one": toy ad canvas (seed 21, Yarn palette); **Scan this ad** sweeps a lilac scan line top→bottom over 1.9 s while 10 tag chips pop in (Hook, Words, Layout, Product, Talent, Pose, Palette, Backdrop, Contrast, Button); **Another ad** draws a new random ad and clears tags ("No tags yet."); buttons ignored while scanning. `[data-scan]`, `[data-new]`
- [ ] P-QD-03 Tapping a tag highlights the evidence box on the ad (cyan frame), tapping again clears; one at a time. `show()`
- [ ] P-QD-04 Heat map: 565 coloured squares (47 columns); moving the pointer over it makes nearby squares grow and glow white, then cool down (decay 0.92/frame). Caption "Run a finger over them. They like it." RM: no heat. `.dots pointermove heat`
- [ ] P-QD-05 Cost slider: "Videos to tag: 10,000" (500–50,000 step 500), output "≈ $700" (×$0.07, en-US formatting), note "At about $0.07 a video." `#vids`
- [ ] P-QD-06 Facts "So far": 1.42M Tags applied / 50K+ Creatives read / 14 × 565 Layers, and the tags they hold between them. `V.dna facts`

### QM — The Summoning Circle (MCP)
- [ ] P-QM-01 Lead "The company’s knowledge lives behind MCP, so designers and the UA team can produce, upload, analyse and publish ads without leaving the conversation." + "A demonstration. The spells are invented, the servers are not." `V.mcp`
- [ ] P-QM-02 Pentagram SVG: two circles + star, centre "chat", 5 server nodes (fal.ai, Gemini, ElevenLabs, MiniMax, Pixabay) as keyboard-focusable `role=button` (Enter/Space). `SRV`, `.circle`
- [ ] P-QM-03 Calling one server: amber link line from centre, node border amber + pulse, console `“<role>, please.”` then `<server>: <spell>` then `✓ done`; line fades to 25% after 620 ms. Spells: fal.ai "generate_video → a cat, a moon, four seconds" · Gemini "read_creative → hook, pace, palette, talent" · ElevenLabs "speak → “The bowl was never full.”" · MiniMax "generate_clip → tail, slow swish" · Pixabay "search → “kitchen, night, empty bowl”". Roles: Images and video / Reads what it sees / Voices / More motion / Stock footage. `call()`, `one()`
- [ ] P-QM-04 **Make a whole ad**: console "“An ad for second breakfast. Make it dramatic.”", calls Pixabay → fal.ai → MiniMax → ElevenLabs → Gemini in order, then "✓ one ad, five servers, zero tabs". `[data-five]`
- [ ] P-QM-05 Initial console "Tap a server."; only one call sequence at a time. `busy`
- [ ] P-QM-06 Mordor bar "Servers called" (5 camps) resets and advances one fifth per server during Make a whole ad. `road`
- [ ] P-QM-07 Facts "In use": ~90K Agent calls a month / 5 MCP servers: fal.ai, Gemini, ElevenLabs, MiniMax, Pixabay / 1 Conversation. No extra tabs. `V.mcp facts`

### QW — The Watchtower
- [ ] P-QW-01 Lead "Agents read campaign data, spot winners and catch creative fatigue. The tower itself also had to get faster, and quieter." `V.watch`
- [ ] P-QW-02 "The night shift": canvas of 218 coral squares scattered; **Send the triage agent** animates them (2.2 s, staggered) into 16 coloured clusters which then show numbered labels 1–16; console: "218 unread. 06:58 in the morning." → "Reading, grouping, removing duplicates…" → "16 jobs. Coffee is still warm."; button becomes **Have another night** (re-scatter, "218 unread. Again."). Note "The counts are real. Which dot goes where is not." `[data-tri]`
- [ ] P-QW-03 "Dashboard load, at true speed": two bars Before (coral, 9 s) / After (cyan, 0.7 s); **Race them** fills both at true duration (restartable). `content.js mountRace`
- [ ] P-QW-04 Facts "On the record": 5.7% → 1.8% Pipeline error rate / 9 s → 0.7 s Dashboard load / 218 → 16 Overnight incidents, reduced to jobs worth a human’s morning. `V.watch facts`

### QL — LeanBot
- [ ] P-QL-01 Lead "A multi-agent support system for e-commerce, built while I was AI Product Manager at OBK Automation. It was one of 11 AI automation projects there." `V.leanbot`
- [ ] P-QL-02 "Ask the same question twice": 3 question chips (Where is my order? / Can I return it? / Does it come in cat size?); two chat panes **Before** (timer from 12:00:00 counting down in real time "HH:MM:SS left") and **With LeanBot** (3.0 s countdown → "answered" + bot reply). Status "Both timers run at true speed. Bring a book for the left one." → "Right: answered. Left: you are welcome to wait." `mount`
- [ ] P-QL-03 Bot answers: "On its way. I checked the carrier, and here is the tracking link." / "Yes. I have started the return and sent you the label." / "It comes in a box. In our experience that is cat size." Asking again resets both chats and timers. `R`
- [ ] P-QL-04 Facts: 12 h → 3 s Response time / 11 AI automation projects at OBK Automation. `V.leanbot`

### QMI — Mimario
- [ ] P-QMI-01 Lead "Building regulations are long, and the answer is always on another page. Mimario is a RAG assistant: ask in plain language, get the part of the code that applies." `V.mimario`
- [ ] P-QMI-02 "Ask the shelf": 3 question chips (How wide is this corridor allowed to be? / Do I need a second staircase? / May the cat have a window?); canvas of 40 page thumbnails (10×4); search animation scans each page (34 ms) highlighting matches amber, then picks the applicable page green. `pt()`, `hits`
- [ ] P-QMI-03 Console lines: "retrieve: looking for passages that mean the same thing, not just the same words" → "found: pages a, b, c" → "read: page b applies to this question" → "answer: plain words, with the page number attached so you can check it". Initial "Forty pages, no index." Clicking another question cancels the current search. Hits: q1 pages 7,18,29; q2 4,23,32; q3 12,13,36. `con`, `tok`
- [ ] P-QMI-04 Note "The pages are drawings. Real answers need the real regulation, so this demo shows how it looks for them and stops there." Built with: Retrieval-augmented generation, LLM assistant. `V.mimario`

### QS — Social Media Agent
- [ ] P-QS-01 Lead "A content system made of several agents, managed entirely from Telegram. You text it like a colleague. It does the rest." `V.social`
- [ ] P-QS-02 "Text it": chat pane "Content crew" starting with "What are we posting today?"; command chips /idea, /draft, /image, /schedule; each sends the command bubble, shows "typing…" 650 ms, then replies; max 7 bubbles kept; one at a time. `mount`
- [ ] P-QS-03 /idea cycles: "“Things I pushed off a table this week.” Eleven slides." / "“A day in the life.” Sixteen hours of it are a nap." / "“Monday motivation.” The photo is an empty bowl." (prefixed "Idea agent: "). /draft depends on the current idea: "“It was like that when I got here. A thread.”" / "“08:00 nap. 12:00 bigger nap. Consistency is everything.”" / "“Believe in yourself. Also, refill this.”" (prefixed "Writing agent: "). `I`
- [ ] P-QS-04 /image replies with a freshly generated 1:1 toy ad image (secret hook), 200px. /schedule: "Scheduling agent: Booked for 03:00. The audience is awake. So is she." Caption "A toy chat. Its only client is a cat." Built with: Multi-agent orchestration, Telegram. `V.social`

### QME — Medi AI
- [ ] P-QME-01 Lead "Built for a Google ideathon with a 48-hour clock. A good reminder that a deadline is also a design tool." `V.medi`
- [ ] P-QME-02 "Two days, one slider": pixel sky canvas with skyline; slider Hour 0–48 changes day/night colour, sun/moon arc, lit windows at night, cyan progress line; label "Hour N of 48"; **Play the weekend** animates 0→48 (240 ms/hour). Note "How 48 hours tend to go, not a transcript." `mount`
- [ ] P-QME-03 Hour captions: 0 "Hour 0. A theme, a team and a very clean whiteboard." · 6 "The whiteboard is no longer clean." · 12 "First version of the idea. It does too much." · 20 "Second version. It does one thing." · 28 "Somebody says “what if we pivot”. Nobody makes eye contact." · 36 "It works on one laptop. Do not move the laptop." · 43 "Slides. Suddenly it is all slides." · 48 "Hour 48. Hands off the keyboard." `H48`

### DOOR — The Sealed Door / secret files
- [x] P-DOOR-01 View "A sealed folder" (lilac): **"Speak, friend, and enter."** + "The inscription is a riddle. It is also, if you read it slowly, the answer." + Password field + **Speak** + **Just push the door**. `content.js V.friend` — ✓ P4: sealed folder identical (screenshot)
- [x] P-DOOR-02 Password accepted: `mellon` or `friend` (case-insensitive, surrounding spaces and a trailing `.`/`!` allowed); Enter key submits. Wrong: error "The stone does not move. Try the Elvish word for “friend”. It starts with an m." and refocus input. `go()` — ✓ P4: unit (case, spaces, trailing ./!, Turkish İ) + e2e Enter submits
- [x] P-DOOR-03 "Just push the door" opens it without a password. `[data-push]` — ✓ P4: e2e game.spec
- [x] P-DOOR-04 Opened: **"Well met."** + "Behind the door: no treasure, three files and some cat hair." + three files: **progress.bar** ("One does not simply finish loading." → road view), **a page that is not here** ("It was here a minute ago." → 404), **alba.personnel** ("Confidential. She reads it nightly." → Alba file). Grants **Alba’s Trust**; door stays open for the session (re-opens directly inside). `open()`, `KOS.state.door` — ✓ P4: e2e windows.spec: Well met. focused, Alba’s Trust toast, files open road/alba tabs and a real 404 URL; door persisted
- [x] P-DOOR-05 Terminal `speak friend` / `speak mellon` / `mellon` sets the door open, prints "The stone moves." and opens the folder. (P-TCMD) — ✓ P6: e2e terminal.spec: speak friend, mellon

## 12. VIEW — other windows

- [x] P-VIEW-01 About (cyan): title **"Product Brain, Developer Hands."**, lead "Kadir Zeyrek, mostly called Kaze. AI Automation Developer at NativeMinds, where I build the creative factory behind kitUP." `content.js V.about` — ✓ P4: About screenshot identical (view.about)
- [x] P-VIEW-02 About quote (lilac, Jersey): "I’ve taught agents to write ads, read dashboards and launch campaigns. Writing this About section, I did myself. Mostly." `V.about` — ✓ P4: About screenshot identical
- [x] P-VIEW-03 About "One character, three classes": Creative Technologist — "You are inside the evidence. The cat has a skeleton and no sprite sheet." · MarTech AI Engineer — "From ad creative to campaign launch: Meta, TikTok and Google Ads APIs, Creative DNA, performance agents." · AI Engineer — "Agents, MCP servers, durable workflows, RAG. If it involves AI, I am probably up for it." `V.about` — ✓ P4: About screenshot identical (facts from view.about.classes)
- [x] P-VIEW-04 About "Inventory" chips: Agentic AI, LLM agents, MCP servers, Durable workflows, RAG, n8n, fal.ai, Gemini, ElevenLabs, MiniMax, Meta Ads API, TikTok Ads API, Google Ads API; buttons **Get in touch** (Contact), **Timeline archives**. `V.about` — ✓ P4: skills chips + Get in touch / Timeline archives links
- [x] P-VIEW-05 Timeline archives (cyan): ordered list (amber "when" column): Dec 2025 – now — AI Automation Developer, NativeMinds (kitUP) — "In-house creative factory and growth platform for an app with more than 37M users. Creative pipelines, Creative DNA, MCP servers, performance agents." · 2025 — AI Product Manager, OBK Automation — "11 AI automation projects, including LeanBot." · 2021 – 2025 — Co-founder and TPM, TradeWizz — "SaaS for Amazon sellers." · Earlier quests — Co-founder, Albatros Caravan. Project Director, ADABTE · Oct 2026 — Speaker, n8n × fal Meetup İzmir — "134 registrations." · May 2026 — Workshop: “Storyboard to Video” — "At the first official n8n workshop in İzmir." `content.js timeline()` — ✓ P4: Timeline screenshot identical (timeline_entries)
- [x] P-VIEW-06 CV "Curriculum vitae" (820, cyan): h2 "Kadir Zeyrek (Kaze)", lead "Creative Technologist & MarTech AI Engineer", meta "Agentic AI, LLM agents, MCP. AI pipelines from ad creative to campaign launch.", contact line "hey@kazeai.dev · linkedin.com/in/kadir-zeyrek · github.com/8kaze8". `V.cv` — ✓ P4: CV screenshot identical
- [x] P-VIEW-07 CV buttons: **Download PDF** (`/cv.pdf`), **Print this page**, **Contact**. `V.cv` — ✓ P4: Download PDF → /cv.pdf (307 → Storage, application/pdf 200), Print, Contact
- [x] P-VIEW-08 CV sections: Experience (same timeline), Selected results (13 AI creative pipelines… / 1.42M tags on 50K+ creatives, about $0.07 a video / ~90K agent calls a month through MCP / 5.7% → 1.8% pipeline error rate / 9 s → 0.7 s dashboard load / 25+ production n8n workflows, 450+ nodes), Projects (Mimario, Social Media Agent, Medi AI). `V.cv` — ✓ P4: CV sections from view.cv + timeline
- [x] P-VIEW-09 CV is printable: Print adds `print-cv` to body and calls `window.print()`; print stylesheet shows only the CV pane in black-on-white, hides all chrome (top bar, frame ears/tabs/paws, buttons marked `noprint`). `V.cv mount`, `os.css @media print`, `v2.css @media print` — ✓ P4: e2e shell.spec: print media shows only the CV pane, black on white, no chrome
- [x] P-VIEW-10 Contact (600, cyan): **"Hire the human."** + "The cat is not available. She has commitments." + 4 link cards (icon + name + text): Email hey@kazeai.dev (`mailto:`), LinkedIn linkedin.com/in/kadir-zeyrek (new tab), GitHub github.com/8kaze8 (new tab), CV as PDF cv.pdf (`/cv.pdf`) + **Read the CV here instead**. `content.js KOS.links`, `V.contact` — ✓ P4: Contact screenshot identical; external links new tab, mailto, /cv.pdf
- [x] P-VIEW-11 alba.personnel (rose): "Alba" / "Class: Rogue. Alignment: chaotic, then asleep." / "Review period: all of them" facts: Strengths "Lasers. Yarn. Sitting on whichever window you are reading." · To improve "Judging the width of windows." · Salary "Second breakfast." `V.alba` — ✓ P4: alba.personnel identical (screenshot)
- [x] P-VIEW-12 Facts lists render as 2-column definition lists (amber Jersey term) on desktop, stacked on mobile. `.facts` — ✓ P4: facts two-column desktop, stacked mobile (screenshots)
- [x] P-VIEW-13 progress.bar (coral): "Walking to Mordor", full-size Mordor bar with 5 camps and %; status line; **Start walking** / **Take the eagles**. `mordor.js KOS.mordorRoad` — ✓ P4: progress.bar identical (screenshot)
- [x] P-VIEW-14 Walking: 50 ms ticks +0.85% (slows to +0.16% between 84% and 90%); button becomes **Keep walking** (restart from current), at arrival **Walk it again** (resets to Shire). `mordorRoad` — ✓ P4: Playwright: Start → Keep walking (20 % after 1.2 s, "Stopping for second breakfast"), Walk it again at arrival
- [x] P-VIEW-15 Road captions: <16% "Leaving the Shire" · <36% "Stopping for second breakfast" · <58% "Avoiding the mines. Entering the mines." · <82% "Nobody brings up the eagles" · <100% "99%. One does not simply finish loading." · 100% "Delivered. Crash-safe and resumable, like everything else here." `line()` — ✓ P4: captions from mordor.quips.road (Playwright)
- [x] P-VIEW-16 Take the eagles: flies straight to 100% by eagle (counts as arrival → ring drop), caption "Oh. That was an option the whole time." `[data-eagle]` — ✓ P4: Playwright: eagles → 100 %, "Oh. That was an option the whole time.", Walk it again

## 13. AD — Ad Forge

- [ ] P-AD-01 Window "Ad Forge" (900, amber): h2 + lead "Pick three things. A tiny pipeline draws the ad in front of you, checks it, and tags it. No AI is called: it is all code and one cat." `ad.js KOS.views.adforge`
- [ ] P-AD-02 Entry points: strip Ad Forge, Roof "Project an ad on it", terminal `forge`/`adforge`/`open adforge`, `ls` → adforge*, Creative Factory "Make your own ad", Loot curio. 
- [ ] P-AD-03 Product picker (2×2 cards with pixel product art): **The Red Dot** (laser pointer, CTA "Pounce now"), **Endless Yarn** ("Unroll it"), **Second Breakfast** (bowl, "Refill"), **The Box** ("Get in"). `P`
- [ ] P-AD-04 Hook picker: Question, Secret, Proof, Offer; below it the live headline preview in quotes. `HOOKS`, `[data-copy]`
- [ ] P-AD-05 Headlines (product × hook): Red Dot — "Bored at 3 a.m.?" / "You will never catch it." / "Tested on one very serious cat." / "Buy one dot. Chase it forever." · Endless Yarn — "Who unrolled the living room?" / "It was always about the sofa." / "Nine lives. One ball of yarn." / "One ball. All your furniture." · Second Breakfast — "Already had breakfast?" / "The bowl was never full." / "Approved by Alba. Twice." / "Two breakfasts. One bowl." · The Box — "Why buy the toy?" / "If it fits, she sits." / "Ten out of ten. Sat in it." / "Free toy with every box." `P.copy`
- [ ] P-AD-06 Format picker: 4:5 (default), 9:16, 1:1. Before forging, changing format redraws the empty bench; after forging, it re-renders the same ad in the new format immediately. `[data-k=fmt]`
- [ ] P-AD-07 Random per forge (seeded): palette (Moonlight, Midnight, Alarm, Lantern, Yarn, Catnip), layout (Headline first / Product first / Talent first), backdrop (rays, checks, moon, stripes, dots), Alba pose (sit, stand, loaf, stalk, angry, air). `PALS`, `LAY`, `BG`, `POSES`, `spec()`
- [ ] P-AD-08 Ad rendering: pixel-art at low res ×4 — dithered backdrop, product art drops in, Alba (real renderer, posed still) slides in from the right (long poses face right), headline in Jersey auto-sized to fit its box with outline, CTA button (text colour chosen by contrast) + product name brand line. `draw()`
- [ ] P-AD-09 **Forge it** runs steps with log + progress: backdrop "backdrop: <bg>, palette “<name>”" (650 ms) → "product: <name>" (480) → "talent: one cat, <pose>" (520) → "copy: typing…" (700, letters typed) → "button, brand line" (360) → check (800): "check: contrast X.X:1 pass|fail, safe area pass|fail" with the safe frame highlighted. Initial log "The bench is empty." `forge()`
- [ ] P-AD-10 Contrast check passes at ≥ 4.5:1 (headline ink vs background); safe area = headline & CTA ≥ 6px inside the edges. `contrast`, `safe`
- [ ] P-AD-11 During forging the button is disabled; afterwards it reads **Forge another**; the canvas `aria-label` becomes "Generated ad for <product>. Headline: <text>". `forge()`
- [ ] P-AD-12 Mordor bar (6 camps, "Ad Forge pipeline", no %) walks the 3510 ms pipeline and arrives at 100% when done. `road`
- [ ] P-AD-13 After forging: **Creative DNA** — "Read from the finished layout. Tap a tag to see what it is talking about." 10 tag chips appear staggered: Hook, Words ("N in the headline"), Layout, Product, Talent ("Cat"), Pose (Sitting/Strolling/Loafing/Stalking/Offended/Mid-leap), Palette, Backdrop, Contrast ("X.X : 1"), Button (CTA). Tapping highlights the evidence box on the ad (toggle); on mobile it scrolls the ad into view. `tags()`, `tagUI`
- [ ] P-AD-14 **Same ad, other homes**: 4:5, 9:16, 1:1 thumbnails (current one amber); clicking switches the main ad to that format and scrolls to it. `.variants`
- [ ] P-AD-15 **Another take**: re-forges with a new random seed, same product/hook. `[data-take]`
- [ ] P-AD-16 **Download PNG**: renders at ×8 and downloads `ad-forge-<product>-<WxH>.png` (e.g. `ad-forge-laser-4x5.png`). `[data-save]`
- [ ] P-AD-17 **Put it on the moon**: renders the ad 1:1, closes the window, moves camera to the Roof, skins the D20 moon with it (P-MOON-08) and says "Your ad is on the moon." `[data-moon]`, `KOS.on('moon')`
- [ ] P-AD-18 Forging grants **Your First Creative** and emits `made` (world bump). `KOS.grant('made')`
- [ ] P-AD-19 Mobile: controls and bench stack in one column. `.forge @media`

## 14. TERM — Terminal

### Shell & editor
- [x] P-TERM-01 Window "Terminal" (mint accent), dark CRT pane; welcome line "KazeOS 2.0, kernel: cat. Type / for commands, or start with neofetch." (`/` and `neofetch` clickable). `terminal.js mount` — ✓ P6: e2e terminal.spec: welcome text + mint accent tab; pixel-identical to prototype (Playwright screenshot diff 0 px in the log area)
- [x] P-TERM-02 Prompt `kaze@kazeos ~ %` (user cyan, path lilac, `%` dim); each run echoes the highlighted command line. `PROMPT` — ✓ P6: e2e terminal.spec: label + echoed line `kaze@kazeos ~ % …` (y-user/y-path/y-op spans)
- [x] P-TERM-03 Live syntax highlighting of the input: known command cyan, prefix of a known command plain, unknown coral; `"strings"` amber, numbers lilac, `-flags` sky, args ink, `|` and leading `/` dim. Input is transparent over a highlighted copy with a block cursor (blinking when focused). `hl()`, `.ed` — ✓ P6: unit parse.test (highlight kinds) + e2e terminal.spec: .y-cmd/.y-str/.y-num/.y-flag/.y-arg/.y-bad/.y-op; block cursor CSS verbatim
- [x] P-TERM-04 Ghost autocomplete (dim): from history first, then command names; for a command that takes an argument, after "name " shows the argument hint (e.g. `<quest>`, `<text>`, `[percent]`). Tab or → (at end) accepts a completion (not an argument hint). `paint()`, `ghost` — ✓ P6: unit (ghostFor: history first, names, arg hint) + e2e terminal.spec: `neo`→`fetch`, Tab accepts, `open ` shows `<quest>`
- [x] P-TERM-05 History: ↑/↓ walk previous commands (deduped consecutive), current draft restored; history survives closing the window (session). `hist` — ✓ P6: unit (remember dedup) + e2e terminal.spec: ↑/↓ walk, draft restored, survives exit/reopen
- [x] P-TERM-06 Ctrl+C on empty selection prints the line with `^C` and clears; Ctrl+L clears the log. `keydown` — ✓ P6: e2e terminal.spec: Ctrl+C prints line + ^C and clears; Ctrl+L empties the log
- [x] P-TERM-07 Log persists across close/reopen and `exit` within the session. `saved` — ✓ P6: e2e terminal.spec: log (echo) still there after exit and reopen (DOM nodes kept for the visit)
- [x] P-TERM-08 While a command runs the input dims and new commands are ignored. `busy` — ✓ P6: e2e terminal.spec: `.term.busy`, `.term-in` opacity .55, Enter while busy ignored
- [x] P-TERM-09 Leading `/` is optional for every command (`/neofetch` = `neofetch`). `run s.replace(/^\//)` — ✓ P6: unit parseCommand(`/neofetch`) + e2e `/whoami`
- [x] P-TERM-10 Clicking the log (not on a link/button, no text selected) focuses the input on desktop; on mobile the input is not auto-focused after actions. `log click`, `focus()` — ✓ P6: engine: log click focuses (desktop only, not on links/selection); e2e terminal.spec mobile: input not auto-focused
- [x] P-TERM-11 Input max 160 characters, no autocorrect/capitalize/spellcheck, `enterkeyhint=go`. `input attrs` — ✓ P6: e2e terminal.spec: maxlength 160, enterkeyhint go, autocapitalize/autocorrect off, spellcheck false

### Slash palette
- [x] P-TERM-12 Typing `/` (or the `/` chip, or the `/` link) opens a palette above the input listing commands grouped by category headers: core, art, play, secrets; secrets header shows "N more, not listed" while hidden commands remain. `palette()` — ✓ P6: e2e terminal.spec: `/` chip opens; headers core/art/play/secrets + "3 more, not listed"; 39 options
- [x] P-TERM-13 Filtering as you type: name prefix matches first, then substring, then description matches (query > 2 chars); matched part underlined in cyan; argument hint shown in italics; description column. `palette()` — ✓ P6: unit paletteOptions (prefix → substring → description > 2) + e2e terminal.spec: `<u>pi</u>`, `/plumb` → pipes, `<quest>` hint
- [x] P-TERM-14 Empty result: "Nothing on the list by that name. Enter runs it anyway." `palette()` — ✓ P6: e2e terminal.spec: `/zzzz` → "Nothing on the list by that name. Enter runs it anyway."
- [x] P-TERM-15 ↑/↓ move the selection (wraps, scrolls into view); mouse hover selects; click chooses; Tab completes the selected name into the input (+ space if it takes an argument) without running; Enter runs the exact match or the selected item; commands that require an argument fill `/name ` instead of running; Esc closes only the palette. `mark()`, `choose()`, `keydown` — ✓ P6: e2e terminal.spec: arrows wrap + aria-selected, Tab completes, `/fig` Enter fills `/figlet `, exact Enter runs, click chooses, Esc closes only the palette
- [x] P-TERM-16 Palette closes when the input no longer starts with `/`, contains `|`, or has an argument (except multi-word commands like `feed alba`). `palette() close` — ✓ P6: unit paletteOpen + e2e terminal.spec: closes on `|`/argument, stays for `/feed a`
- [x] P-TERM-17 ARIA: input is a `combobox` with `aria-expanded`, `aria-controls`, `aria-activedescendant`; palette `listbox` with `option`s `aria-selected`. `html` — ✓ P6: e2e terminal.spec: combobox aria-expanded/-controls/-activedescendant, listbox/option aria-selected

### Chips
- [x] P-TERM-18 Chips row (desktop and mobile, horizontally scrollable): `/` (opens palette) then: neofetch, donut, `figlet hi | lolcat`, sl, matrix, walk, aquarium, fire, nyan, albasay, pipes, fortune, feed alba, roll d20, help. Clicking runs immediately. `CHIPS` — ✓ P6: e2e terminal.spec: 16 chips in order, click runs

### Command registry (category · name · description · arg)
- [x] P-TCMD-01 core: help "Show every command. Well, almost." · whoami "Who you are, and who I am" · about "The short version of Kaze" · ls "List things. Type it carefully." · quests "The projects, with numbers" · lab "The Research Lab, where posts live" · open `<quest>` "Open a quest" · cv "Print the CV here" · contact "Email, LinkedIn, GitHub" · loot "What you have found so far" · date "Date, plus the nearest meal" · echo `<text>` "Say it back. Good with pipes." · clear "Clean the screen" · exit "Close the terminal". `CMD` — ✓ P6: unit commands order + seed descriptions; e2e palette
- [x] P-TCMD-02 art: neofetch "System info, with a cat" · albasay `[text]` "Alba says it for you" · figlet `<text>` "Big letters" · lolcat "Rainbow. Pipe things into it." (runs `figlet kazeos | lolcat`) · fortune "One sentence of doubtful wisdom" · donut "A donut, in 3D, in text" · matrix "Digital rain. Also cmatrix." · fire "Warm your cursor" · pipes "Plumbing as a screensaver" · aquarium "Fish. And one spectator." · nyan "Alba, a box and a rainbow" · walk `[percent]` "To Mordor, by progress bar" · sl "You meant ls". `CMD` — ✓ P6: e2e palette/help
- [x] P-TCMD-03 play: feed alba "Fill the bowl" · pet alba "Gently" · roll d20 "Throw the die" · forge "Make an ad" · laser "Toy: laser" · yarn "Toy: yarn" · nap "Quiet hours" · wake "Open the whole world" · calm "Put it back to sleep". `CMD` — ✓ P6: e2e play test
- [x] P-TCMD-04 secrets (listed): sudo "Ask for more power" · rm -rf / "Please do not" · vim "Enter. Never leave.". Hidden until their loot is found: love "Sheet A-01" (after Sheet A-01), hackkaze "Root access, sort of" (after Root Access Badge), speak friend "The sealed folder" (after Alba’s Trust). Hidden commands still run when typed. `CMD hide`, `seen()` — ✓ P6: unit hidden by trigger + e2e terminal.spec: seeded c6/c7/l10 lists them, help "You found every secret."
- [x] P-TCMD-05 Aliases: cmatrix→matrix, mordor→walk, cowsay→albasay, hack→hackkaze (prints "hack → hackkaze"), adforge→forge, `?`→help, man→help, inventory→loot, `:q`/quit→exit, emacs→vim, lls/lsl/sls/l/`l s`/`s l`→sl. Extra known words: cat, cd, mellon, alba, q. `ALIAS`, `KNOWN` — ✓ P6: unit parseCommand aliases + e2e `hack → hackkaze`, cmatrix, quit, emacs, `l s`
- [x] P-TCMD-06 `help`: one row per category with clickable command names (commands needing an argument fill the input instead of running), then "Type / for the menu. Tab completes, arrows remember, pipes work: “fortune | albasay | lolcat”." + " N command(s) are/is missing from this list on purpose." or " You found every secret." `a==='help'` — ✓ P6: e2e terminal.spec: 4 rows, buttons run / fill, footer + "3 commands are missing…"
- [x] P-TCMD-07 `whoami`: "You: a guest with good taste. / Me: Kadir Zeyrek (Kaze). Creative Technologist & MarTech AI Engineer. / Product Brain, Developer Hands." + **More** (About). `TEXT.whoami` — ✓ P6: e2e terminal.spec verbatim + More
- [x] P-TCMD-08 `about` / `cat about`: "I’ve taught agents to write ads, read dashboards and launch campaigns. Writing this, I did myself. Mostly." + More. `a==='about'` — ✓ P6: e2e terminal.spec `cat about` verbatim
- [x] P-TCMD-09 `ls`: `quests/  about  cv  contact  adforge*  loot/  sealed/  alba (in use)` — each item a link opening that view (alba not a link). `ls quests` = quests list, `ls loot` = loot list. `a==='ls'` — ✓ P6: e2e terminal.spec: 7 links + dim alba; `about` opens /en/about
- [x] P-TCMD-10 `quests` / `ls quests`: one line per quest: id link + `<Name>. <num>` dim. `a==='quests'` — ✓ P6: e2e terminal.spec: id links + dim name/metric
- [x] P-TCMD-11 `lab`: one line per post (title link → post; "draft, sample" or read time) + "Go down to the lab" link. `a==='lab'` — ✓ P6: e2e terminal.spec: posts + "Go down to the lab" (seed has samples only, P4 note)
- [x] P-TCMD-12 `open|cd|cat <x>`: resolves quest ids, partial quest names (letters/digits only), and quests/about/cv/contact/loot/adforge/timeline/mordor/alba → prints "Opening <x>…" and opens after 160 ms; unknown → "<cmd>: <x>: you shall not pass. Try “quests”." (`nothing` if empty). `find()` — ✓ P6: unit findTarget + e2e terminal.spec: Opening watchtower… → URL; cd nowhere / open → you shall not pass
- [x] P-TCMD-13 `cv` / `cat cv`: text CV (KADIR ZEYREK (KAZE), 4 experience lines, "Stage  n8n × fal Meetup İzmir, Oct 2026. n8n workshop İzmir, May 2026") + "Open the full CV" + `cv.pdf` link. `a==='cv'` — ✓ P6: e2e terminal.spec: heading, rows, Open the full CV + /cv.pdf
- [x] P-TCMD-14 `contact` / `cat contact`: Email/LinkedIn/GitHub/CV as PDF lines, padded labels, links. `reach()` — ✓ P6: e2e terminal.spec: padded labels, mailto, _blank for http
- [x] P-TCMD-15 `cat` / `cat alba`: albasay "You asked for a cat." `a==='cat'` — ✓ P6: e2e terminal.spec: albasay "You asked for a cat."
- [x] P-TCMD-16 `loot`: "N of 18 found. Open the bag" (green) + one line per found item (name + dim value). `a==='loot'` — ✓ P6: e2e terminal.spec: "0 of 18 found. Open the bag"
- [x] P-TCMD-17 `date`: `<Day Mon DD YYYY HH:MM:SS>. Roughly second breakfast.` `TEXT.date` — ✓ P6: e2e terminal.spec: format + "Roughly second breakfast."
- [x] P-TCMD-18 `echo <text>` prints text (strips one pair of surrounding quotes); `fortune` prints a random fortune (amber) from 22. `TEXT.echo`, `KOS.fortunes` — ✓ P6: e2e terminal.spec: quotes stripped; fortune amber
- [x] P-TCMD-19 `clear` empties the log; `exit`/`:q`/`quit` saves the log and closes the window; `q` → "Nothing is running. You are safe." `run()` — ✓ P6: e2e terminal.spec: clear empties; exit/quit close and keep the log; q line
- [x] P-TCMD-20 `feed alba`/`feed` → feeds and prints "Kibble away. Look up." or "She is already eating. Give her a second." `a==='feed'` — ✓ P6: e2e terminal.spec
- [x] P-TCMD-21 `pet alba` pets Alba and prints "prrr". `a==='pet'` — ✓ P6: e2e terminal.spec: prrr
- [x] P-TCMD-22 `laser|yarn|nap` set the toy: "Toy: laser. Alba is interested." / "Toy: yarn. Alba is interested." / "Quiet hours." `run()` — ✓ P6: e2e terminal.spec: toy buttons follow
- [x] P-TCMD-23 `wake` → "The whole world is open. Close this window to look at it."; `calm` → "Shh." `run()` — ✓ P6: e2e terminal.spec: wake lights 9 rooms; calm → Nap
- [x] P-TCMD-24 `forge`/`adforge` opens Ad Forge. `run()` — ✓ P6: e2e terminal.spec: Ad Forge tab (P5 placeholder pane)
- [x] P-TCMD-25 `vim`/`emacs` → "We both know you would never get out. Type :q to practise." `run()` — ✓ P6: e2e terminal.spec
- [x] P-TCMD-26 `sudo …` → amber "Alba is the root user." + "She has reviewed your request and is now sitting on it." + grants Root Access, Revoked. `a==='sudo'` — ✓ P6: e2e terminal.spec: lines + Root Access, Revoked toast
- [x] P-TCMD-27 `rm` with `rf` in args: prints "removed /usr/share/patience", "removed /etc/plans/2027", "removed /home/kaze/unfinished-side-projects", "removed /var/log/who-did-this" (260 ms apart, coral), screen quake, "rm: cannot remove ‘/alba’: device or resource is asleep", "Rolling back. Durable workflows, remember?", grants Root Access, Revoked. `a==='rm'` — ✓ P6: e2e terminal.spec: 4 removed lines, quake (hero + moon), rollback, loot
- [x] P-TCMD-28 `speak friend|mellon` / `mellon` → "The stone moves." + opens Sealed folder (already open inside); `speak <other>` → "Speak what, exactly?" `a==='speak'` — ✓ P6: e2e terminal.spec: speak hello/friend, mellon → "Well met."
- [x] P-TCMD-29 `alba` → amber "mrrp?". `a==='alba'` — ✓ P6: e2e terminal.spec
- [x] P-TCMD-30 Unknown → "<cmd>: command not found. Alba may have eaten it. Try help." (help clickable). `run() else` — ✓ P6: e2e terminal.spec: help clickable
- [x] P-TCMD-31 `ls` typos → train: `sl`, `l`, `l s`, `s l`, `lls`, `lsl`, `sls` print "ls? No. Train." then run the `sl` show; a bare `s` or `l x` is "command not found". `a0==='s'/'l'` — ✓ P6: unit + e2e (`l s` train, `s`/`l x` not found)
- [x] P-TCMD-32 Commands from the Research Lab (`KOS.runInTerminal`) open the terminal tab and print "Sent from the Research Lab. Back to the post" (link back) before running. `KOS.termGo` — ✓ P6: terminal side: `runInTerminal(cmd, from)` (unit session.test: lab-run, openApp, queue until mounted; `from` prints the back link). The post buttons are P7

### Pipes
- [x] P-TERM-19 `|` pipes text between text commands: walk, fortune, echo, date, whoami, figlet, albasay, ls, neofetch (text form). e.g. `fortune | albasay | lolcat`. `pipe()`, `TEXT` — ✓ P6: unit planPipe/runPipe + e2e terminal.spec: fortune|albasay|lolcat, walk|echo (62 %), whoami|ls|neofetch|date|echo
- [x] P-TERM-20 `… | lolcat` at the end renders the result as an animated rainbow gradient (5 s loop); piping a show (`donut | lolcat` etc.) runs the show in rainbow colours. `bowed`, `.bow`, `Screen rainbow` — ✓ P6: e2e terminal.spec: `p.art.bow` with the `bow` animation; `donut | lolcat` runs the rainbow screen
- [x] P-TERM-21 Pipe errors: known non-text command → "That pipe does not fit: X is not a text command. Try “fortune | albasay | lolcat”."; unknown → "X: command not found, so the pipe is dry."; nothing before lolcat → "lolcat wants something to read. Try “figlet hi | lolcat”." `pipe()` — ✓ P6: unit + e2e terminal.spec: the three pipe errors verbatim
- [x] P-TERM-22 `figlet … | albasay` keeps the big letters intact inside Alba's speech bubble. `albasay raw` — ✓ P6: unit prototype.test (albasay raw = prototype) + e2e figlet hi | albasay keeps █

### ASCII effects (shows)
- [x] P-TERM-23 Shows (donut, fire, pipes, matrix, aquarium, nyan, sl) take over the terminal pane as a character-cell canvas (IBM Plex Mono 15px desktop, 12.5px mobile, 20px wide); footer "<name>  any key, q or Ctrl+C to stop" (mobile "tap to stop"); any key (not modifiers) or tap after 250 ms stops; opening/closing a window or a panic also stops. `KOS.playFx`, `KOS.session` — ✓ P6: e2e terminal.spec: canvas show, footers ("any key, q or Ctrl+C to stop" / "tap to stop"), key/tap after 250 ms; opening a window stops it; panic via bus (session)
- [x] P-TERM-24 When a show ends early the log prints `^C`, then the show's goodbye line. `show()` — ✓ P6: e2e terminal.spec: ^C + goodbye per show
- [x] P-TERM-25 `neofetch`: ASCII Alba logo generated from her real pixels (coat colours as characters, 34 cols or 26 when narrow) next to fields, revealed line by line: kaze@kazeos / OS KazeOS 2.0 / Kernel cat / Host Ankara / Shell Creative Technologist / DE MarTech AI Engineer / Uptime years / Packages n8n, MCP, Claude, fal.ai, Gemini, ElevenLabs / WM Alba (moves windows by hand) / Display <W>x<H>, some glow / CPU Product Brain / GPU Developer Hands / Memory 14 layers, 565 tags / Cat Alba; + 10 colour swatches (line, cyan, mint, lime, amber, coral, rose, lilac, sky, ink). Mobile keeps the cat in view while printing. `INFO`, `neofetch()`, `KOS.asciiAlba` — ✓ P6: e2e terminal.spec: logo from her pixels (`n-*` spans, unit logoFromPixels), fields, Display WxH, 10 swatches; screenshot identical to prototype at 1440 and 390
- [x] P-TERM-26 `albasay [text]`: speech bubble (wraps 12–46 cols) + ASCII cat; text types in with the mouth animating (o.o/ooo), then the cat blinks (-.-) twice; default text random from 10 cat lines. `albasay()`, `KOS.catLines` — ✓ P6: unit prototype.test (albasay/wrapText = prototype) + e2e bubble; typing mouth + blink ported
- [x] P-TERM-27 `sl`: train (KazeOS locomotive with a cat in the cab + cars "n8n / 25+ workflows", "MCP / 5 servers", "kitUP / 13 pipelines", "KIBBLE / fragile"), rolling wheels, smoke puffs, crosses right→left; goodbye "You meant ls. The train did not care." `FX.sl` — ✓ P6: unit prototype.test: sl frames identical to ascii.js (seeded); e2e: ends by itself with the goodbye, no ^C
- [x] P-TERM-28 B "wide" `sl`: the train runs full-screen over the whole page (transparent background, no footer, clicks pass through), solid behind its own shapes, knocks headline letters and makes Alba backflip (P-HEAD-08/09). `KOS.hooks.wide`, `.show.wide.fx-sl` — ✓ P6: e2e terminal.spec: `body > .show.wide.fx-sl`, no footer, pointer-events none; letters knocked; screenshot side by side with prototype
- [x] P-TERM-29 `matrix`/`cmatrix`: katakana/digit rain with bright heads, occasional amber falling words (ALBA, KAZE, MEOW, FEEDME, N8N, MCP, PURR, FOLLOWTHEWHITEPAW); goodbye "There is no spoon. There is no bowl either."; B: full-screen "wide" variant between top bar and bottom bars. `FX.matrix`, `.show.wide` — ✓ P6: unit prototype.test (matrix frames identical, amber words) + e2e wide matrix in body
- [x] P-TERM-30 `donut`: lit 3D torus with depth buffer; pointer position changes rotation speeds; goodbye "It was load-bearing." `FX.donut` — ✓ P6: unit prototype.test (donut frames identical incl. pointer input) + e2e; screenshot identical
- [x] P-TERM-31 `fire`: rising fire simulation with wind; the pointer is a match adding heat; goodbye "Everything is fine. Alba enjoyed the warmth." `FX.fire` — ✓ P6: unit prototype.test (fire frames identical incl. the match) + e2e
- [x] P-TERM-32 `pipes`: 3–5 coloured box-drawing pipes grow and turn; fades and restarts when 62% full; goodbye "No leaks. First time for everything." `FX.pipes` — ✓ P6: unit prototype.test (pipes identical) + shows.test (fade at 62 %) + e2e
- [x] P-TERM-33 `walk [percent]`: Mordor text bar animates to the percent (default 100) over max(0.7 s, p×3.4 s), easing and stalling at 99% before 100%, with the quip for the current position; at 100% adds "There is a scenic route too." (link → progress.bar). In a pipe without argument it prints a static bar at 62%. `walk()`, `TEXT.walk` — ✓ P6: e2e terminal.spec: walk 40 → 40 % + quip; mordor → 100 %, md-hot, "scenic route" opens progress.bar; pipe default 62 %
- [x] P-TERM-34 `figlet <text>`: own 5-row font (A–Z, 0–9, punctuation, ♥), Turkish/accents normalised; wide terminals get double-size blocks with a box-drawing shadow, narrow (< 62 cols) a compact half-block style; wraps by words; reveals line by line in cyan; > 24 letters → "Alba stopped reading after 24 letters."; empty → "figlet needs a word. Using a good one." (prints "kazeos"); unsupported → "Those letters are not in the box. Try plain ones." `KOS.figlet` — ✓ P6: unit prototype.test: figlet identical to ascii.js for 8 inputs (wide/narrow/Turkish/wrap) + e2e messages
- [x] P-TERM-35 `lolcat` alone runs `figlet kazeos | lolcat`. `a==='lolcat'` — ✓ P6: e2e terminal.spec: `lolcat` alone → figlet kazeos rainbow
- [x] P-TERM-36 `fortune`: 22 fortunes (LOTR/D&D/AI jokes incl. "Some commands are not on any list. Love is one of them."). `KOS.fortunes` — ✓ P6: seed terminal.fortunes (22, EN+TR); prototype.test checks the prototype count; e2e fortune is amber
- [x] P-TERM-37 `aquarium`: wave top, sand, swaying weed, 7 fish species in colours, bubbles; pointer startles nearby fish ("!" and dash away); every few seconds Alba's ASCII face rises from the bottom, eyes follow the nearest fish, which panics and flees; goodbye "Nobody was eaten. Alba would like that on record." `FX.aquarium` — ✓ P6: unit prototype.test (aquarium frames identical: peek, startle, bubbles) + e2e
- [x] P-TERM-38 `nyan`: a cardboard box labelled ALBA with a cat head, 6-colour rainbow trail, star field, caption "Alba has nyaned for X seconds"; goodbye "Nyaned for X seconds. A personal best." `FX.nyan` — ✓ P6: unit prototype.test (nyan identical) + e2e terminal.spec: "Nyaned for X seconds. A personal best."
- [x] P-TERM-39 Art output never wraps: column count is measured from the actual font. `cols()` — ✓ P6: engine cols() measures the font like terminal.js; e2e mobile: no overflow after neofetch/figlet/cv

### HACK — hackkaze (unlisted until found)
- [x] P-HACK-01 Prints dim "SIMULATION. Every host, port and password below is made up." then a green full-pane session (footer "hackkaze  any key to abort" / mobile "tap to abort"). `hack()` — ✓ P6: e2e terminal.spec: SIMULATION line, green session, footers
- [x] P-HACK-02 Sequence: typed "Initializing exploit..." → "target: kaze@kazeos (fictional, like most targets)" → "scanning ports" → 22/tcp open "ssh, guarded by cat" · 80/tcp open "you are standing in it" · 1337/tcp filtered "treat jar" · 5678/tcp open "25+ workflows, all awake" · 9999/tcp closed "litter box. do not scan". `hack()` — ✓ P6: e2e terminal.spec: typed init, target note, 5 ports
- [x] P-HACK-03 "bypassing firewall" `[####…]` bar (700 ms) → 9 hex-dump lines with amber words (..meow.., .kibble., purr.exe, ..n8n..., .box.box, =^.^=...) → "bypassing the purr-wall" bar that stalls at 99% → 3 dumps. `bar()`, `dump()` — ✓ P6: e2e terminal.spec: bars, dumps, purr-wall stall (ported timings)
- [x] P-HACK-04 "walking to the mainframe" + Mordor text bar. `wp` — ✓ P6: e2e terminal.spec: mainframe walk with the text bar
- [x] P-HACK-05 "stealth check: d20 → " spins 12 random numbers then lands (amber, coral for 1). `hackkaze N` with N 1–20 forces the result (e.g. `hackkaze 1`, `hackkaze 12`). `hack(force)` — ✓ P6: unit forcedHack + e2e terminal.spec: `hackkaze 12` → d20 → 12
- [x] P-HACK-06 Success branch: "cracking password (dummy)" slot-machine letter grid locks letters in random order to one of: alba_is_root_42, second_breakfast, feed_me_at_0500, hunter2_but_cat, you_shall_not_pw; "password found: <pw> (dummy. it opens nothing)"; 3 dumps; big figlet "access granted" (amber); a giant paw slams up from below and types `asdfghjkl;;;;;;…`. `PW` — ✓ P6: e2e terminal.spec: slots, dummy password, figlet, paw
- [x] P-HACK-07 Success ending in the log: "d20 → N. ACCESS GRANTED" (green), typed amber "...just kidding. You can’t hack Kaze. But you can hire him.", albasay "That was my keyboard.", contact lines, "Open contact" / "Open the CV" links, grants Root Access Badge, confetti. `hack()` — ✓ P6: e2e terminal.spec: ACCESS GRANTED, kidding, albasay, contact, links, Root Access Badge toast
- [x] P-HACK-08 Nat-1 branch: screen quake on the page, session glitches ("cut" skew), "signal lost", "NO CARRIER"; log: "d20 → 1. Connection lost." (coral), "ERROR: Alba unplugged the router." (amber), "She needed the socket for her heated blanket." + **Try again** button (re-runs hackkaze). No loot. `fail` — ✓ P6: e2e terminal.spec: nat 1 lines, Try again, hero quake, no loot
- [x] P-HACK-09 Abort: "^C" + "Trace cleared. Nobody saw you. There is also a front door: contact." (link). `d.by!=='end'` — ✓ P6: e2e terminal.spec: ^C + Trace cleared + contact link

### LOVE — love (unlisted until found)
- [x] P-LOVE-01 Session "love" (footer "any key closes the drawing" / "tap to close the drawing"); mobile takes the whole screen between the top bar and the bottom nav. `KOS.love` — ✓ P6: e2e terminal.spec: footers; mobile fixed below the bar (y 48, 390 wide)
- [x] P-LOVE-02 Typed code (syntax-coloured, char by char, blinking cursor): `const zehra = new Architect("Zehra");` / `kaze.marry(zehra, "2026-11-07");` / `// ✓ build succeeded · 0 warnings · no rollback planned`; then fades out. `CODE` — ✓ P6: e2e terminal.spec: both code lines typed (k-* colours)
- [x] P-LOVE-03 Blueprint: background becomes blueprint blue with a 20/100px grid; frame lines draw in (double border on desktop). `sheet()`, `.love.bp` — ✓ P6: e2e terminal.spec: `.bp` sheet; screenshot identical to prototype (RM)
- [x] P-LOVE-04 Title block (bottom-right, small = full width): PROJECT Home · (SCALE 1:1, small screens only) · ARCHITECT Zehra · ENGINEER Kaze · DATE 2026-11-07 · REV forever; labels then values fade in staggered. `sheet() title block` — ✓ P6: e2e terminal.spec: PROJECT Home … REV forever
- [x] P-LOVE-05 Heart construction: dash-dot centre lines slide in, a ghost square on its corner and two ghost circles, then the heart outline is traced by an amber crosshair showing live `x, y` coordinates (2.5 s → 5.1 s), then an inner offset line. `heart()`, `loop` — ✓ P6: e2e terminal.spec: crosshair `x, y` while tracing
- [x] P-LOVE-06 Dimensions: horizontal and vertical dimension lines with slanted ticks, both labelled `∞`; leader line with a dot to the note "MAT: unconditional"; "SCALE 1:1" note (desktop). `sheet()` — ✓ P6: e2e terminal.spec: two ∞, MAT: unconditional; SCALE 1:1 desktop
- [x] P-LOVE-07 Uptime counter "uptime: N days together" counts up from 0 to the number of days since 2026-11-07 (local midnight, never negative; "1 day" singular) starting at 7.2 s, then refreshes every second. `KOS.daysTogether`, `upt` — ✓ P6: unit daysTogether (local midnight, never negative, singular) + e2e terminal.spec: uptime = today's count
- [x] P-LOVE-08 At 8 s Alba (real renderer, sitting, tail swaying, blinking, looking around) appears sitting on the top-right corner of the title block; the page Alba is hidden meanwhile. `sit()`, `pose()` — ✓ P6: e2e terminal.spec: `canvas.sitter`, body.alba-moved, #alba-layer opacity 0
- [x] P-LOVE-09 Heart gently beats every 2.6 s from 8 s on. `.beat` — ✓ P6: CSS verbatim (`.beat` from 8 s); e2e RM: animation none
- [x] P-LOVE-10 The drawing re-lays out on resize (finished state). `put(false)` — ✓ P6: put(false) on resize ported (finished state)
- [x] P-LOVE-11 On close: if the drawing got to Alba, grants **Sheet A-01** (loot waits until closed), prints `// drawing saved. rev: forever`. Accessible label describes the whole drawing incl. uptime. `cleanup`, `aria-label` — ✓ P6: e2e terminal.spec: "// drawing saved. rev: forever", Sheet A-01 toast after closing, aria-label with uptime
- [x] P-LOVE-12 RM: code appears instantly, drawing shown complete, Alba sits immediately, no beat. `still` — ✓ P6: e2e terminal.spec (RM): `.done` at once, sitter, no beat

## 15. LAB — Research Lab floor (list)

- [x] P-LAB-01 Index card (amber top edge): h2 **Research Lab**, "Finished work gets a spine. Drafts are still held together with string." `lab.js KOS.lab` — ✓ P7: SSR index card (lab.copy heading/lead), identical screenshot
- [x] P-LAB-02 Category filter (`role=group` "Filter by category"): Everything + each category with counts (Everything 4, Creative Technology 2, AI Agents 1, Home Lab 1); selected = amber. `.by` — ✓ P7: `.by` role=group, Everything 4 / Creative Technology 2 / AI Agents 1 / Home Lab 1 (drafts build), selected amber; e2e research.spec
- [x] P-LAB-03 Tag filter (`role=group` "Filter by tag"): #AI, #DESIGN, #BUILD, #AGENTS, #HARDWARE; single tag, click again to clear; selected = cyan; combines with category. `.rl-tags` — ✓ P7: tag group, single tag, click again clears, cyan, combines with category; e2e research.spec + screenshot diff (Creative Technology + #BUILD) 0 % outside Alba
- [x] P-LAB-04 Status line: "4 on the bench, one of them finished." when unfiltered, else "N of 4 on the bench." `found` — ✓ P7: “N of M on the bench.” when filtered; unfiltered line counted from the data (ICU plurals EN/TR, messages research.found; was hard-coded “one of them finished”); unit + e2e
- [x] P-LAB-05 Pile metaphor: finished posts are **bound books** (amber cover, spine bands, clipped corners, date + read time + category, tags; 148px); drafts are **loose pages tied with string** (striped page edges, string lines, "Draft, sample entry" label; 104px). Items are staggered left/right. `.bound`, `.loose`, `--in/--out` — ✓ P7: bound/loose items, heights 148/104, stagger --in/--out; Playwright screenshots vs prototype (pixel diff)
- [x] P-LAB-06 Order: finished posts by date (newest first), then the three sample drafts: "Talking to Basil: A customized GPT Agent" (AI Agents, #AI #AGENTS), "Hydro Lab v2.0: Switching to High-Pressure Aeroponics" (Home Lab, #HARDWARE #BUILD), "Creating a 'Desktop Environment' in HTML/Tailwind" (Creative Technology, #DESIGN #BUILD). `POSTS` — ✓ P7: finished by date, then the samples in order (comparePosts); screenshot identical
- [x] P-LAB-07 Filtered-out items slide away to the right (rotate 9°, fade, collapse) and become inert; returning ones spring back; hover/focus nudges an item 18px left. `.pile li.off` — ✓ P7: lab.css transitions verbatim; filtered items `.off` + inert (e2e), hover/focus −18px
- [x] P-LAB-08 Empty result: "The bench is empty. Alba did not do it." + **Put everything back** (clears category and tag). `.none` — ✓ P7: empty bench + “Put everything back” clears both; e2e + screenshot identical
- [x] P-LAB-09 Background: procedurally drawn dusty bookshelf wall (books, planks, glowing jars) pixel-scaled; wooden bench strip at the bottom. `rl-wall paint`, `.f3::after` — ✓ P7: engine/lab.ts `paintWall` (same seed and numbers), pixelated; screenshot diff 0 %; painted when the Lab is first reached
- [x] P-LAB-10 Clicking a post opens it in the window (reading view). `data-open="post-<slug>"` — ✓ P7: pile items are links to /research/<slug> (window = route); e2e
- [x] P-LAB-11 Alba lands on the top visible post of the pile when the Lab floor is entered and can sit on it (right half desktop, from 30% mobile). `surfaces scene===3` — ✓ P7: Alba's pile ledge = top visible item (`li:not(.off)`), re-measured after a filter (bus `layout`); screenshot (she sits on the filtered pile's top post)
- [x] P-LAB-12 Responsive ≤ 1000px: index and pile stack and the floor scrolls; ≤ 760px: category and tag rows become horizontal scrollers, items full width. `lab.css` — ✓ P7: 390×844 (real device emulation) screenshots identical incl. scrolled; horizontal filter scrollers; scrollWidth == innerWidth
- [x] P-LAB-13 Short desktop screens (≤ 780px high) compact the index and pile. `lab.css @media(max-height:780px)` — ✓ P7: lab.css `max-height:780px` rules verbatim (screenshots 1440×760, 1100×800 and 900×900: 0.00 % differing)
- [x] P-LAB-14 `lab` route (P-NAV-05): from terminal link, post "Back to the pile", tag clicks in a post, Loot Scholar card. — ✓ P7: “Back to the pile”, a post's tags (filtered) and the sample's back link go to /research (Lab floor); terminal `lab` = P6, Loot card = P4 inventory

## 16. POST — reading view

- [x] P-POST-01 Reading window: 1000px wide, amber accent, flask icon, tab titled with the post title. `KOS.views['post-…'] read:true` — ✓ P7: 1000px amber reading window, flask icon, tab = post title (P4 views + P7 view); screenshot identical
- [x] P-POST-02 Header: title (Jersey 44–60px), subtitle (amber 20px), meta (date "15 December 2026" en-GB long, "7 min read", category), tag buttons. `meta()`, `tagRow()` — ✓ P7: title h1, subtitle, “15 December 2026 · 7 min read · category”, tag links; screenshot identical
- [x] P-POST-03 Clicking a tag in the post filters the Lab by that tag (category cleared) and goes to the Lab floor. `[data-lab-tag]` — ✓ P7: tag link sets the Lab filter (category cleared) and goes to /research; e2e research.spec
- [x] P-POST-04 Typography: body 18px/1.72, section headings 36px Jersey, drop cap (116px amber) on the first paragraph, amber square bullets, amber Jersey numbers for ordered lists, inline code mint on dark, code blocks, `strong`/`em`, external links open in new tab. `lab.css .prose`, `markdown()` — ✓ P7: lab.css .prose verbatim (chapter headings are h2, same look); Playwright screenshots vs prototype (pixel diff) 0.09 % (only the P-DEC-07 line)
- [x] P-POST-05 Markdown support: front matter (slug, title, subtitle, date, category, tags JSON array, read_time, status), `##` sections, `###`, fenced code, tables (first column as row header), `-` and `1.` lists with continuation lines, `**bold**`, `*em*`, `` `code` ``, `[text](https://…)`. `front()`, `markdown()`, `inline()` — ✓ P7: server/markdown pipeline (remark-gfm, directives, sanitize, shiki); tables with row headers; unit tests (markdown.test.tsx)
- [x] P-POST-06 TOC (desktop): sticky left column, one entry per `##` section with a paw icon; current section underlined amber (`aria-current`); paws turn amber for sections already seen; click scrolls to the section (offset 56px, 100px ≤ 1000px) and focuses its heading. `.toc`, `tick()` — ✓ P7: sticky contents, paw icons, aria-current, seen paws amber, click scrolls (56/100px) and focuses the heading; e2e
- [x] P-POST-07 TOC (≤ 1000px): sticky dropdown button showing the current section name with a ▼; opens a list (max 52vh); closes on choice or clicking outside; `aria-expanded`. `.toc-b`, `open()` — ✓ P7: ≤1000 dropdown, aria-expanded, closes on choice/outside; e2e (mobile project) + 390 screenshot identical
- [x] P-POST-08 "Seen" chapters: a section counts as read after being in view (60px insets) on two consecutive 450 ms checks (only while tab visible). `iv` — ✓ P7: engine/reader.ts: two consecutive 450 ms checks, 60px insets, only while visible
- [x] P-POST-09 Mordor reading road (thin) sticky above the article: walker position follows scroll (capped at 97% until done); label "N min left to Mordor" (minutes from read_time × remaining fraction, min 1); at the bottom "Nearly there"; jumps forward > 16% while skipping sections are made by eagle. `walk()` — ✓ P7: thin MordorBar sticky road, “N min left to Mordor”, 97 % cap, “Nearly there”, eagle jumps (model/reading.ts roadStep, unit tests); screenshots identical at 4 scroll positions
- [x] P-POST-10 Reaching the end with skipped chapters: label "By eagle. Doesn’t count." (no arrival). `walk()` — ✓ P7: skipping to the end → “By eagle. Doesn’t count.”, no loot; e2e
- [x] P-POST-11 Reaching the end with every chapter seen: "You made it to Mordor", ring drops, grants **Scholar’s Bookmark**, Alba puffs "You can read!". `walk() el._done`, `onArrive` — ✓ P7: reading every chapter → “You made it to Mordor”, ring, Scholar’s Bookmark granted (localStorage c8, counter 1/18), “You can read!”; e2e desktop + mobile
- [x] P-POST-12 Inline enhancement 1 — runnable commands: inline code that is a terminal command (`/`, neofetch, sl, ls, donut, matrix, fire, pipes, aquarium, `figlet hi | lolcat`, hackkaze) becomes a cyan ▸ button "Run it in the terminal" that opens the terminal and runs it (`/` opens the palette). `CMD`, `.cmd` — ✓ P7: `:cmd[…]` directive → RunInTerminal (▸ cyan, title “Run it in the terminal”), 12 in the post; opens the terminal tab and hands the command over (`runInTerminal` from features/terminal/model/run.ts, engine-api §12; e2e: clicking it runs the command in the terminal)
- [x] P-POST-13 Inline enhancement 2 — the bundle-size table gets a **Table / Bars** toggle; Bars = horizontal bars on a linear scale ("gzip size in KB, linear scale"), additive "+56 KB" row stacks on the previous row (dotted base), bars grow in (700 ms). `.tbl`, `.bars` — ✓ P7: `:::chart` → TableChartToggle; bars built on the server (linear, +56 stacks on the previous row, dotted base), grow-in 700 ms; e2e + TR numbers (1.253 KB) unit-tested
- [x] P-POST-14 Inline enhancement 3 — Alba coat phrases (P-ALBA-34/35): dotted-underline `role=button` spans, keyboard Enter/Space. `wrap()`, `coat()` — ✓ P7: `:alba[…]{coat=…}` → AlbaTrigger (dotted, role=button, Enter/Space), “who is that?” → “No.”, “Correct.”; e2e
- [x] P-POST-15 Running `sl` from a post moves the camera to the Desk so the train can hit the headline. `KOS.on('lab-run')` — ✓ P7: `sl` from a post emits lab-run → Desk, window stays; e2e
- [x] P-POST-16 End-of-post "Scholar" block (flask icon): "<b>N of M chapters</b>Alba saw you skip. Go back to “<first unread chapter>”" (link scrolls there) or "<b>Scholar</b>You read every chapter. The bookmark is in your bag." (icon turns amber). `tell()` — ✓ P7: Scholar block (“N of M chapters … Go back to …” / “Scholar …”), flask turns amber; e2e
- [x] P-POST-17 Share: **Copy the link** copies `<page>#lab/<slug>` (Clipboard API, fallback `execCommand`), status "Link copied." or shows the URL if copying failed; **Back to the pile**. `[data-copy]` — ✓ P7: Copy the link (Clipboard API, execCommand fallback) → “Link copied.” or the URL; copies the post's own URL (P-DEC-09); e2e
- [x] P-POST-18 Prev/next: "Previous on the pile" / "Next on the pile" (", draft" for samples) cards with titles; empty slot when none. `near()` — ✓ P7: “Previous/Next on the pile(, draft)” cards as links, empty slot when none; e2e
- [x] P-POST-19 Sample draft view (lilac): pixel drawing of loose pages tied with string + paw print, "Draft · <category>", title, lead (amber) "Coming soon. The pages under this string are blank.", "This is a sample entry. It shows how a draft sits on the pile until somebody writes it. No date and no reading time, because there is nothing to read yet.", tags, **Read a finished one**, **Back to the pile**. `p.sample` — ✓ P4/P7: sample view, “Read a finished one” → the finished post (hidden while none is published); e2e
- [x] P-POST-20 CRT overlay dims to 5% while a post is open; paw strip replaced by the road. `lab.css` — ✓ P4/P7: CRT 5 % while a post is open (P4), paw strip replaced by the road; screenshot identical
- [x] P-POST-21 Hash routes: opening a post sets `#lab/<slug>` (replaceState, no history entry); closing the window clears a `#lab/…` hash. `KOS.on('open'/'close')` — ✓ superseded by P-DEC-09: every post is a real route (/research/<slug>); no hash
- [x] P-POST-22 Copy link URL = current URL without hash + `#lab/<slug>`. `url()` — ✓ superseded by P-DEC-09: the copied link is the post's own URL
- [x] P-POST-23 Loading with `#lab` goes straight to the Lab floor (no boot); `#lab/<slug>` also opens that post. `KOS.labStart` — ✓ superseded by P-DEC-09: /research deep-links to the Lab floor (no boot), /research/<slug> opens the post
- [x] P-POST-24 The finished post content = `content/blog/i-hired-an-ai-to-design-my-portfolio.md` (title "I Hired an AI to Design My Portfolio. Then I Argued With It.", date 2026-12-15, Creative Technology, #AI #DESIGN #BUILD, 7 min, status "DRAFT — Kaze to review"), byte-identical to `kazeos/posts.js`. `content/build-posts.mjs` — ✓ P7: docs/v2/blog/*.md (+ the Turkish .tr.md) → seed, both languages UNPUBLISHED until Kaze approves; directives replace the post hacks; scripts/prototype/verify.ts proves the text still equals posts.js
- [x] P-POST-25 Build step: `node content/build-posts.mjs` packs every `content/blog/*.md` into `kazeos/posts.js` (byte for byte) so the site works from disk; production needs an equivalent content pipeline. `build-posts.mjs` — ✓ P7: `npm run db:extract` packs docs/v2/blog into supabase/seed/posts.json; production renders through server/markdown

## 17. EGG — LOTR / D&D / cat easter eggs (not covered above)

- [x] P-EGG-01 Hobbit clock (P-NAV-06). — ✓ P4: hobbit clock (e2e + unit)
- [ ] P-EGG-02 404 "You shall not pass." + terminal "you shall not pass" for unknown `open` targets.
- [x] P-EGG-03 Sealed door riddle "Speak, friend, and enter." / mellon. — ✓ P4: e2e windows.spec (mellon)
- [ ] P-EGG-04 Mordor quips everywhere (second breakfast, the mines, the eagles, "One does not simply…").
- [ ] P-EGG-05 Feeding line "This was breakfast. Second breakfast is next."; Alba's salary "Second breakfast."; `date` "Roughly second breakfast."
- [ ] P-EGG-06 D20 everywhere: moon = D20, notes, pity, nat 20 eclipse, nat 1 kernel panic, hackkaze stealth check, fortunes "Roll for initiative", "It is a 1 in 20", "Roll with advantage", "Charisma is a fine dump stat…".
- [x] P-EGG-07 Alba file: "Class: Rogue. Alignment: chaotic, then asleep." — ✓ P4: alba.personnel screenshot
- [x] P-EGG-08 Tab title "Alba is judging your other tabs". — ✓ P4: e2e shell.spec
- [x] P-EGG-09 Hidden commands love / hackkaze / speak friend and their palette teaser "N more, not listed". — ✓ P6: e2e terminal.spec: hidden until found, teaser count
- [x] P-EGG-10 Wide train knocking the headline; aquarium cat; nyan box; matrix "FOLLOWTHEWHITEPAW". — ✓ P6: e2e: wide train; prototype.test: aquarium cat, nyan box, matrix words

## 18. A11Y — accessibility behaviours

- [ ] P-A11Y-01 Global `:focus-visible` = 3px amber outline (white inside the panic screen); all interactive targets ≥ 44px (lift ≥ 44, chips, tags, toolbar). `os.css`
- [x] P-A11Y-02 Inactive floors are `inert`; filtered-out Lab posts are `inert`. `go()`, `apply()` — ✓ P4: inactive floors inert (e2e)
- [ ] P-A11Y-03 Live regions: status line `.side`, world status, moon caption, popup die, eclipse, toast, quest logs (`pipe-log`, `console`, `[data-fat]`, `[data-say]`, LeanBot status), Ad Forge `steplog`, Lab `found`, post share/Scholar statuses, bonus die caption (`aria-live=polite`), road caption. `role=status` throughout
- [x] P-A11Y-04 Dialogs: frame `role=dialog` + label; panic `role=alertdialog` + `aria-modal` + label, focus moved to Reboot and restored after. `wm.js`, `play.js` — ✓ P4: frame role=dialog + label (panic: P3)
- [x] P-A11Y-05 Tabs: tablist/tab/tabpanel, `aria-selected`, `aria-controls`, roving tabindex, Arrow/Delete keys. `wm.js` — ✓ P4: e2e: tablist/tab/tabpanel, aria-selected/controls, roving tabindex, arrows/Delete
- [ ] P-A11Y-06 Toggle buttons use `aria-pressed` (toys, world calm, Ad Forge pickers/tags/variants, filters, before/after, platforms, Lab filters, Table/Bars). 
- [ ] P-A11Y-07 Canvases that carry meaning have `role=img` + `aria-label` (DNA dots, fatigue curve, triage canvas, book pages, sky48, Ad Forge ad, platform homes, shows, love sheet); decorative canvases/SVGs `aria-hidden` (sky, Alba, fx, dice canvases, ears, eyes, paws, icons).
- [ ] P-A11Y-08 Keyboard paths: lift buttons, PageUp/PageDown, Esc closes window, moon is a button, MCP nodes Enter/Space, coat spans Enter/Space, terminal fully keyboard-driven, Sealed door Enter submits, `pre` blocks focusable (`tabindex=0`), terminal log focusable `role=log`.
- [x] P-A11Y-09 Motto h1 has a text `aria-label`; letters `aria-hidden`. Lift buttons have `aria-label`s; strip is `role=toolbar` "Tools"; nav landmarks "Main", "Floors"; floors are labelled sections (Roof, Desk, Dungeon of quests, Research Lab). `v2-b-wild.html` — ✓ P4: SSR: motto aria-label, lift aria-labels, strip toolbar "Tools", navs "Main"/"Floors", labelled floor sections
- [x] P-A11Y-10 Focus management: window opener focus return; quests route focuses first room; lab route focuses first post; door opening focuses "Well met." heading; post TOC focuses section heading; world "Open the whole world" moves focus to calm button. — ✓ P4: e2e: opener focus return, Quests → first room, door → Well met., world → calm toggle; Playwright: Lab → first post
- [x] P-A11Y-11 Progress bars expose value/text (Mordor). `aria()` — ✓ P3: unit (Mordor aria)

## 19. RM — reduced-motion behaviour per feature

- [ ] P-RM-01 Global CSS: all animations/transitions 1ms. `os.css @media(prefers-reduced-motion)`
- [ ] P-RM-02 Boot: no walk, overlay removed at load (P-BOOT-08); reboot overlay not shown (P-BOOT-10).
- [x] P-RM-03 Mordor still picture (P-MDR-12). — ✓ P3: unit + CDP
- [ ] P-RM-04 Sky: one static frame, level changes swap instantly. `sky.js`
- [x] P-RM-05 Moon/dice: no idle wobble, rolls land instantly. `die.idle(0)`, `KOS.still` — ✓ P3: CDP: RM rest/landed hashes; instant roll
- [x] P-RM-06 No confetti, no eclipse rise animation timing (overlay still shown), Alba no backflip. — ✓ P3: CDP (RM): eclipse shown, no #party, trick no-op
- [ ] P-RM-07 Alba static-ish (P-ALBA-37); letters not kickable (P-HEAD-12); no demo laser.
- [x] P-RM-08 Window: no paw-in arm, close removes instantly, eyes don't blink. — ✓ P4: e2e windows.spec (RM): no arm, no paw-in, instant close; eyes CSS stops blinking
- [x] P-RM-09 Terminal: waits shortened to 20 ms, reveals instant, shows render one still frame (warmed for each show's `still` seconds) until a key is pressed; no wide variants; lolcat, cursor, paw, cut glitch not animated. — ✓ P6: e2e terminal.spec (RM): still frame, no wide sl; waits 20 ms; CSS stops lolcat/cursor/paw/cut
- [ ] P-RM-10 Quest demos: `anim()` jumps to end, waits ≤ 60 ms (MCP, Mimario, Social), DNA dots appear at once, no heat map, Medi play 20 ms per hour. `quests2.js still`
- [ ] P-RM-11 Ad Forge: steps complete instantly; scrolls are not smooth.
- [x] P-RM-12 Love: full drawing instantly, no beat (P-LOVE-12). — ✓ P6: e2e terminal.spec (RM)
- [x] P-RM-13 Lab: pile items don't animate, bars don't grow. `lab.css` — ✓ P7: lab.css RM rules verbatim (no pile transitions, no bar growth)

## 20. MOB — responsive (≤ 760px unless stated)

- [x] P-MOB-01 Top bar keeps logo, lift (icons only, at right:78px) and clock; main nav moves to a bottom nav (4 equal buttons Quests/About/CV/Contact with icons above labels, safe-area padding). `os.css .botnav` — ✓ P4: 390 screenshots identical (+ the TR/EN link between logo and lift, measured no overlap)
- [x] P-MOB-02 Tool strip sits above the bottom nav as a 5-column grid with short labels: **Feed**, **Roll**, **Forge**, **Shell**, **Loot** (counter hidden). `v2.css`, `.smx` — ✓ P4: 390 strip identical (5 columns, short labels, counter hidden)
- [x] P-MOB-03 ≤ 380px: clock hidden, lift flush right. `lab.css` — ✓ P4: measured at 375/360: clock hidden, lift flush right
- [x] P-MOB-04 Desk: hero at the top under the bar, motto clamp(50px…80px), world meter inside the hero (wraps), status line hidden (it is hidden ≤ 1180px).  — ✓ P4: 390 Desk identical except the status line, now shown under the hero (P-DEC-04)
- [x] P-MOB-05 Moon small at bottom-right; Roof scales it ×1.45; caption centred at the bottom. (P-MOON-10) — ✓ P4: 390 screenshots: moon bottom-right, Roof ×1.45
- [x] P-MOB-06 Roof sign full width under the bar; chimney moves right (74%). — ✓ P4: 390 Roof identical
- [x] P-MOB-07 Dungeon: rooms 2 columns ≤ 1000px (forge spans 2), 1 column ≤ 560px; floor scrolls vertically with 140px bottom padding. `dungeon.css`, `.scroll` — ✓ P4: 390 Dungeon identical (1 column), scrolls with 140 px padding
- [x] P-MOB-08 Window: fixed under the top area (172px), full width, no drag, paw-up entrance; tab limit 4; inactive tab titles/close buttons hidden. (P-WM-18) — ✓ P4: 390 window identical; no drag; tab limit 4 (e2e)
- [x] P-MOB-09 Terminal: smaller fonts (15/16px input to avoid zoom), palette one column, 48px options, "tap to stop"/"tap to abort"/"tap to close the drawing" footers, neofetch keeps the cat visible, love full-screen, show font 12.5px. — ✓ P6: e2e terminal.spec (390×844): 16 px input, 48 px options, tap footers, love full screen, no overflow, short viewport (keyboard up) keeps the input usable
- [ ] P-MOB-10 Quest windows: duo layouts stack with the canvas first (max 240px), filter wall 4 columns, before/after stacked, chats stacked, platform canvases 140px. `v2.css`
- [ ] P-MOB-11 Ad Forge single column; variant thumbnails 120px; tag tap scrolls the ad into view.
- [x] P-MOB-12 Loot grid 2 columns. `.bagx` — ✓ P4: 390 Loot grid 2 columns (screenshot)
- [ ] P-MOB-13 Dice popup 104px die above the bars; toast smaller and higher. 
- [x] P-MOB-14 Bowl 68×39 at x=58px; served on window at 30%.  — ✓ P3: CDP mobile: 68 px bowl at x 58, served at 30 % of the window
- [x] P-MOB-15 Alba: perch 42–60%, finger = laser, only floor + window surfaces when a window is open. — ✓ P3: CDP mobile: perch 55 %, finger laser
- [x] P-MOB-16 Lab/Post: TOC dropdown (≤ 1000px), horizontal filter scrollers, prev/next stacked, smaller type, bars layout two rows. — ✓ P7: 390×844 Lab and post screenshots identical to the prototype (TOC dropdown, horizontal filters, stacked prev/next, bars two rows)
- [x] P-MOB-17 Facts, timeline, quest lists collapse to single column. `os.css` — ✓ P4: 390 About: facts stacked (screenshot)
- [ ] P-MOB-18 Intermediate widths: ≤ 1180px lift labels & status line hidden; ≤ 1100px world status text hidden; 761–1100 strip buttons tighter; 761–1000 floors scroll with 140px bottom padding; 1001–1240 Lab two-column compact (tags hidden on items).
- [x] P-MOB-19 There is no touch-swipe to change floors on mobile (only lift buttons) — keep or add (see Ambiguities). — ✓ P4: superseded by P-DEC-06 (swipe added, e2e)

## 21. COPY — where user-visible strings live (for translation coverage)

- [ ] P-COPY-01 `v2-b-wild.html` inline script/markup — Roof sign & buttons, hero who/role, motto letters, toy labels (Laser/Yarn/Nap), lift labels, Sealed Door room (name/short/num), cat-event lines `L`, world tips `tips`, initial status, "Your ad is on the moon.", moon aria-label, caption "Oh no.", eclipse text, reboot text. **Embedded in code.**
- [ ] P-COPY-02 `kazeos/content.js` — **data**: `KOS.links`, `KOS.quests`, `KOS.loot` (10), `KOS.notes`; **templates in code**: views about, archives, cv, contact, friend, alba, 404, road (legacy), quests (legacy), the legacy quest bodies, `timeline()` rows, roll caption, back button.
- [ ] P-COPY-03 `kazeos/quests2.js` — quest bodies (all 8), `ST`, `SRV`, `sw` (before/after), fatigue messages, LeanBot questions/answers `R`, Mimario questions + console strings, Social ideas `I` + drafts, `H48`, B quest-log list text. Mostly **embedded in template literals**.
- [ ] P-COPY-04 `kazeos/play.js` — curio loot items (data), inventory view copy, strip labels, feeding `LINES`, panic `OOPS` + panic body, world `names` + button labels, nat-20 banner (unused in B), "Alba heard that.", `Alba: “…”`, tab-hidden title.
- [ ] P-COPY-05 `kazeos/os.js` — logo, NAV labels, clock meal names + aria-label, toast format "<tier> loot.", window aria labels.
- [ ] P-COPY-06 `kazeos/wm.js` — "Close window", "Open windows", "Close <title>".
- [ ] P-COPY-07 `kazeos/mordor.js` — `QUIPS`, road view captions/buttons, boot label "Waking the cat", aria names.
- [ ] P-COPY-08 `kazeos/alba.js` — puff strings (`z`, `prrr`, `mrrp`, `hss`, `nom`, `bonk`) **in code**.
- [ ] P-COPY-09 `kazeos/ad.js` — `P` (names, CTAs, headlines), `HOOKS`, `PALS` names, `LAY`, `PN`, tag keys, view copy, steplog messages (template), canvas aria-label, filename.
- [x] P-COPY-10 `kazeos/terminal.js` — `CMD` descriptions, `CHIPS`, `ALIAS`, welcome, all `run()` outputs, pipe errors, `INFO` (neofetch), hackkaze lines/`PW`/ports/dump words, help footer. **All embedded in code.** — ✓ P6: all terminal output from terminal.* blocks (EN+TR); command names in code
- [x] P-COPY-11 `kazeos/ascii.js` — `KOS.catLines` (10), `KOS.fortunes` (22), show goodbyes `bye`, matrix words, train car labels, nyan caption, stop footers, show aria-labels. — ✓ P6: terminal.catLines/fortunes/shows blocks (EN+TR)
- [x] P-COPY-12 `kazeos/love.js` — `CODE`, title-block fields, notes, `upt`, aria-label, footers. — ✓ P6: love block (EN+TR)
- [ ] P-COPY-13 `kazeos/lab.js` — Lab index copy, sample posts (data), filter labels, found/empty text, draft view copy, road labels, Scholar texts, share texts, prev/next labels, coat puffs, Table/Bars labels.
- [ ] P-COPY-14 `content/blog/*.md` → `kazeos/posts.js` — post content (data, generated).
- [ ] P-COPY-15 `<head>` title/description; `kazeos/*.css` contains one string (`.cmd code::before` "▸").

## 22. ASSET — fonts, icons, palettes, tokens

- [ ] P-ASSET-01 Fonts (self-hosted woff2, `font-display:swap`, latin + latin-ext subsets): **Jersey 10** 400 (display), **IBM Plex Sans** 400/600 (body), **IBM Plex Mono** 500 (mono) + a "pi" subset for arrows, ∞, box drawing (U+2500–25FF), ✓. `kazeos/fonts/`, `os.css @font-face`
- [x] P-ASSET-02 Pixel icon family (12×12, `#` solid + `+` 45% tone, `currentColor`): quests, about, cv, contact, folder, forge, dna, mcp, watch, leanbot, mimario, social, medi, door, d20, loot, x, laser, yarn, nap, flask, paw, bowl, terminal, adforge, moon, desk (27; unknown name falls back to quests). `content.js PIX`, `KOS.pix` — ✓ P4: features/os/ui/PixelIcon + pixels.ts: the 27 icons, JSX paths (no innerHTML), unknown → quests
- [ ] P-ASSET-03 Inline pixel SVGs: window ears, bowl (4 kibble layers), Alba's arm/paw (B), Mordor art (Shire, Doom small/big, flame, campfire, walker 3 frames, eagle 2 frames), sample-draft pages, ASCII art (train, aquarium cat, nyan box, albasay cat, panic cat).
- [ ] P-ASSET-04 Core tokens: `--bg #102222`, `--deep #0a1717`, `--surface #152a2a`, `--raised #1c3838`, `--line #2f5a57`, `--cyan #25f4f4`, `--ink #e8f6f3`, `--dim #a3c4bf`, `--amber #ffc061`, `--coral #ff7566`, `--lilac #bda0ff`, `--mint #7ee6a1`, `--rose #ff9ec4`, `--sky #8fc1ff`, `--lime #cdf463`, `--on-cyan #062020`, `--night #081212`, `--panic #ff7566`, `--panic-ink #2a0703`, `--crt-green #7ee6a1`; type scale `--t-sm 14/--t-md 16/--t-lg 18`, `--d-sm 24/--d-md 32/--d-lg 44 (38 mobile)`; spacing `--s1..--s7` 4–48px; `--bar 48px`, `--strip 56/60`, `--bot 56/124`, `--fast 160ms`, `--mid 240ms`, `--out cubic-bezier(.2,.9,.3,1)`. `os.css :root`, `v2.css :root`
- [ ] P-ASSET-05 Page tokens (B): `--cam 820ms cubic-bezier(.6,0,.15,1)`, `--sky-top #0d1c1c`, `--tile-a #173534`, `--tile-b #0f2625`, `--tile-c #3c6b66`, `--sun #ffc061`. `v2-b-wild.html :root`
- [ ] P-ASSET-06 Dungeon tokens (rock, slab, veil, mortar, room-text, torch, lit, glow-1..6), Lab tokens (wall-1..4, plank, bench, cover, cover-edge, cover-ink, page-1/2, string, read), blueprint tokens (`--bp #0b2344`, `--bp-deep`, `--bp-grid`). `dungeon.css`, `lab.css`, `terminal.css`
- [ ] P-ASSET-07 Palettes in code: Alba coats tabby/black + eye/rim colours (`alba.js`), sky palette (`sky.js C`), Mordor palette (`mordor.js C`), Ad Forge palettes Moonlight #8ff0e6 / Midnight #12302f / Alarm #ff7a66 / Lantern #ffc95e / Yarn #c3a8ff / Catnip #8be8a8 (`ad.js PALS`), confetti colours, rainbow order coral→amber→lime→mint→cyan→sky→lilac→rose (`ascii.js BOW`), DNA dot palette.
- [x] P-ASSET-08 `/cv.pdf` must exist (linked from CV, Contact, terminal). — ✓ P4: /cv.pdf → 307 → Storage documents/cv.pdf (200, application/pdf, 89 821 bytes)

---

## Not in B (for reference — exists only in direction-*.html / v2-a-combined.html)

- [ ] P-NOTB-01 (A) Desktop icons (Quests always; Ad Forge from level 2; Sealed from level 4) that fall from the sky with a spin when unlocked and can be knocked over by Alba/yarn. `v2-a-combined.html .icons`
- [ ] P-NOTB-02 (A) Toy hints in the status line when switching toy: "Move the light. She does the rest." / "Grab the yarn and throw it." / "Quiet hours. She will watch you read."; laser hides the cursor (`cursor:none`). 
- [ ] P-NOTB-03 (A) Different world tips: "The hills noticed you." / "Ad Forge: make an ad in ten seconds." / "Somebody lives on those hills." / "The sealed folder likes friends." / "Wide awake. The clock knows about second breakfast."; cat lines "She caught it. She has no idea what to do with it.", "They spring back. She checked."
- [ ] P-NOTB-04 (A) Ad on the moon is projected (dithered) onto the painted sky moon: "Your ad is on the moon. Media cost: zero."; sky moon disc and water shimmer drawn (`moon:true`).
- [ ] P-NOTB-05 (A, also B fallback code) Nat-20 banner: "Critical success / Natural 20. Alba would like you to know she can do this." scrim + slam text + confetti + backflip (instead of eclipse). `play.js win()`
- [ ] P-NOTB-06 (A) Static motto (no falling letters), single desktop (no floors, no Roof/Dungeon/Lab), quests as a window ("Quest log" with "Every one has something to press." + Open the Ad Forge / Timeline archives buttons), sl/matrix inside the terminal only, no paw-in arm, no Research Lab (17 loot, no `lab` command), `rm -rf` kicks icons.
- [ ] P-NOTB-07 (dir-1/2/3, legacy `os.js`) Classic multi-window manager: separate draggable `.win` windows with title bar + grip, max 3 open, opening from inside a window replaces it.
- [ ] P-NOTB-08 (dir-1) Desktop icon row Quests/About/CV/Contact/Sealed on a ground bar; legacy quest windows from `content.js` (6-stage pipeline "Send a brief"/"Pull the plug" with auto-resume, DNA dots draw-in animation, MCP chat illustration, race), roll caption "Nothing is locked behind this die. It just likes being thrown."; old SVG `progress.bar` walker.
- [ ] P-NOTB-09 (dir-2) Character sheet (cls list: Ad platforms "Meta, TikTok, Google" / Companion "Alba, rogue" / Since 2025 "NativeMinds, kitUP"), loot bag slot grid, "Let the die choose" fate die that picks a quest ((n−1) mod 8) and lures Alba to it, auto-roll on opening quests, whole-room click opens quest, pet when the cat overlaps the room button; legacy inventory list ("Not found yet" / "Somewhere in …").
- [ ] P-NOTB-10 (dir-3) Quest map pins with a dotted route appearing at level 2, a Roll die icon that picks a quest at level 3, Sealed + Loot icons at level 4; sky level 0 (30% stars, unlit moon); level names "A map appears" / "A die has been cast"; per-level hints ("Everything you need is in the bar above. The rest is up to you." … "Second breakfast is available in the clock."); loot toasts and auto-roll only from level 3.
