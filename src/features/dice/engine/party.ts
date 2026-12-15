/**
 * Confetti (play.js `KOS.party`): pixel particles in the six accent
 * colours, gravity, 2.4 s, on a quarter-resolution canvas. Not under
 * reduced motion.
 */
import { createScope, type Engine } from "@/engine/lifecycle";
import { onFrame } from "@/engine/scheduler";
import { reducedMotion } from "@/engine/signals";
import { ctx2d } from "@/engine/canvas";

export const CONFETTI = [
  "#25f4f4",
  "#ffc061",
  "#bda0ff",
  "#ff7566",
  "#7ee6a1",
  "#e8f6f3",
] as const;

export function party(
  n = 150,
  host: HTMLElement = document.body,
  rnd: () => number = Math.random,
): Engine {
  const scope = createScope();
  if (reducedMotion.get()) return { destroy: () => scope.destroy() };
  const c = document.createElement("canvas");
  c.id = "party";
  c.setAttribute("aria-hidden", "true");
  const W = (c.width = Math.ceil(innerWidth / 4));
  const H = (c.height = Math.ceil(innerHeight / 4));
  const x = ctx2d(c);
  host.append(c);
  scope.add(() => c.remove());
  const p = Array.from({ length: n }, (_, i) => ({
    x: W / 2 + (rnd() - 0.5) * W * 0.3,
    y: H * 0.55,
    a: (rnd() - 0.5) * W * 1.5,
    b: -H * (0.6 + rnd() * 1.2),
    s: (1 + rnd() * 3) | 0,
    c: CONFETTI[i % 6] ?? "#25f4f4",
  }));
  let l = performance.now();
  let e = 0;
  scope.add(
    onFrame((_dt, t) => {
      const d = Math.min(0.04, (t - l) / 1000);
      l = t;
      e += d;
      x.clearRect(0, 0, W, H);
      p.forEach((q) => {
        q.b += H * 2.2 * d;
        q.a *= 0.985;
        q.x += q.a * d;
        q.y += q.b * d;
        x.fillStyle = q.c;
        x.fillRect(q.x | 0, q.y | 0, q.s, q.s);
      });
      if (e >= 2.4) scope.destroy();
    }),
  );
  return { destroy: () => scope.destroy() };
}
