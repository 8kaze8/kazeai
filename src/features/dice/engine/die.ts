/**
 * The D20 renderer (os.js `KOS.die`): draws the projected icosahedron into a
 * canvas, idles with a slow wobble and rolls onto a given face in 900 ms
 * (cubic ease-out, random axis, 5π spin). Reduced motion lands instantly.
 * Frames come from the shared scheduler.
 */
import { createScope, type Engine } from "@/engine/lifecycle";
import { onFrame } from "@/engine/scheduler";
import { reducedMotion } from "@/engine/signals";
import { ctx2d } from "@/engine/canvas";
import {
  FACE_NUMBERS,
  faceOf,
  faceRotation,
  FRAMES,
  mm,
  mul,
  REST,
  rot,
  unit,
  VERTICES,
  type Mat3,
  type Vec3,
} from "./icosahedron";

export interface DieOptions {
  /** Face colour from light (0…1) and whether it is the winning face. */
  face?: (light: number, hot: boolean) => string;
  /** Edge colour. Default cyan. */
  line?: string;
  /** Edge width divisor (`W / thin`). Default 80. */
  thin?: number;
  /** Number colour. */
  num?: (hot: boolean) => string;
  /** Hide the numbers (ad-skinned moon). */
  hide?: () => boolean;
  /** Called after every draw (e.g. to paint a skin on top). */
  afterDraw?: (ctx: CanvasRenderingContext2D) => void;
  /** Random source for the spin axis. */
  rnd?: () => number;
}

export interface Die extends Engine {
  readonly busy: boolean;
  draw(R: Mat3, win?: number): void;
  /** Idle wobble at time t (seconds). t = 0 is the rest pose. */
  idle(t: number): void;
  /** Rolls onto `n` (1…20). Resolves with n when it lands. */
  roll(n: number): Promise<number>;
}

const DISPLAY_FONT = '44px "Jersey 10",monospace';

export function createDie(canvas: HTMLCanvasElement, o: DieOptions = {}): Die {
  const scope = createScope();
  const x = ctx2d(canvas);
  const rnd = o.rnd ?? Math.random;
  let busy = false;
  let shown: Mat3 = REST;
  let shownWin = -1;
  let stopRoll: (() => void) | null = null;

  const draw = (R: Mat3, win = -1) => {
    shown = R;
    shownWin = win;
    const W = canvas.width;
    const S = W * 0.47;
    const c = W / 2;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, W, W);
    const pt = (v: Vec3): [number, number] => {
      const r = mul(R, v);
      return [c + r[0] * S, c - r[1] * S];
    };
    FRAMES.forEach((q, i) => {
      const n = mul(R, q.n);
      if (n[2] <= 0.02) return;
      const l = Math.max(0, n[0] * -0.35 + n[1] * 0.5 + n[2] * 0.75);
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.beginPath();
      q.f.forEach((k, j) => {
        const p = pt(VERTICES[k] ?? [0, 0, 0]);
        if (j) x.lineTo(p[0], p[1]);
        else x.moveTo(p[0], p[1]);
      });
      x.closePath();
      const hot = win === i;
      x.fillStyle = o.face
        ? o.face(l, hot)
        : hot
          ? "#25f4f4"
          : `rgb(${(16 + l * 28) | 0},${(52 + l * 92) | 0},${(56 + l * 92) | 0})`;
      x.fill();
      x.strokeStyle = o.line ?? "#25f4f4";
      x.lineWidth = W / (o.thin ?? 80);
      x.lineJoin = "round";
      x.stroke();
      const m = mul(R, q.m);
      const r = mul(R, q.right);
      const u = mul(R, q.up);
      const k = S / 100;
      x.setTransform(
        r[0] * k,
        -r[1] * k,
        -u[0] * k,
        u[1] * k,
        c + m[0] * S,
        c - m[1] * S,
      );
      x.fillStyle = o.num ? o.num(hot) : hot ? "#062020" : "#e8f6f3";
      if (o.hide?.()) return;
      x.font = DISPLAY_FONT;
      x.textAlign = "center";
      x.textBaseline = "middle";
      const num = FACE_NUMBERS[i] ?? 0;
      x.fillText(num === 6 || num === 9 ? `${num}.` : String(num), 0, 2);
    });
    x.setTransform(1, 0, 0, 1, 0, 0);
    o.afterDraw?.(x);
  };

  draw(REST);
  // The numbers use Jersey 10: redraw once the font is in.
  const fonts = typeof document !== "undefined" ? document.fonts : undefined;
  fonts?.ready.then(() => {
    if (!scope.destroyed && !busy) draw(shown, shownWin);
  });

  return {
    get busy() {
      return busy;
    },
    draw,
    idle(t) {
      if (busy) return;
      draw(
        mm(
          rot([0, 1, 0], Math.sin(t * 0.23) * 0.5),
          mm(rot([1, 0, 0], Math.sin(t * 0.17) * 0.35), REST),
        ),
      );
    },
    roll(n) {
      if (busy) return Promise.resolve(20);
      busy = true;
      const i = faceOf(n);
      const T = faceRotation(i);
      return new Promise<number>((done) => {
        if (reducedMotion.get()) {
          draw(T, i);
          busy = false;
          done(n);
          return;
        }
        const ax = unit([rnd() - 0.5, rnd() - 0.2, rnd() * 0.4 - 0.2 + 0.01]);
        const t0 = performance.now();
        const D = 900;
        stopRoll = onFrame((_dt, t) => {
          const p = Math.max(0, Math.min(1, (t - t0) / D));
          const e = 1 - Math.pow(1 - p, 3);
          draw(mm(rot(ax, (1 - e) * Math.PI * 5), T), p === 1 ? i : -1);
          if (p >= 1) {
            stopRoll?.();
            stopRoll = null;
            busy = false;
            done(n);
          }
        });
      });
    },
    destroy() {
      stopRoll?.();
      stopRoll = null;
      scope.destroy();
    },
  };
}
