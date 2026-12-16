/**
 * Dithered night wallpaper (sky.js `KOS.sky`). Painted once per level with
 * a 4×4 Bayer matrix; afterwards only the stars, the shooting star and the
 * water move (~11 fps). Level changes dissolve through the same dither in
 * ~900 ms. Reduced motion (live): one static frame, instant level swaps.
 */
import { createScope, type Engine } from "@/engine/lifecycle";
import { onFrame } from "@/engine/scheduler";
import { reducedMotion } from "@/engine/signals";
import { BAYER4, hexToRgb, type RGB } from "@/engine/math";
import { ctx2d, makeCanvas } from "@/engine/canvas";

export interface SkyOptions {
  /** CSS px per sky pixel. Default 4. */
  px?: number;
  /** Initial level 0…5. Default 5. */
  level?: number;
  /** false: no painted moon disc (B: the moon is the DOM D20). */
  moon?: boolean;
  moonX?: number;
  moonUp?: number;
  /** Horizon as a fraction of the height. Default .74. */
  horizon?: number;
  /** Stars avoid this box (the hero text), read on resize only. */
  clear?: () => DOMRect | null;
  rnd?: () => number;
}

export interface Sky extends Engine {
  readonly level: number;
  setLevel(n: number): void;
  /** Project a picture onto the painted moon (null clears). */
  project(
    src: (CanvasImageSource & { width: number; height: number }) | null,
  ): void;
  /** Re-measure and repaint (also automatic on resize). */
  size(): void;
  /**
   * Alba's shout (P-DEC-11): the stars ahead of (x, y) (page px) are blown
   * along `dir` and drift back. No-op under reduced motion.
   */
  push(x: number, y: number, dir: number): void;
}

const B = BAYER4;
const noise = (x: number, s: number) =>
  Math.sin(x * 0.021 + s) * 0.5 +
  Math.sin(x * 0.053 + s * 2.3) * 0.28 +
  Math.sin(x * 0.13 + s * 4.1) * 0.12;

/** Sky palette (`C` in sky.js). */
export const SKY_COLORS = {
  n0: "#0d1c1c",
  n1: "#102222",
  n2: "#173232",
  m0: "#1b4a48",
  m1: "#2f8c88",
  m2: "#8ff0e6",
  h1: "#122b2a",
  h2: "#0c1b1b",
  w: "#0f2424",
  am: "#ffc061",
  li: "#bda0ff",
  co: "#ff7566",
  cy: "#25f4f4",
} as const;

type Key = keyof typeof SKY_COLORS;
const c = Object.fromEntries(
  Object.entries(SKY_COLORS).map(([k, v]) => [k, hexToRgb(v)]),
) as Record<Key, RGB>;

interface Star {
  x: number;
  y: number;
  p: number;
  s: number;
  /** Shout offset (sky px), springing back to 0. */
  ox?: number;
  oy?: number;
}

/** How long the stars take to drift back after a shout, ms. */
const GUST_MS = 1800;

export function createSky(
  canvas: HTMLCanvasElement,
  opt: SkyOptions = {},
): Sky {
  const scope = createScope();
  const x = ctx2d(canvas);
  const PX = opt.px ?? 4;
  const rnd = opt.rnd ?? Math.random;
  let W = 1;
  let H = 1;
  let hz = 1;
  let mx = 0;
  let my = 0;
  let mr = 1;
  let cur: ImageData | null = null;
  let old: ImageData | null = null;
  let proj: ImageData | null = null;
  let level = opt.level ?? 5;
  let fade = 1;
  let stars: Star[] = [];

  const paint = (lv: number): ImageData => {
    const im = x.createImageData(W, H);
    const d = im.data;
    const set = (i: number, q: RGB) => {
      d[i] = q[0];
      d[i + 1] = q[1];
      d[i + 2] = q[2];
      d[i + 3] = 255;
    };
    for (let y = 0; y < H; y++)
      for (let X = 0; X < W; X++) {
        const i = (y * W + X) * 4;
        const b = B[(y & 3) * 4 + (X & 3)] ?? 0;
        let q = y < hz ? ((y / hz) * 0.9 > b ? c.n1 : c.n0) : c.w;
        const dx = X - mx;
        const dy = y - my;
        const r = Math.hypot(dx, dy);
        if (y < hz) {
          if (opt.moon === false && r < mr) q = lv > 0 && 0.4 > b ? c.n2 : q;
          else if (r < mr && proj) {
            const u = ((dx / mr) * 0.5) / 0.64 + 0.5;
            const v = ((dy / mr + 0.2) * 0.5) / 0.64 + 0.5;
            if (u >= 0 && v >= 0 && u < 1 && v < 1) {
              const j =
                (((v * proj.height) | 0) * proj.width +
                  ((u * proj.width) | 0)) *
                4;
              const pd = proj.data;
              const l =
                ((pd[j] ?? 0) * 0.3 +
                  (pd[j + 1] ?? 0) * 0.59 +
                  (pd[j + 2] ?? 0) * 0.11) /
                255;
              q = l > b * 0.55 + 0.42 ? c.m2 : l > b * 0.5 + 0.1 ? c.m1 : c.m0;
            } else q = c.m0;
          } else if (r < mr) {
            const s = 0.5 + ((-dx * 0.5 - dy * 0.75) / mr) * 0.5;
            const cr =
              Math.hypot(dx - mr * 0.28, dy + mr * 0.2) < mr * 0.17 ||
              Math.hypot(dx + mr * 0.3, dy - mr * 0.28) < mr * 0.11 ||
              Math.hypot(dx + mr * 0.05, dy + mr * 0.5) < mr * 0.08;
            const v = Math.max(0, Math.min(1, s - (cr ? 0.32 : 0)));
            q =
              lv < 1
                ? r > mr - 1.5
                  ? c.m1
                  : c.n2
                : v > b * 0.9 + 0.28
                  ? c.m2
                  : v > b * 0.6
                    ? c.m1
                    : c.m0;
          } else if (lv > 0 && r < mr * 1.7 && (1.7 - r / mr) * 0.75 > b)
            q = c.n2;
          const a1 = hz - H * 0.1 - noise(X * (400 / W), 2) * H * 0.09;
          const a2 = hz - H * 0.035 - noise(X * (400 / W), 7) * H * 0.045;
          if (y > a1) q = lv > 1 && (y - a1) % 6 < 1 ? c.n2 : c.h1;
          if (y > a2) q = c.h2;
        } else {
          const k = (y - hz) / (H - hz);
          const near = Math.abs(dx) < mr * (0.55 + k * 0.7);
          if (near && lv > 0 && (1 - k * 0.75) * 0.62 > b && (y - hz) % 3 < 2)
            q = c.m1;
          else if (b < 0.07) q = c.n2;
        }
        set(i, q);
      }
    /* lanterns on the hills: the world has people in it now */
    if (lv > 2)
      for (let n = 0; n < (lv > 3 ? 26 : 12); n++) {
        const X = (n * 97 + 31) % W;
        const a = hz - H * 0.035 - noise(X * (400 / W), 7) * H * 0.045;
        const y = Math.min(hz - 2, a + 2 + (n % 4) * 2) | 0;
        for (const [p, o] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ] as const) {
          const i = ((y + o) * W + X + p) * 4;
          if (i < d.length) set(i, n % 5 ? c.am : c.co);
        }
      }
    return im;
  };

  const draw = (t: number) => {
    if (!cur) return;
    if (old && fade < 1) {
      const m = x.createImageData(W, H);
      const a = new Uint32Array(m.data.buffer);
      const o = new Uint32Array(old.data.buffer);
      const n = new Uint32Array(cur.data.buffer);
      for (let i = 0; i < a.length; i++) {
        const X = i % W;
        const y = (i / W) | 0;
        a[i] = (fade > (B[(y & 3) * 4 + (X & 3)] ?? 0) ? n[i] : o[i]) ?? 0;
      }
      x.putImageData(m, 0, 0);
    } else x.putImageData(cur, 0, 0);
    const k = level < 1 ? 0.3 : 1;
    // a shout's offsets: out fast, back slowly
    const u = gust > 0 ? 1 - gust / GUST_MS : 1;
    const g = gust > 0 ? (u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85) : 0;
    stars.forEach((s, i) => {
      if (i / stars.length > k) return;
      const v = Math.sin(t * s.s + s.p);
      if (v > -0.3) {
        x.fillStyle = v > 0.75 ? SKY_COLORS.m2 : SKY_COLORS.m1;
        x.fillRect(
          (s.x + (s.ox ?? 0) * g) | 0,
          (s.y + (s.oy ?? 0) * g) | 0,
          1,
          1,
        );
      }
    });
    if (level >= 5) {
      const p = (t * 0.22) % 1.7;
      if (p < 0.18)
        for (let i = 0; i < 7; i++) {
          x.globalAlpha = 1 - i / 7;
          x.fillStyle = SKY_COLORS.m2;
          x.fillRect(
            (W * (0.95 - p * 2.6) + i * 2) | 0,
            (H * (0.06 + p * 1.1) - i) | 0,
            1,
            1,
          );
        }
      x.globalAlpha = 1;
    }
    if (level > 0 && opt.moon !== false)
      for (let i = 0; i < 14; i++) {
        const y = (hz + 2 + i * ((H - hz) / 14)) | 0;
        const w =
          mr * (0.5 + i * 0.06) * (0.5 + 0.5 * Math.sin(t * 0.9 + i * 1.9));
        const o = Math.sin(t * 0.6 + i * 2.7) * mr * 0.35;
        x.fillStyle = SKY_COLORS.m2;
        x.globalAlpha = 0.5;
        x.fillRect((mx + o - w / 2) | 0, y, w, 1);
        x.globalAlpha = 1;
      }
  };

  const size = () => {
    W = canvas.width = Math.ceil(canvas.clientWidth / PX) || 1;
    H = canvas.height = Math.ceil(canvas.clientHeight / PX) || 1;
    hz = Math.round(H * (opt.horizon ?? 0.74));
    mr = Math.min(H * 0.27, W < H ? W * 0.25 : W * 0.3);
    mx = W * (W < H ? 0.68 : (opt.moonX ?? 0.7));
    my = hz - H * (W < H ? (opt.moonUp ?? 0.1) : 0.26);
    const clear = opt.clear?.() ?? null;
    const top = canvas.offsetTop;
    stars = Array.from({ length: Math.round((W * H) / 420) }, () => ({
      x: (rnd() * W) | 0,
      y: (rnd() * hz * 0.8) | 0,
      p: rnd() * 9,
      s: 0.4 + rnd() * 1.6,
    })).filter((s) => {
      if (Math.hypot(s.x - mx, s.y - my) < mr * 1.15) return false;
      const r = clear;
      return (
        !r ||
        s.x * PX < r.left - 8 ||
        s.x * PX > r.right + 8 ||
        s.y * PX + top < r.top - 8 ||
        s.y * PX + top > r.bottom + 8
      );
    });
    cur = paint(level);
    old = null;
    fade = 1;
    draw(0);
  };

  let last = 0;
  /** ms of the current gust left (0: none). */
  let gust = 0;
  let stop: (() => void) | null = null;
  const start = () => {
    if (stop) return;
    last = performance.now();
    stop = onFrame(
      (_dt, t) => {
        if (gust > 0) gust = Math.max(0, gust - (t - last));
        if (t - last > 90 || fade < 1 || gust > 0) {
          if (fade < 1) fade = Math.min(1, fade + (t - last) / 900);
          last = t;
          draw(t / 1000);
        }
      },
      { element: canvas },
    );
  };
  const halt = () => {
    stop?.();
    stop = null;
  };
  const onStill = (still: boolean) => {
    if (still) {
      halt();
      old = null;
      fade = 1;
      draw(0);
    } else start();
  };

  size();
  if (typeof ResizeObserver !== "undefined") {
    let w0 = canvas.clientWidth;
    let h0 = canvas.clientHeight;
    const ro = new ResizeObserver(() => {
      if (canvas.clientWidth === w0 && canvas.clientHeight === h0) return;
      w0 = canvas.clientWidth;
      h0 = canvas.clientHeight;
      size();
    });
    ro.observe(canvas);
    scope.add(() => ro.disconnect());
  } else scope.listen(window, "resize", size);
  onStill(reducedMotion.get());
  scope.add(reducedMotion.subscribe(onStill));
  scope.add(halt);

  return {
    get level() {
      return level;
    },
    setLevel(n) {
      if (n === level) return;
      old = cur;
      level = n;
      cur = paint(n);
      if (reducedMotion.get()) {
        old = null;
        draw(0);
      } else fade = 0;
    },
    project(src) {
      if (!src) proj = null;
      else {
        const k = makeCanvas(120, 120);
        const g = ctx2d(k);
        const s = Math.min(src.width, src.height);
        g.drawImage(
          src,
          (src.width - s) / 2,
          (src.height - s) / 2,
          s,
          s,
          0,
          0,
          120,
          120,
        );
        proj = g.getImageData(0, 0, 120, 120);
      }
      old = cur;
      cur = paint(level);
      if (reducedMotion.get()) {
        old = null;
        draw(0);
      } else fade = 0;
    },
    size,
    push(px, py, dir) {
      if (reducedMotion.get()) return;
      const top = canvas.getBoundingClientRect().top;
      const sx = px / PX;
      const sy = (py - top) / PX;
      for (const s of stars) {
        const dx = s.x - sx;
        // only what is in front of her
        if (dx * dir < -4) {
          s.ox = s.oy = 0;
          continue;
        }
        const d = Math.hypot(dx, s.y - sy) || 1;
        const f = Math.max(0, 1 - d / (W * 0.9));
        s.ox = dir * (6 + 26 * f);
        s.oy = ((s.y - sy) / d) * 10 * f;
      }
      gust = GUST_MS;
    },
    destroy: () => scope.destroy(),
  };
}
