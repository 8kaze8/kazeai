/** The bodies of the tags: how they hang, knock and stay inside the box. */
import { makeCord, type Bead } from "./cord";
import { HOLE, TAG_H, TAG_W } from "./tagsArt";
import type { Box, Point } from "./types";

export const BEADS = 9;
/** From the hole to the tag's heavy end. */
export const TAIL = 17;

export interface Tag {
  /** The string, then the hole of the tag, then its heavy end. */
  beads: Bead[];
  hook: Point;
  home: number;
  len: number;
  /** Its place on the ad, from the ad's middle; null: it hangs. */
  on: { x: number; y: number; turn: number } | null;
  glue: number;
  slipped: number;
  /** Where the hand pulls it while it still sticks. */
  pull: Point;
  /** The slap of paper on paper. */
  slap: { at: number; v: number };
  /** Seconds in which a thrown tag still sticks to what it meets. */
  fly: number;
}

export const newTag = (glue: number): Tag => ({
  beads: makeCord(BEADS),
  hook: { x: 0, y: 0 },
  home: 16,
  len: 16,
  on: null,
  glue,
  slipped: 0,
  pull: { x: 0, y: 0 },
  slap: { at: 0, v: 0 },
  fly: 0,
});

export const hole = (t: Tag) => t.beads[BEADS - 2] as Bead;
export const tail = (t: Tag) => t.beads[BEADS - 1] as Bead;

/** How a tag lies: its middle, and its turn from hanging straight. */
export function pose(t: Tag) {
  const a = hole(t);
  const b = tail(t);
  const far = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const dx = (b.x - a.x) / far;
  const dy = (b.y - a.y) / far;
  return {
    x: a.x + dx * HOLE,
    y: a.y + dy * HOLE,
    turn: Math.atan2(-dx, dy),
  };
}

/** How far a turned tag reaches from its middle. */
export function reach(turn: number): Point {
  const c = Math.abs(Math.cos(turn));
  const s = Math.abs(Math.sin(turn));
  return {
    x: (c * TAG_W + s * TAG_H) / 2,
    y: (c * TAG_H + s * TAG_W) / 2,
  };
}

/** The whole paper stays in the box, not only its string: it hits the edge. */
export function fence(t: Tag, box: Box) {
  const p = pose(t);
  const r = reach(p.turn);
  const dx =
    Math.max(0, box.left + r.x - p.x) - Math.max(0, p.x + r.x - box.right);
  const dy =
    Math.max(0, box.top + r.y - p.y) - Math.max(0, p.y + r.y - box.bottom);
  for (const b of [hole(t), tail(t)]) {
    b.x += dx;
    b.y += dy;
    // The speed into the edge is gone.
    if (dx) b.px = b.x;
    if (dy) b.py = b.y;
  }
}

/** Hanging tags push each other away. */
export function knock(tags: readonly Tag[]) {
  tags.forEach((a, i) => {
    for (const b of tags.slice(i + 1)) {
      if (a.on || b.on) continue;
      const p = pose(a);
      const q = pose(b);
      const dx = q.x - p.x;
      // Crossed strings: they slide past each other, or they would push the
      // wrong way and hold each other up in the air.
      if (dx * (b.hook.x - a.hook.x) <= 0) continue;
      const far = Math.hypot(dx, (q.y - p.y) * 0.7) || 0.01;
      const deep = 21 - far;
      if (deep <= 0) continue;
      const ga = hole(a).give;
      const gb = hole(b).give;
      const f = (deep / far / (ga + gb || 1)) * 0.7;
      for (const k of [hole(a), tail(a)]) k.x -= dx * f * ga;
      for (const k of [hole(b), tail(b)]) k.x += dx * f * gb;
    }
  });
}
