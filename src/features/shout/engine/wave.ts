/**
 * The shout's pixel shockwave (P-DEC-11): three dithered arcs and a few
 * speed lines leave Alba's mouth in a 110° cone and sweep the screen in
 * ~0.9 s. One fixed canvas at 4 CSS px per pixel (the sky's grain, far
 * under the DPR 2 budget), redrawn into one ImageData per frame on the
 * shared scheduler. It removes itself when done or destroyed. The caller
 * skips it under reduced motion.
 */
import { createScope, type Engine } from "@/engine/lifecycle";
import { onFrame } from "@/engine/scheduler";
import { viewport } from "@/engine/signals";
import { bayer, clamp, easeOutCubic, hexToRgb, packRgba } from "@/engine/math";
import { ctx2d } from "@/engine/canvas";

/** CSS px per wave pixel. */
export const WAVE_PX = 4;
/** How long the wave lasts, ms. */
export const WAVE_MS = 1100;
/** Half the cone's opening, radians (55°). */
export const WAVE_HALF_ANGLE = (55 * Math.PI) / 180;

const RINGS = [
  { delay: 0, color: packRgba(hexToRgb("#e8f6f3")), width: 3 },
  { delay: 0.1, color: packRgba(hexToRgb("#25f4f4")), width: 2 },
  { delay: 0.2, color: packRgba(hexToRgb("#8ff0e6")), width: 2 },
] as const;
/** The pushed air behind the front ring: how deep (wave px), how dense. */
const BAND = { depth: 16, alpha: 0.3 };

/**
 * Ring `i`'s radius (wave px) and strength (0…1) at progress `t` (0…1) for
 * a screen whose far corner is `reach` away. Before its start a ring has
 * no strength; it fades as it travels.
 */
export function ring(
  t: number,
  delay: number,
  reach: number,
): { r: number; a: number } {
  const k = clamp((t - delay) / (1 - delay), 0, 1);
  if (k <= 0) return { r: 0, a: 0 };
  return { r: easeOutCubic(k) * reach, a: 1 - k * k * k };
}

export interface WaveOptions {
  /** Origin (Alba's mouth), page px. */
  x: number;
  y: number;
  /** Travel direction: +1 right, −1 left. */
  dir: number;
  /** Aim (radians, 0 = right, y down); overrides `dir` (the Roof sign). */
  angle?: number;
  rnd?: () => number;
}

/**
 * How far the wave travels from (x, y) on a `vw` × `vh` screen, CSS px:
 * to the far corner and a little beyond.
 */
export function waveReach(x: number, y: number, vw: number, vh: number) {
  return Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y)) + 8 * WAVE_PX;
}

export interface Wave extends Engine {
  /** Resolves when the wave has left the screen (or was destroyed). */
  readonly done: Promise<void>;
}

export function createWave(host: HTMLElement, o: WaveOptions): Wave {
  const scope = createScope();
  const rnd = o.rnd ?? Math.random;
  const { w: vw, h: vh } = viewport.get();
  const W = Math.max(1, Math.ceil(vw / WAVE_PX));
  const H = Math.max(1, Math.ceil(vh / WAVE_PX));
  const canvas = document.createElement("canvas");
  canvas.className = "shout-wave";
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = W;
  canvas.height = H;
  host.append(canvas);
  scope.add(() => canvas.remove());
  const g = ctx2d(canvas);
  const img = g.createImageData(W, H);
  const px = new Uint32Array(img.data.buffer);

  const ox = o.x / WAVE_PX;
  const oy = o.y / WAVE_PX;
  const base = o.angle ?? (o.dir < 0 ? Math.PI : 0);
  const reach = waveReach(o.x, o.y, vw, vh) / WAVE_PX;
  /* speed lines: an angle, a head start and a length each */
  const streaks = Array.from({ length: 14 }, () => ({
    a: base + (rnd() * 2 - 1) * WAVE_HALF_ANGLE * 0.9,
    d: rnd() * 0.25,
    len: 6 + rnd() * 14,
  }));
  const white = packRgba(hexToRgb("#e8f6f3"));

  const plot = (x: number, y: number, c: number, a: number) => {
    const X = x | 0;
    const Y = y | 0;
    if (X < 0 || Y < 0 || X >= W || Y >= H) return;
    if (a <= bayer(X, Y)) return;
    px[Y * W + X] = c;
  };

  const draw = (t: number) => {
    px.fill(0);
    /* the mouth's flash */
    if (t < 0.18) {
      const r = 2 + t * 30;
      const a = 1 - t / 0.18;
      for (let y = -r; y <= r; y++)
        for (let x = -r; x <= r; x++)
          if (x * x + y * y <= r * r) plot(ox + x, oy + y, white, a);
    }
    RINGS.forEach((R, i) => {
      const { r, a } = ring(t, R.delay, reach);
      if (a <= 0 || r < 1) return;
      const step = 0.8 / r;
      const band = i === 0 ? Math.min(BAND.depth, r - 2) : 0;
      for (let q = -WAVE_HALF_ANGLE; q <= WAVE_HALF_ANGLE; q += step) {
        // the cone's edges are softer than its middle
        const edge = 1 - Math.pow(Math.abs(q) / WAVE_HALF_ANGLE, 3);
        const c = Math.cos(base + q);
        const s = Math.sin(base + q);
        for (let k = 0; k < R.width; k++)
          plot(ox + c * (r - k), oy + s * (r - k), R.color, a * edge);
        for (let k = R.width; k < band; k++) {
          const d = r - k;
          plot(
            ox + c * d,
            oy + s * d,
            R.color,
            BAND.alpha * a * edge * (1 - k / band),
          );
        }
      }
    });
    for (const l of streaks) {
      const k = clamp((t - l.d) / 0.7, 0, 1);
      if (k <= 0 || k >= 1) continue;
      const head = easeOutCubic(k) * reach;
      const c = Math.cos(l.a);
      const s = Math.sin(l.a);
      for (let i = 0; i < l.len; i++) {
        const d = head - i;
        if (d < 4) break;
        plot(ox + c * d, oy + s * d, white, (1 - k) * (1 - i / l.len));
      }
    }
    g.putImageData(img, 0, 0);
  };

  let finish: () => void = () => {};
  const done = new Promise<void>((r) => (finish = r));
  scope.add(() => finish());
  let elapsed = 0;
  draw(0);
  scope.add(
    onFrame((dt) => {
      elapsed += dt * 1000;
      const t = elapsed / WAVE_MS;
      if (t >= 1) {
        scope.destroy();
        return;
      }
      draw(t);
    }),
  );

  return { done, destroy: () => scope.destroy() };
}
