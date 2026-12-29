# KazeOS v2: engine API (P3)

What P3 built and how the next phases plug into it. The contract is
`architecture.md` §2–§3; this file is the concrete surface. Everything below is
ported from the frozen prototype (`docs/v2/prototype/`) with the same numbers,
timings, palettes and pixel art. Deviations are listed at the end.

- Engines are framework-free (`src/engine`, `src/features/*/engine`; ESLint
  blocks React/Next imports there).
- React only mounts them (`useEngine`) and listens (`useBusEvent`, `useSignal`).
- Copy (UI strings) is injected. Every module that needs text exports a
  `PROTOTYPE_*` English default for dev/tests; production passes data-layer or
  `messages/` strings.

## 1. Core (`src/engine`)

| Module         | Exports                                                                                  |
| -------------- | ---------------------------------------------------------------------------------------- |
| `lifecycle.ts` | `Engine { destroy() }`, `EngineFactory<O,E>`, `createScope(): Scope`                     |
| `scheduler.ts` | `onFrame(cb, { priority?, element? }) → unsubscribe`, `schedulerStats()`                 |
| `bus.ts`       | `createBus<M>() → { on(k, fn) → off, emit(k, p), count(k?) }`                            |
| `signals.ts`   | `createSignal`, `reducedMotion`, `viewport`, `pageVisible`, `SMALL_MAX` (760)            |
| `rects.ts`     | `measured(scope, measure) → { get(), invalidate(), watch(el) }`                          |
| `rng.ts`       | `createRng(seed)`: the prototype's mulberry32 variant (ad.js)                            |
| `math.ts`      | `clamp`, `lerp`, `rand`, `DEG`, `easeOutCubic`, `BAYER4`/`bayer`, `hexToRgb`, `packRgba` |
| `canvas.ts`    | `cappedDpr()` (≤ 2), `ctx2d(canvas)`, `makeCanvas(w, h)`                                 |

**Scope.** `listen(target, type, fn, opts)` registers with the scope's
AbortSignal. `timeout`/`interval` return cancel functions and are cleared on
destroy. `add(fn)` takes cleanups (unsubscribe functions included). `own(engine)`
destroys a child engine with the scope. One `destroy()` releases everything.

**Scheduler.** It is the only `requestAnimationFrame` owner.

- Subscribers run in ascending `priority`. `dt` is in seconds, clamped to
  [0, 0.05]. `now` is the rAF timestamp.
- The loop stops while `document.visibilityState === "hidden"` and when there
  are no subscribers.
- A subscriber with `element` is skipped while that element is off screen
  (one shared IntersectionObserver).
- A throwing subscriber is reported (`reportError`) and the loop keeps running.
- Engines that need the prototype's own `dt` clamp apply it on top (Alba:
  0.001–0.034 s).

**Signals.** They are lazy: the first `get`/`subscribe` in the browser attaches
the single global listener; on the server they return `serverValue`.

- `reducedMotion`: live `prefers-reduced-motion: reduce`. Every engine reads it
  live.
- `viewport`: `{ w, h, small }`, where `small = innerWidth <= 760`
  (`KOS.small()`).
- `pageVisible`.

**Layout reads.** No engine calls `getBoundingClientRect` per frame. Lazy
measurements (`measured`) re-run only after a window resize, any scroll, a font
load, a watched element's ResizeObserver hit, or an explicit `invalidate()`
(the bus `layout` event).

## 2. App bus (`features/os/model/bus.ts`)

`bus` is the singleton; `AppBus = Bus<AppEvents>`. Engines get it by injection.

| Event              | Payload                                                     | Emitted by                                      | Typical listeners                                                                |
| ------------------ | ----------------------------------------------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------- |
| `open`             | `{ id }`                                                    | window manager (P4)                             | world meter, Alba (laser goes quiet, demo lure cancelled), rooms, terminal shows |
| `close`            | `{}`                                                        | window manager                                  | terminal shows, hash                                                             |
| `loot`             | `{ keys }` (fresh only)                                     | `grantTrigger`                                  | toast, counter                                                                   |
| `roll`             | `{ source }`                                                | moon (start of a throw)                         | —                                                                                |
| `rolled`           | `{ n, source: moon\|popup\|terminal\|quest\|hack, forced }` | moon, popup die, (quest die, terminal)          | dice outcomes, world meter                                                       |
| `crit`             | `{ n: 20 }`                                                 | dice outcomes                                   | —                                                                                |
| `panic` / `reboot` | `{}`                                                        | dice outcomes / panic screen                    | terminal shows / reboot overlay                                                  |
| `fed`              | `{ line }`                                                  | feeding                                         | world meter                                                                      |
| `made` / `ship`    | `{}`                                                        | Ad Forge / Creative Factory                     | world meter                                                                      |
| `say`              | `{ text }`                                                  | feeding, shell                                  | status line (`.side`)                                                            |
| `moon`             | `{ image }`                                                 | Ad Forge "Put it on the moon"                   | moon skin (and painted moon if `moon !== false`)                                 |
| `train`            | `{ x, y }`                                                  | wide `sl`                                       | shell (letter knocks, Alba backflip)                                             |
| `router` / `rmrf`  | `{}`                                                        | terminal                                        | shell quake                                                                      |
| `lab-run`          | `{ cmd }`                                                   | post page                                       | shell                                                                            |
| `clock`            | `{ hobbit }`                                                | clock                                           | —                                                                                |
| `cat`              | `{ name }`                                                  | Alba stage                                      | status line, world meter                                                         |
| `world`            | `{ level, was }`                                            | world meter                                     | sky, pips, tips, torches, backflip at 5                                          |
| `calm`             | `{ calm }`                                                  | world meter                                     | toy (calm → nap, else laser)                                                     |
| `floor`            | `{ floor, was }`                                            | shell camera                                    | world meter                                                                      |
| `toy`              | `{ mode }`                                                  | shell                                           | —                                                                                |
| `coat`             | `{ coat }`                                                  | Alba stage                                      | —                                                                                |
| `quake`            | `{}`                                                        | dice outcomes (nat 1)                           | moon (canvas shake), shell (hero/pile shake, `stage.kickAll(1.3)` on Desk)       |
| `layout`           | `{}`                                                        | shell/WM after a transition, drag or DOM change | Alba (re-measure ledges and letters)                                             |
| `alba:puff`        | `{ text, dx?, dy? }`                                        | anyone                                          | Alba speech puff (default offset −40, −96 cat units)                             |
| `alba:trick`       | `{}`                                                        | eclipse dismiss, world 5, train                 | Alba backflip                                                                    |
| `shout`            | `{ x, y, dir, source: wall\|terminal }`                     | `performShout` (Word Wall, P-DEC-11)            | sky (stars pushed), moon (wobble), shell (tower shake), world meter              |

Cat event names: `wake pounce catch bonk topple pet angry land fed`, plus the
P-DEC-01 names `mrrow hiss grab drop curious`. The world counts `wake pounce
catch bonk pet topple`.

The status-line copy per cat event (P-ALBA-30) is the shell's job: map
`cat.name` to the data-layer line and emit `say`.

The world meter performs its level-up in a microtask, so the status line shows
the cat line first and then the level tip, as in the prototype.

## 3. React bridge (`features/os/ui/hooks.ts`, `fonts.ts`)

- `useEngine(factory, opts, deps?) → { hostRef, engineRef }`.
  - Put `hostRef` on the host element.
  - Read `engineRef.current` only in effects and handlers.
  - The factory and opts are read at mount; `deps` remounts.
  - It is Strict Mode safe (create → destroy → create).
- `useSignal(signal)`: wraps `useSyncExternalStore`.
- `useBusEvent(key, handler, bus?)`: always calls the freshest handler
  (`useEffectEvent`).
- `fonts.ts`: one `next/font/local` instance per woff2, with the prototype's
  literal family names and `unicode-range`. Canvases draw with them
  (`"Jersey 10"`).
  - Only Jersey 10 latin is preloaded.
  - Put `fontVariables` on `<html>`.

## 4. Game store (`features/loot/model`)

`useGame` (zustand v5, `persist`):

- key `kazeos:game`, version 1, `skipHydration`;
- **writes are ignored until hydration starts**, so nothing can overwrite saved
  progress before `rehydrateGame()`;
- tampered storage is sanitized field by field (`sanitizeGame`, hand-written
  since P4: zod would add ~20 KB gzip to every visitor's first load).

```ts
GameData = {
  loot: string[];
  world: 0..5;
  worldSeen: string[];
  calm: boolean;
  secrets: string[];
  door: boolean;
  coat: "tabby" | "black";
  fed: number;
  rollsSinceCrit: number;
}

actions: grant(keys) → fresh[], has, setWorld, markSeen, setCalm, clearSeen,
  addSecret, openDoor, setCoat, eat() → meal index,
  rollD20(forced?, rnd?) → n (pity rule), reset()
```

Call `rehydrateGame()` once, in an effect after mount, then announce the level:
`meter.set(useGame.getState().world)`.

**World meter.** `createWorldMeter({ bus, isQuest, now? })` returns
`{ level, calm, bump, set, wakeAll, toggleCalm, calmDown, reset, destroy }`
(`reset()`, P4: drops queued bumps and announces level 0, for "Reset
progress").

- It listens to `open fed rolled made ship cat floor`.
- Each new kind counts once, and level-ups are queued 2.2 s apart.
- Calm resets to 0 and forgets counted keys.
- It emits `world` and `calm`.
- Pure rules: `world.ts` (`acceptsBump`, `bumpDelay`, `skyForWorld`,
  `SKY_FOR_WORLD = [1,2,2,3,4,5]`, `openKey`, `floorKey`).

**Loot.**

- `grantTrigger(bus, trigger, catalog?)` grants every key whose `quest` equals
  the trigger, once, and emits `loot`.
- `CURIO_TRIGGERS` holds the prototype's curio map (c1 fed … c8 scholar).
- The real catalog comes from the data layer.

## 5. Alba (`features/alba`)

### Stage engine: `createAlbaStage(host, opts) → AlbaStage`

It appends `#fx` (the laser/yarn overlay, half resolution) and `#alba-layer`
(her canvas and puffs) to `host`, and positions the bowl element you pass.

| Option                                                              | Meaning (prototype source)                            |
| ------------------------------------------------------------------- | ----------------------------------------------------- |
| `unit()`                                                            | cat size, read live (`o.unit`)                        |
| `floor()`                                                           | floor y (`o.floor`); default `vh − (small ? 68 : 56)` |
| `bowl`, `bowlX()`, `bowlShow()`                                     | bowl element, floor x, visible on the floor (Desk)    |
| `low()`                                                             | low ceiling: sit → loaf (Dungeon)                     |
| `at` .62, `dir` −1, `start` "sleep", `mode` "laser", `coat` "tabby" | start                                                 |
| `bus`                                                               | app bus (see §2)                                      |
| `quietSelector`                                                     | default `.win,.topbar,.botnav,[data-quiet]`           |
| `mrrowText`, `hissText`                                             | P-DEC-01 copy ("Mrrow?", "HISSSS! 😾")                |
| `puffs`                                                             | localized puffs keyed by the prototype's strings (P4) |
| `onEvent(name)`, `rnd()`                                            | hooks                                                 |

`AlbaStage` members:

- State and engines: `cat`, `surfaces`, `toyMode`.
- Food and speech: `feed() → boolean`, `fx(text, x, y)`,
  `puff(text, dx?, dy?)`.
- Layout: `size()` and `layout()`. Both are automatic on resize, and `layout`
  also runs on the bus `layout` event.
- Letters: `setProps(elements)`, `kick(el, vx, vy)`, `kickAll(f)`.
- Floors and toys: `enter(down)`, `mode(m)`, `lure(x, y, ms, extra?)`,
  `demo()`.
- Actions: `pet()`, `trick()`, `recoat(c)`, `destroy()`.
- `rise(px)`: on phones a post's window rises with the first 124 px of reading
  (`--up` on `.frame.read`, set by `WindowHost`); she leaves with it. `recoat`
  shows her for 2.6 s, for the coat joke in a post.

**Surfaces.** These are for the window manager and the shell; Alba never
measures windows.

- `stage.surfaces.setWindow({ key, left, right, top, bottom, el? } | null)`.
  - The WM passes its own numbers (frame position, not a DOM read).
  - Call it again after every move or resize; pass null on close.
  - `el` is shaken when she bonks into it.
  - The window is a perch, the solid sides for bonks, and the layering line
    (above it z 1050, behind it 15).
  - The bowl is served on it.
- `stage.surfaces.addLedge(key, measure, watchEls?) → unregister`.
  - `measure()` returns `{ x1, x2, y }` or null, in page px. It runs lazily,
    only after invalidation.
  - Prototype ledges: headline line 1 on the Desk (desktop only, needs room
    above), the far 58 % of each dungeon room's bottom edge, and the top
    post on the Lab pile (right half desktop, from 30 % mobile).
  - The ledge's `measure()` returns null when its floor is not current.
- `stage.surfaces.invalidate()` / `list()`.
- Filtering is the prototype's:
  - ledges must lie between y 110 and floor − 30;
  - ledges are dropped on mobile while a window is open;
  - the window counts only when its top is > 60.

**Cat (`stage.cat`, class `Cat`).**

- Members other phases use: `state`, `x`, `y`, `U`, `dir`, `surf`, `meal`,
  `coatName`, `petPose`.
- Methods: `go(state, dur)`, `pet(puff?)`, `hiss(text, s)`, `wake()`,
  `trick()`, `grab()`, `drop(vx, vy)`, `recoat()`, `box()`, `place()`,
  `render()`.
- For the love drawing (P6): `new Cat({ layer, unit })` gets the `STILL_ENV`;
  set `p`, `state`, `tail` and call `render()` (as `love.js` does).

**Still render (Ad Forge, eclipse, neofetch).** Use
`renderAlbaStill({ pose, scale, coat? }) → { canvas, x, y, w, h }`. It is cached
and pixel-identical to the prototype's `KOS.ad.still(pose, k)` (verified by
hash, 6 poses × 3 scales).

**Model.**

- `createFeeding({ bus, stage, copy?, catalog? })`: `feed()` says "Alba heard
  that.". On the `fed` cat event it grants Licked-Clean Bowl, says the next
  line (puff after 0.5 s, `say "Alba: “…”"`) and emits `fed`.
  `PROTOTYPE_FEEDING` holds the default copy.
- `showCoat(stage, "black" | "tabby", copy?) → cancel`: lab.js `coat()`.
- `registry.ts`: `getAlba()`, `feedAlba()` (the terminal's `feed alba`),
  `setAlba()`, `subscribeAlba()`.

**UI.**

- `<Alba unit floor bowlX bowlShow low at dir … onStage>` mounts the stage, the
  `<Bowl>`, feeding and the registry.
- CSS lives in `styles/alba.css` (`#alba-layer`, `#fx`, `.puff`, `.bowl`,
  `.alba-aura`, `.alba-moved`).

**P-DEC-01 interactions.** They work on top of every prototype behaviour.

- **Click/tap** pets on pointerdown, as in the prototype. Within 2 s of the
  previous click, the 2nd click says "Mrrow?" (emits `mrrow`). The 3rd click
  (each within 2 s of the previous one, old-site rule) starts angry mode: state
  `hiss` for 2.5 s (`HISS_S`, Kaze: 5 s was too long; then a 2 s sit), the angry pose with the coral rim, "HISSSS! 😾" and a red
  CSS aura (`.alba-aura`, which does not pulse under RM).
- **Pet guard.** Clicks are ignored in air/prep/eat/tobowl/held/hiss.
- **Angry after 6 pets.** More than 6 pets with gaps under 2.5 s still trigger
  the prototype's angry state.
- **Drag** (mouse and touch) starts after 5 px of movement. She hangs from the
  chest, nose up, as a damped pendulum driven by the hand's acceleration, with
  a small swing when picked up. On release she is thrown with the hand's
  velocity and lands through the normal physics; under RM she is placed on the
  surface below.
  - While held she is z 1050, the laser is quiet, and the page does not pan on
    touch.
  - The click that ends a drag does not reach the page.
- **Hover** (mouse, awake idle states, toy inactive) gives a curious look:
  head tilt, ears up, big pupils, eyes on the pointer. It emits `curious`
  (throttled to 3 s).

### Shell wiring checklist (P4)

1. Mount order (matches the prototype's stacking):
   `#sky` → `.moon` → tower → lift → `<Alba>` → windows → `<DiceLayer>` →
   `<RebootOverlay>` → `<BootOverlay>` → CRT.
2. Import `styles/tokens.css`, `base.css`, `sky.css`, `dice.css`, `alba.css`,
   `mordor.css` once.
3. After mount:
   - `rehydrateGame()` → `meter.set(level)`;
   - `createDiceOutcomes({ bus })`;
   - `setWindowProbe(() => tabs.length > 0)`;
   - `stage.setProps(motto letters)` and `addLedge(...)` as above;
   - a 1.9 s self-play timer: `stage.demo()` if not calm, no window, Desk.
4. Camera `go(n)`:
   - `stage.size()`, `stage.surfaces.invalidate()` and
     `stage.enter(n > was)`;
   - on the Lab floor, after 700 ms, set `stage.cat.x` to the pile at 78 %
     before calling `enter(true)`;
   - `bus.emit("floor")`, and `bus.emit("layout")` + `stage.layout()` after the
     820 ms transition;
   - give `<Moon active={floor <= 1}>`.
5. Windows: emit `open`/`close`, call `stage.surfaces.setWindow(rect)` after
   every open, move or resize, and emit `layout` after the paw-in animation.
6. Status line: map `cat` events to copy; listen to `say` and to world tips.
7. Toys: call `stage.mode(m)` and toggle `body.laser` (crosshair).

## 6. Sky (`features/sky`)

`createSky(canvas, { px=4, level=5, moon, moonX, moonUp, horizon, clear, rnd })
→ { level, setLevel(n), project(img | null), size(), destroy }`.

- It paints with the 4×4 Bayer matrix once per level, then draws only the
  stars, the shooting star (level 5) and the water at ~10 fps.
- Level changes dissolve through the same dither in about 900 ms.
- It re-rasterizes on resize (ResizeObserver).
- Under RM it draws one static frame and swaps levels instantly.

`<Sky world clear moon={false} moonX={.74} horizon={.8875}>` follows the
`world` event (`SKY_FOR_WORLD`). The B page uses `moon: false`.

## 7. Dice (`features/dice`)

- `engine/icosahedron.ts`: `VERTICES`, `FACES`, `FACE_NUMBERS`, `FRAMES`, `rot`,
  `mm`, `mul`, `faceRotation(i)`, `faceOf(n)`, `REST`.
- `engine/die.ts`: `createDie(canvas, { face?, line?, thin?, num?, hide? })
→ { busy, draw(R, win?), idle(t), roll(n) → Promise<n>, destroy }`.
  - A roll takes 900 ms (cubic out, random axis, 5π spin) and lands with the
    winning face highlighted; RM lands instantly.
  - The moon uses the prototype's pale-teal options.
- `engine/party.ts`: `party(n = 150)`, the confetti (no-op under RM). Returns an
  Engine.
- `model/rolls.ts`: `pityRoll(dry, rnd, forced?)` (P-DICE-07/08),
  `loadedFace(v)`, `noteFor(n, notes)`, `PROTOTYPE_NOTES`.
- `model/dice.ts`:
  - `throwDie(forced?) → Promise<n | 0>`: the moon when no window is open and
    the moon accepts (Roof/Desk), otherwise the popup die.
  - `registerMoon(fn)`, `setWindowProbe(fn)`.
  - `createDiceOutcomes({ bus, catalog? })`:
    - 20 → Golden Hairball, `crit`, eclipse;
    - 1 → Reverted PR (when the panic opens), `quake`, the popup is shoved,
      and the panic opens after 650 ms (popup) or 250 ms.
  - `useDiceUi` (`popup`, `eclipse`, `panic` keys), plus `popupLanded`,
    `dismissPopup`, `dismissEclipse`, `closePanic`.
- `model/copy.ts`: `DiceCopy` / `PROTOTYPE_DICE_COPY` (notes, moon label,
  "Oh no.", eclipse, panic texts, "Reboot").
- UI:
  - `<Moon active copy>`: the fixed `.moon` button with the 172 px die, idle
    wobble, hop, caption, ad skin (`moon` event) and quake.
  - `<DiceLayer copy>`: the popup die, `<Eclipse>` (giant silhouette from
    `renderAlbaStill`, confetti at 0.7 s, dismissed by click or after 3.4 s,
    then `alba:trick`) and `<PanicScreen>` (`alertdialog`, focus on Reboot,
    any non-modifier key or click after 350 ms; focus is restored and
    `reboot` follows).

## 8. Mordor (`features/mordor`)

- `engine/art.ts`: `MORDOR_COLORS`, `toArt(rows)`, `WALKER[3]`, `SHIRE`,
  `DOOM`, `BIG_DOOM`, `FLAME`, `CAMP`, `EAGLE[2]`.
- `engine/walker.ts`: `createMordor(el, { progress, label, eaglesCount,
onArrive }) → MordorApi` with `progress`, `arrived`, `set(p, label?)`,
  `label(t)`, `fly(p, label?)`, `down(on)`, `reset(label?)`, `destroy`.
  It drives the markup rendered by the UI.
- `<MordorBar size="full|mid|thin" camps pct name label progress eaglesCount
onArrive ref>`: the `ref` is a `MordorHandle` (the same controls).
- `model/text.ts`: `mordorQuip(p, quips?)`, `mordorText(p, n)`,
  `mordorPlain(p, n)`, `mordorParts(p, n)` (for the terminal's coloured
  variant), `PROTOTYPE_QUIPS`.
- `<BootOverlay skip name label>`: server-rendered.
  - It walks to 80 % on hydration and to 100 % when fonts are ready (or after
    1.5 s).
  - It fades out no earlier than 1350 ms after navigation start.
  - Any pointerdown/keydown/wheel dismisses it, and it is always gone after
    4 s. Under RM it is removed at once.
  - The shell decides `skip` (deep links).
- `<RebootOverlay line1 line2 name>`: listens to `reboot`. Under RM it shows
  nothing.
- CSS: `styles/mordor.css` (verbatim).

## 9. Dev harness

`/dev/engines` (`src/app/dev`) rebuilds the prototype's Desk on these engines,
with a control panel (`?bare=1` hides it) and `window.__lab` for CDP.

- It is available in `next dev`, and in a production build only when built with
  `ENABLE_DEV_HARNESS=1`.
- Otherwise the layout and the page both `notFound()` (a real 404, and no
  harness chunk in the payload).
- `proxy.ts` lets `/dev/*` bypass locale routing.

## 10. Deviations from the prototype (deliberate)

1. **P-DEC-01** interactions (§5), as decided.
2. **World bumps are queued, not coalesced** (P-WORLD-04 says "queued, not
   dropped"; the prototype's single timer dropped bursts).
3. **Lure ending mid-wiggle.**
   - Prototype: when the self-play lure expired during a wiggle, she pounced
     at the never-seen pointer (−999, −999), a leap into the top-left corner
     ending in a bonk. It was reproduced in CDP traces.
   - Now: the dot "vanishes" where it was and she pounces there. `think()` is
     unchanged.
4. **Letter layout.** Letters are measured in one batch (all transforms off →
   read → restore) instead of one forced layout per letter. Same result.
5. **Layout reads.**
   - The bowl's size and the ledge rects are cached and re-measured on
     invalidation instead of every frame.
   - Windows are registered as numbers by the WM.
6. **Touch.** A press on Alba or the held yarn ball calls `preventDefault` on
   `touchmove` (needed for touch drag; the prototype's yarn could be
   interrupted by panning).
7. **Boot progress.** The bar's 80 % step is "the page's scripts have run"
   (hydration) instead of counting 13 `<script>` loads, which do not exist in
   Next.

## 11. Shell (P4): windows, routes, floors

The persistent shell is `src/app/[locale]/(os)/layout.tsx` → `<Shell>`
(`features/os/ui/Shell.tsx`). Everything below is what P5–P9 plug into.

**Window = route.** Paths are locale-less (`features/os/model/routes.ts`).

- Floor routes, no window: `/` (Desk), `/quests` (Dungeon), `/research`
  (Lab). The Roof has no route.
- Window routes: `/about`, `/cv`, `/contact`, `/archives`, `/inventory`,
  `/quests/<slug>`, `/research/<slug>`, and any unknown path (the 404
  window). The page renders the tab body: wrap it in
  `<Pane id="<view id>">` (`features/windows/ui/Pane.tsx`) and give it the
  route's only `<h1 tabIndex={-1}>`.
- App tabs have no route: `terminal`, `adforge`, `alba`, `road`, `friend`
  (`features/windows/model/views.ts` `APP_IDS`). While one is in front the
  URL is the current floor's URL.
- History: opening/switching/closing windows pushes; moving floors with no
  window replaces. Back/Forward re-activate tabs. Next keeps up to three
  routes alive in `<Activity>`, so a tab's DOM state survives switches.
- A direct visit lands on the floor where the content lives (quests →
  Dungeon, posts → Lab); in-site navigation keeps the visitor's floor.
- Tab rules (5, 4 on phones; oldest neither new nor current goes) are pure
  functions in `features/windows/model/tabs.ts`; placement in `frame.ts`
  mirrors the CSS in `styles/shell.css`.
- The frame is a non-modal `role="dialog"` (not `<dialog>.showModal()`):
  nav, lift, strip, moon and Alba stay usable, and Alba must draw above it.

**Hooks for later phases.**

- `features/windows/ui/apps/registry.tsx` `APP_PANES`: the terminal (P6,
  §12) and the Ad Forge (P5, §14). Panes take no props; copy comes from
  `useShell()` or their own data.
- `features/quests/demos/registry.ts` `DEMOS`: one lazy loader per
  `demoKey` (P5, §14); `<QuestDemo demo>` renders it inside the quest window
  (between the lead and the facts).
- `features/os/model/shell-bridge.ts` `getShellBridge()`: `openRoute(href)`,
  `openApp(id)`, `closeWindow()`, `go(floor, { quiet })`, `floor()`,
  `world()` (the meter: `wakeAll`, `calmDown`), `setToy(mode)` — for the
  terminal (`open`, `wake`, `calm`, `sl` → `go(1, { quiet: true })`).
- `features/os/ui/shell-context.ts` `useShell()`: `copy` (all shell copy),
  `catalog` (loot triggers for `grantTrigger`), `loot`, `go`, `printCv`,
  `resetProgress`. `useWindowsApi()` (`features/windows/ui/context.ts`):
  `activate`, `closeTab`, `closeAll`, `openApp(id, opener)`.
- Bus events the shell handles: `say`, `cat` (status lines), `world`
  (tips, torches, backflip at 5), `calm`, `quake`/`router`/`rmrf`, `train`
  (letter knocks + backflip), `moon` (→ Roof, "Your ad is on the moon."),
  `lab-run` (`sl` → Desk, quietly), `open` (lit rooms, quest loot).
- P7: the Research Lab and the reading view, see §13.
- Links: `@/i18n/link` (`Link`, `usePathname`, `useRouter`, `useLocale`) —
  locale-less hrefs, no next-intl on the client. A language switch is a full
  document load (the old language's shell would otherwise stay mounted,
  hidden, by `<Activity>`).

**404s.** A page-level `notFound()` is caught by a client error boundary,
which React cannot render on the server, so Next 16 + Cache Components
answers with an empty `<html id="__next_error__">` shell. Pages for unknown
slugs (and the `[...rest]` catch-all) therefore return
`<NotFoundWindow locale>` (`features/windows/ui/NotFoundWindow.tsx`): the
localized 404 window is server-rendered, and `notFound()` is thrown inside
its own `<Suspense>`, which Next turns into the 404 status while keeping the
HTML (`app-render.js` `htmlRendererErrorHandler`). The `(os)` layout's
`ensureStatic = "navigation"` makes unknown slugs render completely before
the response starts. `generateMetadata` never throws (it returns
`noindex`). Verified: `curl` → 404, `<html lang="tr">`, the Turkish heading
and lead in the HTML, no client error on hydration.

**SEO.** Every route's `generateMetadata` uses `pageMeta()`
(`src/lib/seo/pageMeta.ts`): canonical self, `hreflang` only for published
translations (`getAlternates`), `x-default` → the English version (the home
page: the site root), `og:locale` and alternates. OG images, JSON-LD,
sitemap, RSS, CSP: see `docs/v2/seo.md` (P9).

**Deviations from the prototype (P4, deliberate).**

1. Headings: a window's title is its route's only `<h1>` (prototype: h2);
   the motto is the h1 on `/` and an h2 elsewhere; `/quests` has a
   visually hidden h1, `/research` uses the Lab card heading.
2. Tool strip: the prototype overflowed at 761–985 px and 1101–1212 px
   (Terminal/Loot clipped; worse in Turkish). The level text is hidden up to
   1260 px (was 1100) and the tools are icons at 761–1000 px (names stay for
   screen readers, 44 px targets).
3. Top bar: an EN/TR switch after the nav (one link to the other language
   up to 900 px). To fit it: phones use lab.css's 44 px lift buttons (the
   page's 48 px rule used to override them) and the logo's right padding is
   10 px; at 761–900 px the nav drops its icons and uses 12 px padding
   (this also fixes the prototype's own nav/lift overlap at 761–792 px).
4. Status line (P-DEC-04): bottom-right as before up to 1180 px; on phones
   it sits right under the hero (the hero joins the flow at the same spot)
   with a sky-coloured backing. The Desk's die rests at half size right of
   the motto's second and third lines there, clear of every text and link.
5. Unknown paths under a language open the 404 window in the desktop with a
   real 404 (catch-all `[...rest]`); the friend door's "a page that is not
   here" is the URL `/404`. Paths outside the locales still get
   `global-not-found`.
6. A language switch reloads the page (see above); tabs other than the
   current route are not carried over, game progress is.
7. Lab floor (until P7): index card and the pile as links; no filters,
   wall canvas or clickable tags yet; the "found" line says "N of N" while
   no finished post is published (the seed's article is unpublished).

## 12. Terminal and ASCII shows (P6)

**Where.** `features/terminal` (shell) and `features/ascii-fx` (the
character screen and the shows). Both are lazy: the pane is a
`next/dynamic` entry in `APP_PANES.terminal`, the shows, hackkaze and the
love drawing are `import()`ed on first use, and `styles/terminal.css` comes
with the pane's chunk. Nothing of it is in the `/` first load.

**Copy.** One JSON per locale, `GET /api/terminal/<locale>` (prerendered,
`server/data/terminal.ts`: the `terminal.*`, `love`, `mordor.quips` and
`lab.copy` blocks, plus quests, posts and links). Fetched once per visit
when the tab first opens. Command names stay English; their output is
localized.

**Engine.** `createTerminal(host, deps: TerminalDeps) → Engine`
(`terminal/engine/terminal.ts`) builds the DOM with elements and text nodes
only (`engine/dom.ts`: `h`, `tpl`, `svg`). `TerminalDeps` is everything it
needs from the site (game store, dice, Alba, shell bridge, `small`,
`still`), injected by `ui/Terminal.tsx`.

- Pure parts in `model/`: `commands.ts` (`COMMANDS`, `ALIAS`, `SHOWS`,
  hidden commands by loot trigger), `parse.ts` (`parseCommand`,
  `highlight`, `ghostFor`, `paletteOptions`, `findTarget`, `planPipe`,
  `runPipe`, …), `love.ts` (`daysTogether`, `uptimeText`), `session.ts`
  (history and the saved log for the visit).
- `ascii-fx/engine`: `Screen` (canvas, DPR ≤ 2), `createSession` (the
  full-pane `.show` that any key or tap ends; it also ends on the bus
  `open`/`close`/`panic`), `playFx(name, opts)` (frames from the single
  scheduler, paused off screen; reduced motion draws one warmed frame),
  `FX` (donut, fire, pipes, matrix, sl, aquarium, nyan: pure frame
  generators with an injected `rnd`), `figlet`, `albasay`, `wrapText`,
  `asciiAlba` (neofetch logo from `renderAlbaStill`).
- Parity is enforced by `ascii-fx/engine/prototype.test.ts`: it runs the
  prototype's `ascii.js` in a sandbox with a seeded `Math.random` and
  compares figlet, albasay and every show's frames character for
  character.

**Bus.** The wide `sl` emits `train`; `rm -rf` emits `rmrf`; hackkaze's
nat 1 emits `router`. The shell (letters, Alba's backflip, quake) and the
moon (canvas shake) listen. The love drawing hides the page Alba with
`body.alba-moved` while she sits on the sheet.

**Run a command from elsewhere (P7).**

```ts
import { runInTerminal } from "@/features/terminal/model/run";
runInTerminal("neofetch", "/research/<slug>"); // from = back-link href
runInTerminal("/"); // opens the slash palette instead
```

It emits `lab-run` (the shell takes `sl` to the Desk), opens the terminal
tab through `getShellBridge().openApp("terminal")` and queues the command
until the terminal has mounted. With `from`, the log first prints "Sent
from the Research Lab. Back to the post" (a link to `from`). The module is
tiny; importing it does not load the terminal.

**Deviations (deliberate).**

1. The prototype stored the log as HTML (`innerHTML`); the port keeps the
   log's DOM nodes for the visit (same effect, no markup strings).
2. `cols()` falls back to 40 when the pane is hidden (the prototype
   returned NaN/0 and drew garbage widths).
3. Love counter (P-DEC-08): the per-second refresh starts once the
   count-up is over, also when the count is 0, so the sheet turns over at
   midnight (the prototype only refreshed when the count was non-zero).
4. `speak <word>` accepts the sealed door's passwords for the locale
   (`friendDoor.passwords`, so `dost` in Turkish), like the door itself.
5. `cv`/`contact` label columns grow for longer labels (Turkish); English
   keeps the prototype's 16/11 columns.
6. `date` in Turkish is built with `Intl` in the prototype's
   `Day Mon DD YYYY HH:MM:SS` shape; English is `toString()` as before.

7. Lab floor: built in P7 (§13).

## 13. Research Lab and the markdown pipeline (P7)

### Markdown → React (`src/server/markdown`, server only)

`renderMarkdown(source, { locale, labels, components, origin? })` and the
cached `renderPostBody(locale, slug, source, labels, origin)` (`"use cache"`,
`cacheLife("max")`, tagged like `getPost`: `posts:<locale>:<slug>` and up,
so the admin's `updateTag` after a save refreshes it). Both return
`{ body: ReactNode, toc: { id, title }[], words, minutes }`.
`renderQuestBody(locale, slug, source, labels, origin)` is the quest
window's twin (tagged like `getQuest`; paragraphs render as `.lead`; it
returns the body only).

Pipeline (`pipeline.ts`): remark-parse → remark-gfm → remark-directive →
`remarkKazeDirectives` → remark-rehype → rehype-slug → contents (`##`) →
**rehype-sanitize** (`sanitize.ts`, strict allowlist, ids prefixed `s-`) →
trusted steps (`enhance.ts`: one `<section data-sec>` per chapter, table
`scope`s and row headers, external links in a new tab, directive labels,
the chart's bars, in-page `#x` links rewritten to `#s-x`, images limited
to the site's own `/paths` and this project's public Storage URL, any
other image becoming its alt text) → shiki (`highlight.ts`, KazeOS theme, inline colours, no
client JS) → `hast-util-to-jsx-runtime` with a component map. No HTML
strings, no innerHTML. Raw HTML in markdown is dropped; `javascript:`,
`data:` URLs, `http:` images, `on*`, `style`, `class` never survive.

Directives (the prototype's post-specific DOM hacks, now in the text):

| Markdown                                    | Element     | Site component (`features/research/ui/prose`) |
| ------------------------------------------- | ----------- | --------------------------------------------- |
| `:cmd[neofetch]`                            | `kos-cmd`   | `RunInTerminal` (P-POST-12)                   |
| `:::chart{caption="…"}` + one table + `:::` | `kos-chart` | `TableChartToggle` (P-POST-13)                |
| `:alba[a black cat]{coat=black say="No."}`  | `kos-alba`  | `AlbaTrigger` (P-ALBA-34/35, P-POST-14)       |

`:::pick` + one list + `:::` needs no component: each item becomes a native
`<details>` (first paragraph = the choice, the rest = its answer), so it works
by keyboard, with a screen reader and without JavaScript.

`:::without-ai{work=film}` + text + `:::` and `::without-ai` are the game of one
post (creative-tech trends): a drawing of the work beside its paragraph whose
AI part the reader pulls off, and all five side by side in the last chapter.
Data in `model/withoutAi.ts`, state in `model/withoutAiStore.ts` (hidden or not:
`localStorage` `kazeos.drawings`), drawings in `ui/prose/WithoutAiArt.tsx`. It is
not an engine: another post's game is its own component.

Edge toys (a small thing to play with beside a post) are not in the markdown:
`toys/registry.ts` says which post has which, `Reader` shows it, `toys/load.ts`
fetches only that one. `ui/ToyShell` places it: on the desk beside the window
when 150 px are free there, else in a strip of its own under the text; it also
holds the reset and hide buttons, gives way to the cookie banner and remembers
hidden or not for all posts (`localStorage` `kazeos.toys`). A toy is a
`ToyModule` (`toys/types.ts`): its physics, drawing and handles. `toys/kit.ts`
runs it: pointer, keyboard, size, reduced motion, and frames only while
something moves. `toys/pen.ts` draws pixels. Copy: `messages` `research.toys`.
On a phone held sideways every toy is hidden, the paper pile too. On the desk
a toy can stand in a `nook` (`toys/pen.ts`), which sets it off from the shelf.

The paper pile beside the AI slop post came first and keeps its own engine
(`ui/PaperToss`, `engine/paperToss.ts`, `engine/paperArt.ts`, physics in
`model/paperToss.ts`); it shares only the shell.

`:::play{kind=… ask="…"}` + one list or table + `:::` is a small game about
its section (`kos-play` → `Play`; kinds and their markdown shapes:
`server/markdown/play.ts`). The markdown holds the answers, so it is also the
version without JavaScript.

Unknown, malformed or wrong-kind directives (`::cmd[x]`, `{coat=purple}`),
and GFM footnotes, render as the plain text they were written as. A `#`
heading becomes `##` (the page title is the only h1). The admin preview
uses the same pipeline with `previewComponents` (inert markers).

### "Run it in the terminal": the contract with the terminal (P6)

Posts use the terminal's own hook, `runInTerminal(cmd, from?)` from
`features/terminal/model/run.ts` (§12). `RunInTerminal` passes the post's
locale-less href as `from`, so the terminal prints "Sent from the Research
Lab. Back to the post". `/` opens the palette; anything else runs as typed.
(P7 first wrote a second registry-based bridge here; it was folded into
P6's at merge so there is one contract.)

### The Lab floor

- `app/[locale]/(os)/lab-data.ts` `loadPile(locale)` / `loadLab(locale)`:
  the posts of the language plus those published only in another one
  (`getPostsMissingIn`, English preferred), in the Lab's order. Those carry
  a badge (`EN`, "Only in English") and link to their own language with a
  full page load.
- `LabFloor` (server) renders the wall canvas, the index card, the filters,
  the pile and the empty state. The "found" line is counted from the data
  (`messages` `research.found`, ICU plurals in both languages).
- `LabLive` (client, tiny) imports `features/research/engine/lab.ts` the
  first time the camera reaches the Lab (or at once on a Lab URL): the
  filters (`model/labFilter.ts`, shared with a post's tag links), the found
  line, and the shelf wall (`paintWall`, lab.js numbers and seed). After a
  filter it emits `layout` (now and after the pile settles) so Alba's
  ledge moves to the top visible post.

### The reading view

`research/[slug]/page.tsx` renders the header, the body
(`renderPostBody`) and prev/next on the server, inside `<Reader>` (client):
the Mordor reading road, the contents (sticky column, dropdown ≤ 1000 px)
with the minutes left (P-DEC-07, `research.toc`), the Scholar block and
sharing. `engine/reader.ts` watches the pane (current chapter, chapters
seen on two 450 ms checks, progress); the rules are pure functions in
`model/reading.ts` (`roadStep`, `minutesLeft`, `readingMinutes`). Arriving
for real grants `scholar` (Scholar's Bookmark) and Alba says "You can
read!".

### Drafts locally

`CONTENT_PREVIEW_DRAFTS=1` makes the seed source serve unpublished
translations too (ignored by the Supabase source, refused when
`VERCEL_ENV=production`). Use it to read a draft in the real reading view
(`CONTENT_PREVIEW_DRAFTS=1 npm run dev`) and for `e2e/research.spec.ts`
(`CONTENT_PREVIEW_DRAFTS=1 npm run build`; without it the reading-view
tests are skipped). It also serves unfinished posts from
`content/drafts/<key>.<locale>.md`, in one language if need be; they never
reach `supabase/seed`. To publish, move the post to `content/blog/` with both
languages.

### Deviations (P7, deliberate)

1. Chapter headings are `h2` (lab.js drew `h3` under an `h2` window title;
   the window title is now the page's h1). Same look.
2. Pile items, a post's tags and prev/next are links (lab.js: buttons), so
   every post is reachable without JS. Same look.
3. "Copy the link" copies the post's own URL (P-DEC-09 replaced `#lab/…`);
   P-POST-21/22/23 (hash routes) are superseded by real routes.
4. The Table / Bars toggle switches with `data-show` (lab.js toggled
   `hidden`); the bars are built on the server.
5. The contents show the minutes left (P-DEC-07): "7 min left" under the
   list, and in the dropdown button on narrow screens; "The end" once the
   bottom of the text is in view.
6. The "found" line counts finished posts from the data (lab.js: always
   "one of them finished").
7. The CSS class `.read` is the frame's (P4); the reading article's rules
   are scoped to `article.read`.
8. First-load JS on `/`: +0.7 KB gzip (`LabLive` ≈ 0.3 KB; Turbopack's
   async-chunk runtime ≈ 0.4 KB, pulled in by the first `import()` in the
   shell's graph, which the lazy terminal and Ad Forge share once they
   land). Everything else of the Lab loads when the Lab is reached; the
   reading view adds ≈ 3.7 KB to post pages only.

## 14. Quest demos and the Ad Forge (P5)

**Ad engine** (`features/ad-forge/engine/ad.ts`, framework-free, ad.js):

- `adSpec(o?, rnd?)` (seeded; every pick drawn in ad.js order),
  `adPlan(spec, fmt)`, `drawAd(canvas, spec, fmt, S, vocab, steps?)`
  (returns `AdInfo`), `adTags(spec, info, vocab)`, `productArt(id, n)`, `contrast`,
  `CONTRAST_MIN` (4.5), `safeArea`, `wrapText`, `FULL`/`EMPTY` steps,
  `loadAdFont(texts)` (loads the Jersey subsets the words need first).
- The words come in as `AdVocab` (a `Pick` of the `adforge.copy` block),
  which the shell shares as `useShell().copy.adforge`.
- Pixel-identical to the prototype for the same seed (16 ads + 3 variants
  hashed equal in both pages).
- `features/ad-forge/model/forge.ts`: the 3510 ms pipeline (`FORGE_STEPS`).
- `features/ad-forge/ui/AdForge.tsx`: the `adforge` pane. "Put it on the
  moon" emits `moon` with a 1:1 canvas, then closes the window (the shell
  moves to the Roof and says so; the moon skins itself).

**Quest demos** (`features/quests/demos/<key>/`): one lazy client component
per `demoKey`, its pure logic in `model.ts` (unit-tested). They share
`demos/shared.ts`:

- `useDemoScope(onStop?)`: a scope that lives while the demo is mounted
  _and visible_. A route tab that is not in front stays inside React's
  `<Activity>` with its state but without effects, so `onStop` resets
  whatever was mid-flight (busy flags) for when the tab comes back.
- `anim(scope, ms, f, end?)` (quests2.js `anim`, on the shared scheduler;
  reduced motion jumps to p = 1) and `wait(scope, ms) → Promise<boolean>`
  (≤ 60 ms under reduced motion; false when the scope ends).
- The Creative Factory's "related" buttons are rendered by the quest page
  after the facts (`features/quests/ui/RelatedRow.tsx`), as in quests2.js.

**Deviations (P5, deliberate).**

1. The Mordor bar clips horizontal overflow (`.md { overflow-x: clip }`):
   in the prototype the walker's full-width car box sat past the bar at
   100 % and made the Ad Forge and quest windows scroll sideways (90 px
   desktop, 96 px phones). Nothing drawn leaves the bar horizontally.
2. Section headings (`h2.h3`) wrap like the prototype's h3, not balanced
   like titles.
3. Creative DNA's cost slider groups digits per language ("10.000",
   "≈ 700 $" in Turkish; the prototype formats en-US everywhere).
4. A demo whose tab is hidden mid-run stops cleanly (busy flags reset,
   timers cancelled) instead of running on unseen.

## 15. The Word Wall and `fusrodah` (P-DEC-11)

`features/shout/{model,engine,ui}`; the decision is P-DEC-11 in `parity.md`.

- **Model** (pure): `model/wall.ts` `pressWall(words, lastShoutAt, now)` →
  `learn` (word 0…1) | `shout { first }` | `cooldown { leftMs }`,
  `SHOUT_COOLDOWN_MS` (20 s), `wallName`, `chargeFor`. `model/registry.ts`:
  the per-visit cooldown clock (`noteShout`, `lastShoutAt`) and
  `setRoofShout` / `requestRoofShout(source)` (the wall registers it; the
  terminal asks for it, true only when the Roof is in view and she is
  rested). Learned words live in the game store: `words` (0…3),
  `learnWord()`, `learnAll()`; still persist version 1 (`sanitizeGame`
  reads older saves as 0), `reset()` clears it.
- **Engines** (framework-free, shared scheduler, cleaned on destroy):
  - `performShout(o) → { done, destroy }`: trot to `spot` (`cat.walkTo`,
    260 u/s, ≤ 2.6 s), breathe (520 ms), shout (bubble, `o.onShout()`,
    bus `shout`, `stage.blast`, `createWave`), then `groom` (licks a paw).
    `aim: { targets, stage }` (the Wall passes the Roof sign's heading,
    lead and buttons, and the floor): she faces the sign (`spot.dir`), the
    wave is aimed at its middle, `blastText` blows it away, and the shout
    lasts until it is back. Reduced motion: a 180 ms flash, a still bubble,
    the event; no walk, wave, shake, flying words or moon spin.
  - `blastText(o) → { done, running, destroy }` (`o`: targets, stage,
    origin, wave): measures once (letters of headings, words of text,
    buttons whole), puts an aria-hidden copy in a clipped overlay inside
    the floor (`.shout-blast`, `.shout-piece`) and hides the real ones
    (`.shout-blown`, visibility only; focus restored). Each piece is hit
    when the wave's front ring reaches it, flies with drag, slight gravity
    and spin, and from ~2.1–2.5 s drifts home (`model/blast.ts`: `planBlast`,
    `pose`, `BLAST_TIMING`; exactly home at the end). A hidden tab, a
    resize or `destroy()` snaps everything back.
  - `createWave(host, { x, y, dir })`: one fixed canvas at 4 CSS px per
    pixel, three dithered rings + a pressure band + speed lines in a 110°
    cone (aimed by `dir`, or `angle` when given), 1.1 s, one `ImageData`
    per frame. `waveReach(x, y, vw, vh)` is how far it travels.
  - `createWallLife({ stage, wallX, busy })`: every ~11 s an idle Alba may
    stroll to the wall and sniff it (`cat.sniff`); `charge(level)` sets
    `cat.charge` and lets it relax after 6 s (a frame callback only while
    she is riled up).
- **Alba hooks** (`Cat`): `walkTo(x, speed?)`, `charge` (ears back, tail
  puffed), `inhale`, `roar` (mouth open), `sniff`, `script` (toys and the
  window perch ignored). `AlbaStage.blast(x, y, dir)` flings the yarn ball
  and blows the laser dot off screen. `Sky.push(x, y, dir)` blows the stars
  ahead of her, which drift back in 1.8 s. The moon spins (`Die.spin(o)`, `o`: dir, after): 2 whole turns in
  1.4 s, easing out onto the idle pose; not a roll, no `roll`/`rolled`
  event, a throw cuts it short; the canvas has `.spinning` while it runs.
  It replaced the CSS wobble.
- **UI**: `<WordWall copy>` in `<Roof>` (block `roof.wall`, `ShellCopy.wall`);
  `styles/shout.css` (`.wordwall`, `.ww-*`, `.shout-*`). `performShout`
  is `import()`ed on the first shout.
- **Terminal**: `fusrodah` (`commands.ts`, `hide: "shout"`; `parseCommand`
  reads any `fus ro dah` spelling via `FUS_RO_DAH`). Its palette line and
  final line come from `roof.wall.terminal` (`TerminalData.shout`), not from
  `terminal.help`, whose command record is the prototype's. The lazily
  loaded `engine/fusrodah.ts` `blastLog(ctx)` sends the visible lines off to
  the right (bottom first, on the scheduler), then empties the log like
  `clear`. `TerminalDeps.shout()` learns the words, asks for the Roof's
  shout and grants c9.

## 16. Casper (P-DEC-14)

`features/casper/{model,engine,ui}` (the Roof) and
`features/terminal/{model,engine}/casper.ts` (the command); the decision is
P-DEC-14 in `parity.md`. Copy: block `roof.casper` (`label`, `line`,
`terminal.{description, listening, say, replies[3…12], rest, drawing}`),
written in `scripts/prototype/added/casper.ts` with curio c10.

- **Model** (pure): `casper/model/stars.ts`: `STARS` (14 stars in a
  104 × 120 box: a sitting cat with tall ears; `eyeBlue` on the viewer's
  left, `eyeAmber` on the right), `LINES`, `linesPath()`, `CAPTION_MS`
  (4.8 s) + `CAPTION_FADE_MS`, `gazeSpot(left, right, catX, U)` (beside the
  stars on her side, never under them). `terminal/model/casper.ts`:
  `casperArt()` (plain ASCII, ≤ 26 columns, `(o)` blue / `(o)` amber / `v`
  pink as coloured pieces), `LISTEN_TURNS` (6), `startListening()`,
  `pickReply(n, last, rnd)` (never the last one), `hear(state, line, n)` →
  `end` (empty line or `exit`) | `command` (starts with `/`) | `reply {
reply, next }` (`next` null after the last turn).
- **UI**: `<Constellation copy>` in `<Roof>` (`ShellCopy.casper`), an
  inline SVG inside a real `<button>` (name `roof.casper.label`, ≥ 44 px,
  amber focus ring) with a `role="status"` caption. CSS module
  `casper.module.css`: stars at the sky's size and tones (`--star-1/2`),
  lines at opacity 0 until hover / `:focus-visible` / pressed (900 ms
  fade), two stars twinkle with `steps(2)`; the caption shows for 4.8 s and
  fades. No JS animation and no rAF: nothing runs per frame. Reduced
  motion (media query): no transitions, no twinkle. Placement: desktop at
  20vw between the sign and the roof line, left of the Word Wall; phones
  under the sign's buttons left of the die's top corner (computed from
  `dice.css`); phones ≤ 800 px tall at the right edge above the chimney,
  caption under the stars. A press grants trigger `casper` (c10).
- **Engine**: `createStargaze({ stage, stars })`: every ~17 s (odds 0.35)
  an idle Alba (sitting or grooming on the floor, no toy in play — the new
  `cat.playing` — no script, no sniff) walks to `gazeSpot` and sits looking
  up for `GAZE_S` (5 s). The stars' box is measured when a visit starts,
  never per frame. Reduced motion: she stays put.
- **Alba hooks** (`Cat`): `stargaze` (seconds left; head up, ears up, eyes
  on `gaze`), `gaze` (page px), `playing` (getter: a toy is active). A toy,
  a script (the shout) or getting up ends the gaze; the Word Wall's visits
  skip while she stargazes.
- **Terminal**: `casper` is public (`play`; alias `dearfriend`, and
  `dear friend` via `DEAR_FRIEND` in `parseCommand`). Its palette line comes
  from `roof.casper.terminal` (`TerminalData.casper`). The lazily loaded
  `engine/casper.ts` `drawCasper(ctx)` prints the drawing a line every
  130 ms (`role="img"`, labelled), then `line` and the dim `listening`
  note; reduced motion: at once. The engine then grants c10 and starts
  listening: typed lines (Enter only; buttons, chips, the palette and sent
  commands always run as commands) go through `hear()`; the visitor's line
  is echoed plain (no highlighting, no ghost, not in history), Casper's
  reply follows after a short pause (`say`), and `rest` is printed when it
  ends — also when the terminal closes while he listens.
