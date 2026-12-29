/**
 * The yarn thread: a 30-segment verlet rope pinned to the ball (alba.js
 * `ballStep`, second half). Pure, so it can be tested.
 */
import { lerp } from "@/engine/math";

export interface RopeNode {
  x: number;
  y: number;
  px: number;
  py: number;
}

/** A circle the thread drapes over (a letter's top, radius 30). */
export interface Drape {
  cx: number;
  cy: number;
}

export const ROPE_LINK = 10;
export const ROPE_ITERATIONS = 8;

export function makeRope(x: number, y: number, n = 30): RopeNode[] {
  return Array.from({ length: n }, (_, i) => ({
    x: x - i * 4,
    y,
    px: x - i * 4,
    py: y,
  }));
}

/**
 * One step: verlet integration with 0.97 damping and gravity, then 8
 * constraint passes (node 0 pinned below the ball, links of 10 px, the floor
 * with friction, drapes).
 */
export function stepRope(
  rope: RopeNode[],
  ballX: number,
  ballY: number,
  radius: number,
  dt: number,
  floorY: number,
  drapes: readonly Drape[] = [],
): void {
  const fl = floorY - 2;
  rope.forEach((r, i) => {
    if (!i) return;
    const vx = (r.x - r.px) * 0.97;
    const vy = (r.y - r.py) * 0.97;
    r.px = r.x;
    r.py = r.y;
    r.x += vx;
    r.y += vy + 1500 * dt * dt;
  });
  for (let k = 0; k < ROPE_ITERATIONS; k++) {
    const r0 = rope[0];
    if (r0) {
      r0.x = ballX;
      r0.y = ballY + radius * 0.6;
    }
    for (let i = 1; i < rope.length; i++) {
      const a = rope[i - 1];
      const b = rope[i];
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const m = (d - ROPE_LINK) / d;
      if (i === 1) {
        b.x -= dx * m;
        b.y -= dy * m;
      } else {
        a.x += dx * m * 0.5;
        a.y += dy * m * 0.5;
        b.x -= dx * m * 0.5;
        b.y -= dy * m * 0.5;
      }
    }
    for (let i = 1; i < rope.length; i++) {
      const b = rope[i];
      if (!b) continue;
      if (b.y > fl) {
        b.y = fl;
        b.px = lerp(b.px, b.x, 0.4);
      }
      /* the thread drapes over icons */
      for (const q of drapes) {
        const dx = b.x - q.cx;
        const dy = b.y - q.cy;
        const d = Math.hypot(dx, dy);
        if (d < 30 && d > 0) {
          b.x = q.cx + (dx / d) * 30;
          b.y = q.cy + (dy / d) * 30;
        }
      }
    }
  }
}

export const YARN_THREAD = "#bda0ff";

/** The ball of yarn, turned by `a`. The strands are drawn for a radius of 20. */
export function drawYarnBall(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  a: number,
  radius: number,
): void {
  const R = 20;
  g.save();
  g.translate(x, y);
  g.scale(radius / R, radius / R);
  g.rotate(a);
  g.fillStyle = "#05090a";
  g.beginPath();
  g.arc(0, 0, R + 2, 0, 7);
  g.fill();
  g.fillStyle = YARN_THREAD;
  g.beginPath();
  g.arc(0, 0, R, 0, 7);
  g.fill();
  g.clip();
  g.strokeStyle = "#6f4fc0";
  g.lineWidth = 3;
  for (let i = -2; i < 3; i++) {
    g.beginPath();
    g.arc(i * 9 - 30, 0, 30, -0.8, 0.8);
    g.stroke();
  }
  g.strokeStyle = "#e4d8ff";
  for (let i = -1; i < 2; i++) {
    g.beginPath();
    g.arc(0, i * 10 + 26, 26, -2.3, -0.8);
    g.stroke();
  }
  g.restore();
}
