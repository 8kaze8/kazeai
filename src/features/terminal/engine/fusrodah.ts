/**
 * `fusrodah` (P-DEC-11): Alba's shout blasts the log clean. Every line
 * that can be seen flies off to the right, the lowest (nearest the
 * prompt) first, then the log is empty, exactly like `clear`. Driven by
 * the shared scheduler; reduced motion just clears.
 */
import { clamp } from "@/engine/math";
import { onFrame } from "@/engine/scheduler";
import type { TermCtx } from "./types";

/** Delay between two lines, ms. */
export const BLAST_STAGGER = 24;
/** How long one line flies, ms. */
export const BLAST_FLY = 420;
/** Lines that get the animation (older ones are far above, out of view). */
const MAX_LINES = 60;

/** When line `i` of `n` (0 = top) starts flying, ms (the bottom first). */
export function blastDelay(i: number, n: number): number {
  return (n - 1 - i) * BLAST_STAGGER;
}

export async function blastLog(ctx: TermCtx): Promise<void> {
  const { log } = ctx;
  const lines = [...log.children].slice(-MAX_LINES) as HTMLElement[];
  if (!ctx.deps.still() && lines.length) {
    const w = log.clientWidth || 400;
    const n = lines.length;
    const kick = lines.map(() => ({
      rot: (Math.random() * 2 - 1) * 9,
      lift: (Math.random() * 2 - 1) * 18,
      far: 1 + Math.random() * 0.4,
    }));
    log.classList.add("blasting");
    await new Promise<void>((done) => {
      let t = 0;
      const end = (n - 1) * BLAST_STAGGER + BLAST_FLY;
      const off = onFrame((dt) => {
        t += dt * 1000;
        lines.forEach((el, i) => {
          const k = clamp((t - blastDelay(i, n)) / BLAST_FLY, 0, 1);
          if (k <= 0) return;
          const e = k * k;
          const q = kick[i];
          if (!q) return;
          el.style.transform = `translate(${e * w * q.far}px,${e * q.lift}px) rotate(${e * q.rot}deg)`;
          el.style.opacity = String(1 - k);
        });
        if (t >= end || !log.isConnected) {
          off();
          done();
        }
      });
    });
    log.classList.remove("blasting");
  }
  log.replaceChildren();
}
