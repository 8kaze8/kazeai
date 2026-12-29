/**
 * The yarn beside a post. In the margin (`side`) the ball hangs from a
 * thread; between chapters (`gap`) it lies at the end of one. Nothing moves
 * on its own: reading redraws it once, a touch plays under a second and the
 * frame loop stops again. Alba is the desktop's own drawing (`still.ts`).
 */
import { cappedDpr, ctx2d } from "@/engine/canvas";
import { createScope, type Engine } from "@/engine/lifecycle";
import { onFrame } from "@/engine/scheduler";
import { reducedMotion } from "@/engine/signals";
import { renderAlbaStill } from "@/features/alba/engine/still";
import { drawYarnBall, YARN_THREAD } from "@/features/alba/engine/yarn";
import type { Reaction } from "../model/edgeYarn";

export interface EdgeYarnState {
  side: boolean;
  /** Thread out, 0…1. */
  out: number;
  reaction: Reaction;
}

export interface EdgeYarn extends Engine {
  set(s: EdgeYarnState): void;
  /** The newest reaction, once. */
  play(): void;
}

const R = 14;
const PLAY_S = 0.9;
const BACK_S = 0.6;
const clamp = (v: number, a: number, b: number) =>
  Math.min(Math.max(v, a), Math.max(a, b));

export function createEdgeYarn(
  canvas: HTMLCanvasElement,
  ball: HTMLButtonElement,
  first: EdgeYarnState,
): EdgeYarn {
  const scope = createScope();
  const g = ctx2d(canvas);
  let s = first;
  let W = 0;
  let H = 0;
  /** Offset from rest, turn, and how much of Alba shows. */
  let dx = 0;
  let dy = 0;
  let turn = 0;
  let peek = 0;
  let stop: (() => void) | null = null;
  let grab: { id: number; x: number; y: number; moved: boolean } | null = null;
  let dragged = false;

  const caught = () => s.reaction.kind === "caught";

  const cat = () => {
    const pose = caught() && !s.side ? "loaf" : "sit";
    const still = renderAlbaStill({ pose, scale: 1 });
    const k = Math.min(
      (s.side ? W : 72) / still.w,
      (s.side ? 84 : H) / still.h,
    );
    return { still, w: still.w * k, h: still.h * k };
  };

  const rest = () => {
    // Caught: at her front paws.
    if (caught()) return { x: W - R - 2, y: H - R - 2 };
    return s.side
      ? { x: W / 2, y: R + 26 + s.out * (H - 2 * R - 90) }
      : { x: R + 24 + s.out * (W - 2 * R - 104), y: H - R - 2 };
  };

  const draw = () => {
    if (!W || !H) return;
    const dpr = cappedDpr();
    const p = rest();
    const x = clamp(p.x + dx, R + 1, W - R - 1);
    const y = clamp(p.y + dy, R + 1, H - R - 1);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.imageSmoothingEnabled = false;

    g.strokeStyle = YARN_THREAD;
    g.lineWidth = 2;
    g.beginPath();
    if (s.side) {
      g.moveTo(W / 2, 0);
      g.quadraticCurveTo(W / 2 - dx * 0.6, y * 0.55, x, y);
    } else {
      g.moveTo(0, H - 2);
      g.quadraticCurveTo(x * 0.6, H - 2, x, y + R - 2);
    }
    g.stroke();

    const show = caught() ? 1 : peek;
    if (show > 0) {
      const c = cat();
      const left = s.side
        ? (W - c.w) / 2
        : W - c.w - (caught() ? 2 * R - 4 : 0);
      const { canvas: src, x: sx, y: sy, w, h } = c.still;
      g.drawImage(src, sx, sy, w, h, left, H - c.h * show, c.w, c.h);
    }
    drawYarnBall(g, x, y, turn, R);
  };

  const halt = () => {
    stop?.();
    stop = null;
  };

  /** Runs `step(0…1)` for `secs`, then rests. */
  const animate = (secs: number, step: (t: number) => void) => {
    halt();
    let t = 0;
    stop = onFrame((dt) => {
      t = Math.min(1, t + dt / secs);
      step(t);
      if (t >= 1) {
        dx = dy = peek = 0;
        halt();
      }
      draw();
    });
  };

  const play = () => {
    const r = s.reaction;
    if (reducedMotion.get()) {
      halt();
      turn += 0.8;
      peek = r.kind === "peek" && !peek ? r.peek : 0;
      draw();
      return;
    }
    const from = turn;
    animate(PLAY_S, (t) => {
      const fade = 1 - t;
      const sway = Math.sin(t * Math.PI * 4) * 9 * fade;
      const along = Math.sin(t * Math.PI);
      if (r.kind === "hop") {
        dy = -Math.abs(Math.sin(t * Math.PI * 3)) * 16 * fade;
      } else if (r.kind === "unwind") {
        turn = from + along * 4;
        if (s.side) dy = along * 34;
        else dx = along * 34;
      } else {
        dx = sway;
        if (r.kind !== "sway") turn = from + (1 - fade ** 3) * Math.PI * 2;
        if (r.kind === "peek") peek = Math.min(1, along * 1.6) * r.peek;
      }
    });
  };

  const release = () => {
    if (!grab) return;
    dragged = grab.moved;
    grab = null;
    ball.removeAttribute("data-held");
    if (!dragged) return;
    if (reducedMotion.get()) {
      dx = dy = 0;
      draw();
      return;
    }
    const x = dx;
    const y = dy;
    const a = turn;
    animate(BACK_S, (t) => {
      const k = Math.cos(t * Math.PI * 3) * (1 - t) ** 2;
      dx = x * k;
      dy = y * k;
      turn = a - (1 - (1 - t) ** 2) * ((x + y) / R);
    });
  };

  const size = () => {
    const dpr = cappedDpr();
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    place();
  };

  /** The button sits over the resting ball. */
  const place = () => {
    const p = rest();
    const half = ball.offsetWidth / 2;
    const x = clamp(p.x - half, 0, W - 2 * half);
    const y = clamp(p.y - half, 0, H - 2 * half);
    ball.style.transform = `translate(${x}px, ${y}px)`;
    draw();
  };

  scope.listen(ball, "pointerdown", (e) => {
    if (e.button) return;
    halt();
    dx = dy = peek = 0;
    dragged = false;
    grab = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    ball.setPointerCapture(e.pointerId);
    ball.setAttribute("data-held", "");
  });
  scope.listen(ball, "pointermove", (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    const mx = e.clientX - grab.x;
    const my = e.clientY - grab.y;
    if (!grab.moved && Math.hypot(mx, my) < 5) return;
    grab.moved = true;
    const p = rest();
    const x = clamp(p.x + mx, R + 1, W - R - 1) - p.x;
    const y = clamp(p.y + my, R + 1, H - R - 1) - p.y;
    // It winds up as it comes back along the thread, and unwinds going out.
    turn += (x - dx + (y - dy)) / R;
    dx = x;
    dy = y;
    draw();
  });
  scope.listen(ball, "pointerup", release);
  scope.listen(ball, "pointercancel", release);
  scope.listen(ball, "click", (e) => {
    // A click that ends a pull is not a tap; the keyboard's has detail 0.
    if (e.detail && dragged) return;
    play();
  });

  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  size();

  return {
    set(next) {
      const same =
        next.side === s.side &&
        next.out === s.out &&
        JSON.stringify(next.reaction) === JSON.stringify(s.reaction);
      if (same) return;
      s = next;
      place();
    },
    play,
    destroy() {
      halt();
      ro.disconnect();
      scope.destroy();
    },
  };
}
