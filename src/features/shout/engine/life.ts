/**
 * The Word Wall between shouts (P-DEC-11): now and then, when Alba is idle
 * on the Roof, she strolls over and sniffs the carvings; and each learned
 * word riles her up a little (ears back, tail puffed) before she calms
 * down again. Framework-free, on the shared scheduler; reduced motion
 * keeps her where she is.
 */
import { createScope, type Engine } from "@/engine/lifecycle";
import { onFrame } from "@/engine/scheduler";
import { reducedMotion } from "@/engine/signals";
import type { AlbaStage } from "@/features/alba/engine/stage";

export interface WallLifeOptions {
  stage(): AlbaStage | null;
  /** The wall's middle (page px), or null when the Roof is not in view. */
  wallX(): number | null;
  /** A shout is running: leave her alone. */
  busy(): boolean;
  /** How often she considers a visit, ms. */
  every?: number;
  /** The odds of a visit each time. */
  chance?: number;
  rnd?: () => number;
}

export interface WallLife extends Engine {
  /** Rile her up to `level` (0…1); she calms down after `ms`. */
  charge(level: number, ms?: number): void;
}

/** How long a visit may take before she forgets about it, ms. */
const VISIT_MS = 8000;
/** Seconds of sniffing at the wall. */
const SNIFF_S = 1.6;

export function createWallLife(o: WallLifeOptions): WallLife {
  const scope = createScope();
  const rnd = o.rnd ?? Math.random;

  /* the visit: a stroll to the wall, then a sniff */
  let visit: (() => void) | null = null;
  const endVisit = () => {
    visit?.();
    visit = null;
  };
  scope.add(endVisit);
  scope.interval(() => {
    const cat = o.stage()?.cat;
    const x = o.wallX();
    if (
      !cat ||
      x === null ||
      visit ||
      o.busy() ||
      reducedMotion.get() ||
      cat.script ||
      cat.stargaze > 0 ||
      (cat.state !== "sit" && cat.state !== "groom") ||
      cat.surf?.key !== "floor" ||
      rnd() >= (o.chance ?? 0.45)
    )
      return;
    const side = cat.x < x ? -1 : 1;
    const target = x + side * 26 * cat.U;
    if (!cat.walkTo(target)) return;
    let t = 0;
    visit = onFrame((dt) => {
      t += dt * 1000;
      if (cat.state === "walk" && t < VISIT_MS) return;
      if (
        !o.busy() &&
        !cat.script &&
        cat.state === "sit" &&
        Math.abs(cat.x - target) < 16 * cat.U
      ) {
        cat.dir = Math.sign(x - cat.x) || cat.dir;
        cat.sniff = SNIFF_S;
      }
      endVisit();
    });
  }, o.every ?? 11_000);

  /* riled up, then calm again (a frame callback only while she is) */
  let calming: (() => void) | null = null;
  const stopCalming = () => {
    calming?.();
    calming = null;
  };
  scope.add(stopCalming);

  return {
    charge(level, ms = 6000) {
      const cat = o.stage()?.cat;
      if (!cat) return;
      cat.charge = level;
      let wait = ms;
      stopCalming();
      calming = onFrame((dt) => {
        if (o.busy()) return;
        wait -= dt * 1000;
        if (wait > 0) return;
        cat.charge = Math.max(0, cat.charge - dt * 0.5);
        if (cat.charge <= 0) stopCalming();
      });
    },
    destroy: () => scope.destroy(),
  };
}
