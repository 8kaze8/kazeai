/**
 * The paper pile beside the AI slop post: 16 pages, a bin, and the physics
 * between them. Pure (no DOM), in css px and seconds, y down. The engine
 * (`engine/paperToss.ts`) draws it and hands it the reader's throws.
 */
import { clamp, lerp } from "@/engine/math";

/** Posts with the pile, by key. The pages are the 16 the post tells about. */
export const PAPER_POSTS: ReadonlySet<string> = new Set([
  "ai-slop-where-i-draw-the-line",
]);
export const PAGES = 16;

export interface Bin {
  /** Centre, rim and foot. */
  x: number;
  top: number;
  bottom: number;
  /** Half widths at the rim and at the foot. */
  rim: number;
  foot: number;
}

export interface World {
  /** Walls and floor; there is no ceiling. */
  left: number;
  right: number;
  floor: number;
  /** Radius of a crumpled page. */
  r: number;
  g: number;
  bin: Bin;
}

export interface Page {
  id: number;
  /** `back`: on its way to the pile, moved by the engine, as `held` is. */
  at: "pile" | "held" | "loose" | "back";
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Turn (rad) and its speed. */
  a: number;
  va: number;
  /** 0 a flat sheet … 1 a ball. */
  crumple: number;
  /** Flattened by the last knock, 0…0.35. */
  squash: number;
  /** Collision radius now: pages in the bin press together. */
  r: number;
  /** Leaves the bin: touches nothing until it is above the rim. */
  ghost: boolean;
  asleep: boolean;
  /** For falling asleep: where it was, and for how long about there. */
  px: number;
  py: number;
  still: number;
}

export const STEP = 1 / 300;
const AIR = 0.9;
/** A flat sheet sails; a ball flies. */
const AIR_FLAT = 4;
const BOUNCE = 0.42;
const PRESSED = 0.55;
const SLEEP_S = 0.18;

export const maxSpeed = (w: World) => w.r * 150;

export function newPage(id: number, w: World): Page {
  return {
    id,
    at: "pile",
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    a: 0,
    va: 0,
    crumple: 0,
    squash: 0,
    r: w.r,
    ghost: false,
    asleep: true,
    px: 0,
    py: 0,
    still: 0,
  };
}

export function inBin(p: Page, { bin }: World): boolean {
  return (
    p.at === "loose" &&
    !p.ghost &&
    Math.abs(p.x - bin.x) < bin.rim &&
    p.y > bin.top - p.r * 0.6 &&
    p.y < bin.bottom
  );
}

export function wake(p: Page) {
  p.asleep = false;
  p.still = 0;
}

/** Let go with this speed. A throw that nearly fits is helped a little. */
export function release(p: Page, w: World, vx: number, vy: number) {
  const top = maxSpeed(w);
  const k = Math.min(1, top / Math.max(1, Math.hypot(vx, vy)));
  p.at = "loose";
  p.vx = vx * k;
  p.vy = vy * k;
  p.va = clamp((p.vx / w.r) * 0.7, -22, 22);
  p.ghost = false;
  wake(p);
  if (Math.hypot(p.vx, p.vy) < 140) return;
  const drop = p.vy ** 2 + 2 * w.g * (w.bin.top - p.y);
  if (drop <= 0) return;
  const t = (-p.vy + Math.sqrt(drop)) / w.g;
  const off = w.bin.x - (p.x + p.vx * t);
  if (t > 0.15 && Math.abs(off) < w.bin.rim * 2) p.vx += (off / t) * 0.45;
}

/** The speed that takes a page from where it is to (x, y) in `t` seconds. */
export function aim(p: Page, w: World, x: number, y: number, t: number) {
  const f = (1 - Math.exp(-AIR * t)) / AIR;
  const fall = w.g / AIR;
  return { vx: (x - p.x) / f, vy: (y - p.y - fall * t) / f + fall };
}

/** A tap or a key throws for you. `luck` is −1…1; the ends miss. */
export function toss(p: Page, w: World, luck: number) {
  const { bin } = w;
  const far = Math.abs(bin.x - p.x);
  const v = aim(p, w, bin.x + luck * bin.rim * 1.3, bin.top, 0.52 + far / 1300);
  p.at = "loose";
  p.vx = v.vx;
  p.vy = v.vy;
  p.va = clamp(v.vx / w.r, -16, 16);
  p.ghost = false;
  wake(p);
}

/** The top page of the bin jumps out, to the side `dir`. */
export function hopOut(p: Page, w: World, dir: 1 | -1) {
  const t = 0.66;
  const v = aim(p, w, w.bin.x + dir * (w.bin.rim + w.r * 2.6), w.floor, t);
  p.vx = v.vx * 0.9;
  p.vy = Math.min(
    v.vy,
    -Math.sqrt(2 * w.g * (p.y - w.bin.top + w.r * 3)) * 1.05,
  );
  p.va = dir * 9;
  p.ghost = true;
  wake(p);
}

function knock(p: Page, speed: number) {
  if (speed > 90) p.squash = Math.max(p.squash, Math.min(0.35, speed / 1900));
}

/** Page against one side of the bin; returns the speed of the knock. */
function side(p: Page, bin: Bin, s: 1 | -1): number {
  const x1 = bin.x + s * bin.rim;
  const dx = s * (bin.foot - bin.rim);
  const dy = bin.bottom - bin.top;
  const t = clamp(
    ((p.x - x1) * dx + (p.y - bin.top) * dy) / (dx * dx + dy * dy),
    0,
    1,
  );
  const nx = p.x - (x1 + dx * t);
  const ny = p.y - (bin.top + dy * t);
  const d = Math.hypot(nx, ny);
  if (d >= p.r || d === 0) return 0;
  p.x += (nx / d) * (p.r - d);
  p.y += (ny / d) * (p.r - d);
  const vn = (p.vx * nx + p.vy * ny) / d;
  if (vn >= 0) return 0;
  p.vx -= ((1 + BOUNCE) * vn * nx) / d;
  p.vy -= ((1 + BOUNCE) * vn * ny) / d;
  p.va += (((nx * p.vy - ny * p.vx) / d) * 0.25) / p.r;
  return -vn;
}

function pair(a: Page, b: Page) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const min = a.r + b.r;
  if (Math.abs(dx) >= min || Math.abs(dy) >= min) return;
  const d = Math.hypot(dx, dy) || 0.01;
  if (d >= min) return;
  const nx = dx / d;
  const ny = dy / d;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn < -45) {
    wake(a);
    wake(b);
  }
  const ka = a.asleep ? 0 : b.asleep ? 1 : 0.5;
  const kb = b.asleep ? 0 : 1 - ka;
  const push = (min - d) * 0.6;
  a.x -= nx * push * ka;
  a.y -= ny * push * ka;
  b.x += nx * push * kb;
  b.y += ny * push * kb;
  if (vn >= 0) return;
  const j = -1.2 * vn;
  a.vx -= nx * j * ka;
  a.vy -= ny * j * ka;
  b.vx += nx * j * kb;
  b.vy += ny * j * kb;
}

/** One fixed step. `onBin` hears knocks on the bin: speed and side. */
export function step(
  pages: readonly Page[],
  w: World,
  onBin?: (speed: number, dir: number) => void,
) {
  const h = STEP;
  for (const p of pages) {
    if (p.at !== "loose" || p.asleep) continue;
    const inside = inBin(p, w);
    p.r += (w.r * (inside ? PRESSED : 1) - p.r) * Math.min(1, h * 14);
    p.crumple = Math.min(1, p.crumple + h * 5);
    p.vy += w.g * h;
    const air = Math.exp(
      -(inside ? 3 : lerp(AIR_FLAT, AIR, Math.min(1, p.crumple * 1.6))) * h,
    );
    p.vx *= air;
    p.vy *= air;
    p.x += p.vx * h;
    p.y += p.vy * h;
    p.a += p.va * h;

    if (p.ghost && p.y < w.bin.top - w.r) p.ghost = false;
    if (!p.ghost) {
      for (const s of [-1, 1] as const) {
        const hit = side(p, w.bin, s);
        if (hit) {
          knock(p, hit);
          onBin?.(hit, Math.sign(p.x - w.bin.x) * (inside ? 1 : -1));
        }
      }
    }
    if (p.x < w.left + p.r || p.x > w.right - p.r) {
      p.x = clamp(p.x, w.left + p.r, w.right - p.r);
      const out = p.x < (w.left + w.right) / 2 ? p.vx < 0 : p.vx > 0;
      if (out) {
        knock(p, Math.abs(p.vx));
        p.vx *= -0.55;
        p.va *= -0.5;
      }
    }
    const ground = (inside ? w.bin.bottom : w.floor) - p.r;
    if (p.y > ground) {
      p.y = ground;
      if (p.vy > 0) {
        knock(p, p.vy);
        if (inside && p.vy > 60) onBin?.(p.vy * 0.5, 0);
        // A crumpled page is not round: it kicks off a corner.
        const odd = Math.sin(p.a * 3 + p.id) * p.vy * 0.12;
        p.vy = p.vy < 70 ? 0 : -p.vy * BOUNCE;
        if (p.vy) p.vx += odd;
      }
      p.vx *= Math.exp(-2.4 * h);
      if (Math.abs(p.vx) < 12) p.vx = 0;
      p.va = lerp(p.va, p.vx / p.r, 0.12);
    }
  }
  for (let i = 0; i < pages.length; i++) {
    const a = pages[i];
    if (!a || a.at !== "loose" || a.ghost) continue;
    for (let k = i + 1; k < pages.length; k++) {
      const b = pages[k];
      if (!b || b.at !== "loose" || b.ghost || (a.asleep && b.asleep)) continue;
      pair(a, b);
    }
  }
  for (const p of pages) {
    if (p.at !== "loose" || p.asleep) continue;
    p.squash *= Math.exp(-11 * h);
    p.still += h;
    if (Math.hypot(p.x - p.px, p.y - p.py) > 1.2) {
      p.px = p.x;
      p.py = p.y;
      p.still = 0;
    } else if (p.still > SLEEP_S && p.crumple === 1 && !p.ghost) {
      p.asleep = true;
      p.vx = p.vy = p.va = p.squash = 0;
    }
  }
}

export const resting = (pages: readonly Page[]) =>
  pages.every((p) => p.at === "pile" || (p.at === "loose" && p.asleep));

/** Reduced motion: straight to where everything ends up. */
export function settle(pages: readonly Page[], w: World) {
  for (let i = 0; i < 10 / STEP && !resting(pages); i++) step(pages, w);
}
