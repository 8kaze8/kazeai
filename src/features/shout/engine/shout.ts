/**
 * Alba's shout (P-DEC-11), framework-free: she trots in front of the Word
 * Wall, draws breath, says FUS RO DAH in a speech bubble and the pixel
 * wave leaves her mouth (the `shout` bus event lets the sky, the moon and
 * the floors react; the toys are flung here). Then she sits down and licks
 * a paw as if nothing happened. Every step runs on the shared scheduler;
 * `destroy()` puts her back to normal and removes what it added.
 *
 * Reduced motion: no walk, no breath, no wave, no shake. A brief flash,
 * the bubble (still) and the event, so the loot still arrives.
 */
import { createScope, type Engine } from "@/engine/lifecycle";
import { onFrame } from "@/engine/scheduler";
import { viewport } from "@/engine/signals";
import { clamp, easeOutCubic } from "@/engine/math";
import type { AlbaStage } from "@/features/alba/engine/stage";
import type { AppBus, ShoutSource } from "@/features/os/model/bus";
import { createWave } from "./wave";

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

  const shout = () => {
    const m = mouth();
    const d = dir();
    bubble();
    o.onShout();
    o.bus.emit("shout", { x: m.x, y: m.y, dir: d, source: o.source });
    if (o.still) return;
    o.stage?.blast(m.x, m.y, d);
    scope.own(createWave(o.host, { x: m.x, y: m.y, dir: d }));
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
          if (t >= T.after) scope.destroy();
          break;
      }
    }),
  );

  return { done, destroy: () => scope.destroy() };
}
