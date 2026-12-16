/**
 * Alba remembers (P-DEC-14): now and then, when she is idle on the Roof
 * and nobody is playing with her, she walks to a spot near Casper's stars
 * (`gazeSpot`: not in front of the Word Wall), turns to them and sits
 * looking up for a few seconds. Framework-free, on
 * the shared scheduler; the stars are measured only when a visit starts,
 * never per frame. Reduced motion keeps her where she is.
 */
import { createScope, type Engine } from "@/engine/lifecycle";
import { onFrame } from "@/engine/scheduler";
import { reducedMotion } from "@/engine/signals";
import type { AlbaStage } from "@/features/alba/engine/stage";
import { gazeSpot, type Span } from "../model/stars";

export interface StarBox extends Span {
  bottom: number;
  /** The stars' middle (page px): where she looks. */
  x: number;
  y: number;
}

export interface StargazeOptions {
  stage(): AlbaStage | null;
  /** The stars' box (page px), or null when the Roof is not in view. */
  stars(): StarBox | null;
  /** The Word Wall's span (page px): she does not sit in front of it. */
  wall?(): Span | null;
  /** How often she considers it, ms. */
  every?: number;
  /** The odds each time. */
  chance?: number;
  rnd?: () => number;
}

/** How long she looks up, s. */
export const GAZE_S = 5;
/** How long the walk over may take before she forgets about it, ms. */
const WALK_MS = 9000;

export function createStargaze(o: StargazeOptions): Engine {
  const scope = createScope();
  const rnd = o.rnd ?? Math.random;
  let walk: (() => void) | null = null;
  const endWalk = () => {
    walk?.();
    walk = null;
  };
  scope.add(endWalk);
  scope.interval(() => {
    const cat = o.stage()?.cat;
    const box = o.stars();
    if (
      !cat ||
      !box ||
      walk ||
      reducedMotion.get() ||
      cat.script ||
      cat.playing ||
      cat.sniff > 0 ||
      cat.stargaze > 0 ||
      (cat.state !== "sit" && cat.state !== "groom") ||
      cat.surf?.key !== "floor" ||
      rnd() >= (o.chance ?? 0.35)
    )
      return;
    const spot = gazeSpot(box, cat, innerWidth, o.wall?.() ?? null);
    if (!cat.walkTo(spot, 48)) return;
    let t = 0;
    walk = onFrame((dt) => {
      t += dt * 1000;
      if (cat.state === "walk" && t < WALK_MS) return;
      if (
        !cat.script &&
        !cat.playing &&
        cat.state === "sit" &&
        Math.abs(cat.x - spot) < 24 * cat.U
      ) {
        cat.dir = Math.sign(box.x - cat.x) || cat.dir;
        cat.gaze = { x: box.x, y: box.y };
        cat.stargaze = GAZE_S;
        cat.go("sit", GAZE_S + 0.6);
      }
      endWalk();
    });
  }, o.every ?? 17_000);
  return { destroy: () => scope.destroy() };
}
