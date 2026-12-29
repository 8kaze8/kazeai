/** The bodies of the cables: a plug at each end, and how they are drawn. */
import { clamp } from "@/engine/math";
import { carry, type Bead, type Bounce } from "./cord";
import { block, rope, stamp, type Inks, type Sprite } from "./pen";
import type { Box, Point } from "./types";

export const BEADS = 15;
export const MID = 7;
/** From the tip of a plug to where its cable begins. */
export const PLUG = 18;

export interface Node extends Point {
  /** The box gives way a little when it is pulled or hit. */
  dx: Bounce;
  dy: Bounce;
  flash: number;
}
export interface Cable {
  /** Tip, neck, the cable, neck, tip. */
  beads: Bead[];
  /** The box each end is in, or null. */
  in: [number | null, number | null];
  len: number;
  /** The trembling of a plucked string. */
  hum: Bounce;
  /** How far the light has run, in px; null: no light. */
  light: number | null;
  back: boolean;
  fly: number;
}

export const ENDS = [0, 1] as const;
export const tip = (c: Cable, e: 0 | 1) => c.beads[e ? BEADS - 1 : 0] as Bead;
export const neck = (c: Cable, e: 0 | 1) => c.beads[e ? BEADS - 2 : 1] as Bead;
export const middle = (c: Cable) => c.beads[MID] as Bead;
export const centre = (c: Cable, e: 0 | 1): Point => ({
  x: (tip(c, e).x + neck(c, e).x) / 2,
  y: (tip(c, e).y + neck(c, e).y) / 2,
});

/** How deep a plug sits in its box. */
export const DEEP = 4;

export interface Hand {
  cable: Cable;
  /** The end that is held; null: the cable's middle. */
  end: 0 | 1 | null;
  at: Point;
  /** Where the hand took hold, from the plug; it fades after the pop. */
  grip: Point;
  from: Point;
  vx: number;
  vy: number;
  tilt: number;
  /** The socket it just left: not caught again until it is away. */
  left: number | null;
  /** A tap: the socket it goes to by itself. */
  auto: number | null;
  age: number;
}

export const taken = (cables: readonly Cable[], s: number) =>
  cables.some((c) => c.in.includes(s));
/** The middle of a plug that sits in this box. */
export const seat = (n: Node): Point => ({ x: n.x, y: n.y - DEEP + PLUG / 2 });
/** The nearest free socket within `far` px. */
export function nearest(
  nodes: readonly Node[],
  cables: readonly Cable[],
  p: Point,
  far: number,
  not: number | null,
): number | null {
  let best: number | null = null;
  for (const [i, n] of nodes.entries()) {
    if (i === not || taken(cables, i)) continue;
    const q = seat(n);
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d >= far) continue;
    far = d;
    best = i;
  }
  return best;
}
/** How far the hand strains a plug that still holds. */
export const strain = (hand: Hand | null, c: Cable, e: 0 | 1): Point => {
  if (hand?.cable !== c || hand.end !== e) return { x: 0, y: 0 };
  const dx = hand.at.x - hand.from.x;
  const dy = hand.at.y - hand.from.y;
  const d = Math.hypot(dx, dy) || 1;
  const f = (8 * (1 - Math.exp(-d / 12))) / d;
  return { x: dx * f, y: Math.max(-1, dy * f) };
};

/** The held middle of a cable goes as far as the cable lets it. */
export const tug = (o: Hand, box: Box) => {
  const c = o.cable;
  const b = middle(c);
  let x = clamp(o.at.x - o.grip.x, box.left + 4, box.right - 4);
  let y = clamp(o.at.y - o.grip.y, box.top + 4, box.bottom - 4);
  for (const e of ENDS) {
    if (c.in[e] === null) continue;
    const q = neck(c, e);
    const d = Math.hypot(x - q.x, y - q.y);
    const most = c.len * 0.62;
    if (d <= most) continue;
    x = q.x + ((x - q.x) * most) / d;
    y = q.y + ((y - q.y) * most) / d;
  }
  carry(b, b.x + (x - b.x) * 0.2, b.y + (y - b.y) * 0.2);
};

/** The next free socket that way, round the end if `wrap`. */
export const next = (
  nodes: readonly Node[],
  cables: readonly Cable[],
  c: Cable,
  e: 0 | 1,
  dir: number,
  wrap: boolean,
) => {
  const now = c.in[e] ?? nearest(nodes, cables, centre(c, e), 999, null) ?? 0;
  if (c.in[e] === null) return now;
  for (let i = 1; i < nodes.length; i++) {
    const s = now + dir * i;
    if (!wrap && (s < 0 || s >= nodes.length)) return null;
    const k = (s + nodes.length) % nodes.length;
    if (!taken(cables, k)) return k;
  }
  return null;
};

export function drawCable(
  g: CanvasRenderingContext2D,
  ink: Inks,
  c: Cable,
  colour: string,
  art: Sprite | undefined,
  box: Box,
) {
  // The trembling is in the picture only; the plugs stay still.
  const line = c.beads.slice(1, -1).map((b, k) => ({
    x: b.x,
    y: clamp(
      b.y + clamp(c.hum.at, -10, 10) * Math.sin((k / (BEADS - 3)) * Math.PI),
      box.top + 3,
      box.bottom - 3,
    ),
  }));
  rope(g, line, ink.night, 6);
  rope(g, line, colour, 4);
  if (c.light !== null) {
    const way = c.back ? [...line].reverse() : line;
    const t = (c.light / c.len) * (way.length - 1);
    for (let k = 5; k >= 0; k--) {
      const s = t - k * 0.32;
      const a = way[Math.floor(s)];
      const b = way[Math.floor(s) + 1];
      if (!a || !b) continue;
      const f = s - Math.floor(s);
      const r = k ? 3 : 5;
      block(
        g,
        Math.round((a.x + (b.x - a.x) * f) / 2) * 2 - r,
        Math.round((a.y + (b.y - a.y) * f) / 2) * 2 - r,
        r * 2,
        r * 2,
        k > 2 ? ink.amber : ink.ink,
      );
    }
  }
  if (art)
    for (const e of ENDS) {
      const a = tip(c, e);
      const b = neck(c, e);
      const p = centre(c, e);
      const turn = Math.atan2(a.x - b.x, b.y - a.y);
      stamp(g, art, p.x, p.y, {
        turn: Math.abs(turn) < 0.03 ? 0 : turn,
      });
    }
}
