/**
 * Alba's shout (P-DEC-11), framework-free: she trots in front of the Word
 * Wall, draws breath, says FUS RO DAH in a speech bubble and the pixel
 * wave leaves her mouth (the `shout` bus event lets the sky, the moon and
 * the floors react; the toys are flung here). Then she sits down and licks
 * a paw as if nothing happened. With an `aim` (the Roof's sign) she
 * faces it, the wave goes at it and blows its words away; they drift back
 * ~2 s later (`blastText`), and the shout ends when they are home. Every
 * step runs on the shared scheduler; `destroy()` puts her back to normal,
 * the words in place, and removes what it added.
 *
 * Reduced motion: no walk, no breath, no wave, no shake, no flying words.
 * A brief flash, the bubble (still) and the event, so the loot still
 * arrives.
 */
import { createScope, type Engine } from "@/engine/lifecycle";
import { onFrame } from "@/engine/scheduler";
import { viewport } from "@/engine/signals";
import { clamp, easeOutCubic } from "@/engine/math";
import type { AlbaStage } from "@/features/alba/engine/stage";
import type { AppBus, ShoutSource } from "@/features/os/model/bus";
import { blastText, type TextBlast } from "./blast";
import { createWave, WAVE_MS, waveReach } from "./wave";

/** Phase lengths, ms. */
export const SHOUT_TIMING = {
  /** Longest trot to the wall before she shouts from where she got to. */
  walk: 2600,
  breathe: 520,
  /** Mouth open, then closing until `shout + settle`. */
  shout: 700,
  settle: 420,
  /** Ears and tail relax while she licks her paw. */
  after: 900,
  /** How long the bubble stays. */
  bubble: 1500,
  /** Reduced motion's flash. */
  flash: 180,
} as const;

/** Trot speed to the wall, cat units per second (her stroll is 62). */
const TROT = 260;

export interface ShoutOptions {
  bus: AppBus;
  source: ShoutSource;
  /** Where the wave, the flash and the bubble go (the shell root). */
  host: HTMLElement;
  stage: AlbaStage | null;
  /**
   * Where to stand (the wall's middle, page px) and which way to face.
   * Null: she shouts from where she is.
   */
  spot: { x: number; dir: number } | null;
  /** Where the shout comes from when Alba is not on the page. */
  origin: { x: number; y: number };
  /**
   * What she shouts at (the Roof's heading, lead and buttons) and the box
   * their flying copy goes into (the floor). The wave is aimed at their
   * middle. Null: straight ahead, nothing is blown away.
   */
  aim?: { targets: readonly HTMLElement[]; stage: HTMLElement } | null;
  /** The bubble's words ("FUS RO DAH!"). */
  text: string;
  still: boolean;
  /** The moment the words leave her mouth (loot, the cooldown clock). */
  onShout(): void;
}

export interface Shout extends Engine {
  /** Resolves when she is done (or the shout was cut short). */
  readonly done: Promise<void>;
}

/** The middle of the elements' joint box, page px. */
function union(els: readonly HTMLElement[]): { x: number; y: number } {
  let l = Infinity;
  let t = Infinity;
  let r = -Infinity;
  let b = -Infinity;
  for (const e of els) {
    const q = e.getBoundingClientRect();
    l = Math.min(l, q.left);
    t = Math.min(t, q.top);
    r = Math.max(r, q.right);
    b = Math.max(b, q.bottom);
  }
  return { x: (l + r) / 2, y: (t + b) / 2 };
}

export function performShout(o: ShoutOptions): Shout {
  const scope = createScope();
  const cat = o.stage?.cat ?? null;
  /* held, mid-air or eating: she shouts, but nobody moves her */
  const free = () =>
    !!cat && !cat.busy && cat.state !== "held" && cat.state !== "hiss";
  const dir = () => o.spot?.dir ?? cat?.dir ?? 1;
  const mouth = () =>
    cat ? { x: cat.x + cat.dir * 24 * cat.U, y: cat.y - 62 * cat.U } : o.origin;

  let finish: () => void = () => {};
  const done = new Promise<void>((r) => (finish = r));
  scope.add(() => {
    if (cat) {
      cat.script = false;
      cat.inhale = 0;
      cat.roar = 0;
    }
    finish();
  });

  const bubble = () => {
    const e = document.createElement("span");
    e.className = o.still ? "shout-bubble still" : "shout-bubble";
    e.textContent = o.text;
    const { w } = viewport.get();
    const x = cat ? cat.x + cat.dir * 8 * cat.U : o.origin.x;
    const y = cat ? cat.y - 96 * cat.U : o.origin.y - 40;
    e.style.left = `${clamp(x, 96, w - 96)}px`;
    e.style.top = `${Math.max(64, y)}px`;
    o.host.append(e);
    scope.add(() => e.remove());
    scope.timeout(() => e.remove(), SHOUT_TIMING.bubble);
  };

  /* the words she blew away; the shout lasts until they are home */
  let blown: TextBlast | null = null;
  const shout = () => {
    const m = mouth();
    const d = dir();
    bubble();
    o.onShout();
    o.bus.emit("shout", { x: m.x, y: m.y, dir: d, source: o.source });
    if (o.still) return;
    o.stage?.blast(m.x, m.y, d);
    const aim = o.aim?.targets.length ? o.aim : null;
    let angle: number | undefined;
    if (aim) {
      const r = union(aim.targets);
      angle = Math.atan2(r.y - m.y, r.x - m.x);
      const { w, h } = viewport.get();
      blown = blastText({
        targets: aim.targets,
        stage: aim.stage,
        origin: m,
        wave: { reach: waveReach(m.x, m.y, w, h), ms: WAVE_MS },
      });
      scope.own(blown);
    }
    scope.own(createWave(o.host, { x: m.x, y: m.y, dir: d, angle }));
  };

  if (o.still) {
    const f = document.createElement("div");
    f.className = "shout-flash";
    f.setAttribute("aria-hidden", "true");
    o.host.append(f);
    scope.add(() => f.remove());
    scope.timeout(() => f.remove(), SHOUT_TIMING.flash);
    if (cat && free()) {
      cat.dir = dir();
      cat.go("groom", 2.8);
    }
    if (cat) cat.charge = 0;
    shout();
    scope.timeout(() => scope.destroy(), SHOUT_TIMING.bubble);
    return { done, destroy: () => scope.destroy() };
  }

  type Phase = "walk" | "breathe" | "shout" | "after";
  let phase: Phase = "walk";
  let t = 0;
  const enter = (p: Phase) => {
    phase = p;
    t = 0;
    if (!cat || !free()) return;
    if (p === "breathe") {
      cat.script = true;
      cat.vx = 0;
      cat.dir = dir();
      cat.go("sit", 10);
    } else if (p === "after") {
      cat.script = false;
      cat.go("groom", 2.8);
    }
  };

  const spot = o.spot;
  const walking =
    !!cat &&
    !!spot &&
    free() &&
    cat.surf?.key === "floor" &&
    Math.abs(cat.x - spot.x) > 12 * cat.U &&
    cat.walkTo(spot.x, TROT);
  if (cat && walking) cat.script = true;
  else enter("breathe");

  scope.add(
    onFrame((dt) => {
      t += dt * 1000;
      const T = SHOUT_TIMING;
      switch (phase) {
        case "walk":
          if (!cat || cat.state !== "walk" || t > T.walk) enter("breathe");
          break;
        case "breathe":
          if (cat) cat.inhale = easeOutCubic(t / T.breathe);
          if (t >= T.breathe) {
            enter("shout");
            shout();
          }
          break;
        case "shout":
          if (cat) {
            cat.inhale = Math.max(0, 1 - t / 120);
            cat.roar =
              t < T.shout
                ? Math.min(1, t / 80)
                : Math.max(0, 1 - (t - T.shout) / T.settle);
          }
          if (t >= T.shout + T.settle) {
            if (cat) cat.roar = 0;
            enter("after");
          }
          break;
        case "after":
          if (cat) cat.charge = Math.max(0, cat.charge - dt * 1.4);
          if (t >= T.after && !blown?.running) scope.destroy();
          break;
      }
    }),
  );

  return { done, destroy: () => scope.destroy() };
}
