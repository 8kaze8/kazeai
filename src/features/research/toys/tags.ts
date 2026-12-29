/**
 * Beside the creative taxonomy post: tags on strings and one small ad. Stick
 * a tag on and it lies flat, a little crooked; pull it off again and the
 * glue holds, gives in jerks, and lets go with a jump. Each string runs from
 * a reel that takes the slack back in.
 */
import { clamp } from "@/engine/math";
import { createRng } from "@/engine/rng";
import { bounce, calmed, carry, fastest, kick, lay, put, swing } from "./cord";
import { block, rope, type Sprite } from "./pen";
import { adArt, drawTag, HOLE, TAG_H, tagArt } from "./tagsArt";
import {
  BEADS,
  fence,
  hole,
  knock,
  newTag,
  pose,
  TAIL,
  tail,
  type Tag,
} from "./tagsBody";
import type { Box, Point, ToyModule } from "./types";

const COUNT = 4;
/** Jerks until the glue lets go, and the pull each of them takes. */
const GLUE = 3;
const HOLD = 13;
const REEL = 420;

interface Hand {
  tag: number;
  x: number;
  y: number;
  from: Point;
  vx: number;
  vy: number;
  /** A tap moves the tag by itself, along the same way a hand would. */
  auto: Point | null;
}

export const toy: ToyModule = {
  handles: Array.from({ length: COUNT }, (_, i) => ({
    id: `tag${i + 1}`,
    label: "tag",
    n: i + 1,
  })),
  make({ ink }) {
    const rnd = createRng(565);
    let box: Box = {
      side: false,
      low: false,
      left: 0,
      right: 200,
      top: 0,
      bottom: 66,
    };
    const tags: Tag[] = Array.from({ length: COUNT }, () => newTag(GLUE));
    const ad = { x: 0, y: 0, w: 100, h: 56 };
    const jolt = {
      x: { at: 0, v: 0 },
      y: { at: 0, v: 0 },
      turn: { at: 0, v: 0 },
    };
    let hand: Hand | null = null;
    let quiet = 1;
    let papers: Sprite[] | null = null;
    let picture: Sprite | null = null;

    const no = (id: string) => Number(id.slice(3)) - 1;
    const over = (p: Point, pad: number) =>
      Math.abs(p.x - ad.x) < ad.w / 2 - pad &&
      Math.abs(p.y - ad.y) < ad.h / 2 - Math.min(pad, 6);
    const fit = (x: number, y: number) => ({
      x: clamp(x, -ad.w / 2 + 14, ad.w / 2 - 14),
      y: clamp(
        y,
        -Math.max(0, ad.h / 2 - TAG_H / 2 - 1),
        Math.max(0, ad.h / 2 - TAG_H / 2 - 1),
      ),
    });
    const shove = (dx: number, dy: number, x = 0) => {
      jolt.x.v += dx;
      jolt.y.v += dy;
      jolt.turn.v += dx * 0.004 + dy * x * 0.0006;
    };

    const stick = (t: Tag) => {
      const p = pose(t);
      const vx = (hole(t).x - hole(t).px) * 240;
      const at = fit(p.x - ad.x, p.y - ad.y);
      const lean = clamp(p.turn * 0.4, -0.16, 0.16);
      t.on = { ...at, turn: lean + (rnd() - 0.5) * 0.24 };
      t.glue = GLUE;
      t.slipped = t.fly = 0;
      t.pull = { x: 0, y: 0 };
      t.slap = { at: 0.24, v: 0 };
      hole(t).give = tail(t).give = 0;
      shove(clamp(vx * 0.25, -90, 90), 46, at.x);
    };
    const unstick = (t: Tag, dx: number, dy: number) => {
      t.on = null;
      t.pull = { x: 0, y: 0 };
      tail(t).give = 0.45;
      shove(-dx * 130, -dy * 130 - 20);
    };
    const letGo = () => {
      if (!hand) return;
      const t = tags[hand.tag];
      hand = null;
      if (!t) return;
      if (t.on) {
        // Not far enough: the glue takes hold again.
        t.slap = { at: 0.1, v: -1 };
        shove(-t.pull.x * 5, -t.pull.y * 5);
        t.glue = GLUE;
        t.slipped = 0;
        t.pull = { x: 0, y: 0 };
        return;
      }
      hole(t).give = 0.6;
      if (over(pose(t), 5)) stick(t);
    };
    const take = (i: number, at: Point, auto: Point | null) => {
      letGo();
      const t = tags[i];
      if (!t) return;
      const b = hole(t);
      hand = { tag: i, x: b.x, y: b.y, from: at, vx: 0, vy: 0, auto };
      t.fly = 0;
      if (!t.on) b.give = 0;
    };
    /** The hand wants the tag's hole here, or this far from where it stuck. */
    const pullTo = (t: Tag, at: Point) => {
      if (!hand) return;
      if (!t.on) {
        hand.x = clamp(at.x, box.left + 12, box.right - 12);
        hand.y = clamp(at.y, box.top + 7, box.bottom - 24);
        return;
      }
      const dx = at.x - hand.from.x;
      const dy = at.y - hand.from.y;
      const far = Math.hypot(dx, dy) || 1;
      let tense = Math.max(0, far - t.slipped);
      if (tense > HOLD + (t.glue % 2) * 4) {
        // It slips: some of the tension is gone, with a jerk.
        t.glue--;
        t.slipped += 9;
        tense -= 9;
        t.slap = { at: 0.07, v: 2.4 };
        shove((dx / far) * 34, (dy / far) * 34);
      }
      t.pull = { x: (dx / far) * tense, y: (dy / far) * tense };
      if (t.glue > 0) return;
      unstick(t, dx / far, dy / far);
      const b = hole(t);
      hand.from = { x: at.x - b.x - dx * 0.8, y: at.y - b.y - dy * 0.8 };
      hand.vx = (dx / far) * 620;
      hand.vy = (dy / far) * 620;
      pullTo(t, { x: at.x - hand.from.x, y: at.y - hand.from.y });
    };
    const act = (at: Point) => {
      const t = hand && tags[hand.tag];
      if (!hand || !t) return;
      if (t.on) pullTo(t, at);
      else pullTo(t, { x: at.x - hand.from.x, y: at.y - hand.from.y });
    };

    /** The part of a tap that a hand would do. */
    let way: Point = { x: 0, y: 0 };
    const ghost = (h: number) => {
      const t = hand && tags[hand.tag];
      if (!hand?.auto || !t) return;
      const dx = hand.auto.x - way.x;
      const dy = hand.auto.y - way.y;
      const far = Math.hypot(dx, dy);
      const go = (t.on ? 150 : 460) * h;
      if (far > go) {
        way = { x: way.x + (dx / far) * go, y: way.y + (dy / far) * go };
        const stuck = !!t.on;
        act(way);
        // Off with a jump, and the reel does the rest.
        if (stuck && !t.on) hand.auto = way;
        return;
      }
      const b = hole(t);
      if (t.on || Math.hypot(b.x - hand.x, b.y - hand.y) < 4) letGo();
    };

    const spots = () => {
      const x = ad.w / 2 - 16;
      const y = Math.max(0, ad.h / 2 - TAG_H / 2 - 4);
      return [-1, 0.33, -0.33, 1].map((k, i) => ({
        x: k * x,
        y: (i % 2 ? 0.8 : -0.8) * y,
      }));
    };
    /** Where there is most room on the ad. */
    const room = () => {
      let best = { x: 0, y: 0 };
      let most = -1;
      for (const s of spots()) {
        const near = Math.min(
          999,
          ...tags.flatMap((t) =>
            t.on ? [Math.hypot(t.on.x - s.x, t.on.y - s.y)] : [],
          ),
        );
        if (near > most) {
          most = near;
          best = s;
        }
      }
      return best;
    };

    /** Keeps a stuck tag's hole and string on the ad. */
    const pin = (t: Tag, first = false) => {
      if (!t.on) return;
      const a = t.on.turn + jolt.turn.at;
      const x = ad.x + jolt.x.at + t.on.x + t.pull.x * 0.3;
      const y = ad.y + jolt.y.at + t.on.y + t.pull.y * 0.3;
      const move = first ? put : carry;
      const sin = Math.sin(a);
      const cos = Math.cos(a);
      move(hole(t), x + sin * HOLE, y - cos * HOLE);
      move(tail(t), x - sin * (TAIL - HOLE), y + cos * (TAIL - HOLE));
    };

    return {
      resize(b) {
        const old = { w: ad.w, h: ad.h };
        hand = null;
        box = b;
        const wide = b.right - b.left;
        if (b.side) {
          ad.w = 2 * Math.round(Math.min(184, wide - 14) / 2);
          ad.h = 2 * Math.round((ad.w * 0.66) / 2);
          ad.y = b.bottom - 12 - ad.h / 2;
        } else {
          ad.w = b.low ? 84 : 104;
          ad.h = b.low ? 38 : 56;
          ad.y = (b.top + b.bottom) / 2 + (b.low ? 0 : 1);
        }
        ad.x = Math.round((b.left + b.right) / 2);
        picture = null;
        for (const j of Object.values(jolt)) j.at = j.v = 0;
        tags.forEach((t, i) => {
          const gap = (wide - ad.w) / 2;
          t.hook = b.side
            ? { x: b.left + (wide * (i + 0.5)) / COUNT, y: b.top + 4 }
            : {
                x:
                  (i < 2 ? b.left : ad.x + ad.w / 2) +
                  gap * (i % 2 ? 0.76 : 0.24),
                y: b.top + 3,
              };
          t.home = b.side ? 20 + (i % 2) * 14 : b.low ? 8 : 14 + (i % 2) * 5;
          t.slap = { at: 0, v: 0 };
          t.fly = 0;
          if (t.on) {
            const at = fit(
              (t.on.x / old.w) * ad.w,
              (t.on.y / Math.max(1, old.h)) * ad.h,
            );
            t.on = { ...at, turn: t.on.turn };
            t.glue = GLUE;
            t.slipped = 0;
            t.pull = { x: 0, y: 0 };
            pin(t, true);
            const far = Math.hypot(hole(t).x - t.hook.x, hole(t).y - t.hook.y);
            t.len = far * 1.06 + 4;
            lay(t.beads.slice(0, -1), t.hook, { ...hole(t) });
          } else {
            t.len = t.home;
            const end = { x: t.hook.x, y: t.hook.y + t.home };
            lay(t.beads.slice(0, -1), t.hook, end);
            put(tail(t), end.x, end.y + TAIL);
            hole(t).give = 0.6;
            tail(t).give = 0.45;
          }
          const top = t.beads[0];
          if (top) top.give = 0;
        });
        quiet = 0;
      },
      step(h) {
        ghost(h);
        for (const j of [jolt.x, jolt.y]) bounce(j, 0, 900, 17, h);
        bounce(jolt.turn, 0, 700, 13, h);
        jolt.x.at = clamp(jolt.x.at, -9, 9);
        jolt.y.at = clamp(jolt.y.at, -4, 4);
        let fast = 0;
        tags.forEach((t, i) => {
          bounce(t.slap, 0, 620, 26, h);
          t.fly = Math.max(0, t.fly - h);
          const b = hole(t);
          if (t.on) pin(t);
          else if (hand?.tag === i) {
            // The hand is on elastic: after the jump the tag overshoots.
            hand.vx += ((hand.x - b.x) * 2600 - hand.vx * 52) * h;
            hand.vy += ((hand.y - b.y) * 2600 - hand.vy * 52) * h;
            carry(
              b,
              clamp(b.x + hand.vx * h, box.left + 10, box.right - 10),
              clamp(b.y + hand.vy * h, box.top + 5, box.bottom - 22),
            );
          }
          const far = Math.hypot(b.x - t.hook.x, b.y - t.hook.y);
          const want = t.on ? far * 1.06 + 4 : t.home;
          // The string runs out freely; the reel takes it back in.
          if (hand?.tag === i || t.fly > 0) t.len = Math.max(t.len, far + 2);
          else t.len = Math.max(want, t.len - REEL * h);
          if (t.on) t.len = Math.max(t.len, far + 1);
          swing(
            t.beads,
            h,
            {
              gap: t.len / (BEADS - 2),
              last: TAIL,
              gravity: 1500,
              drag: 1.5,
              rounds: 10,
            },
            box,
          );
          if (t.fly > 0 && !t.on && over(pose(t), 16)) stick(t);
          fast = Math.max(fast, fastest(t.beads, h));
        });
        knock(tags);
        for (const t of tags) if (!t.on) fence(t, box);
        const still =
          fast < 5 &&
          !hand &&
          tags.every((t) => calmed(t.slap, 0, 0.01)) &&
          calmed(jolt.x, 0, 0.1) &&
          calmed(jolt.y, 0, 0.1) &&
          calmed(jolt.turn, 0, 0.005);
        quiet = still ? quiet + h : 0;
      },
      busy: () => quiet < 0.12,
      dirty: () => tags.some((t) => t.on),
      reset() {
        letGo();
        for (const t of tags) {
          if (!t.on) continue;
          unstick(t, 0, -0.3);
          hole(t).give = 0.6;
        }
        quiet = 0;
      },
      spot(id) {
        const t = tags[no(id)];
        return t ? pose(t) : null;
      },
      press(id, down) {
        const t = tags[no(id)];
        if (!t || !down) return;
        if (t.on) t.slap.v -= 2;
        else kick(tail(t), 40, 0, 1 / 240);
        quiet = 0;
      },
      grab(id, at) {
        const i = no(id);
        const t = tags[i];
        if (!t) return;
        const b = hole(t);
        take(i, t.on ? at : { x: at.x - b.x, y: at.y - b.y }, null);
        quiet = 0;
      },
      move: act,
      drop({ vx, vy }) {
        const t = hand && tags[hand.tag];
        letGo();
        if (!t || t.on) return;
        const b = hole(t);
        b.px = b.x;
        b.py = b.y;
        kick(b, clamp(vx, -1100, 1100), clamp(vy, -800, 800), 1 / 240);
        if (Math.hypot(vx, vy) > 220) t.fly = 0.4;
      },
      tap(id) {
        const i = no(id);
        const t = tags[i];
        if (!t) return;
        const b = hole(t);
        way = { x: b.x, y: b.y };
        if (t.on) {
          const dx = t.hook.x - b.x;
          const dy = t.hook.y - b.y;
          const far = Math.hypot(dx, dy) || 1;
          const to = { x: b.x + (dx / far) * 90, y: b.y + (dy / far) * 90 };
          take(i, { ...way }, to);
        } else {
          const at = room();
          const to = { x: ad.x + at.x, y: ad.y + at.y - HOLE };
          take(i, { x: 0, y: 0 }, to);
        }
        quiet = 0;
      },
      arrow(id, dx, dy) {
        const t = tags[no(id)];
        if (!t) return false;
        letGo();
        if (t.on) {
          Object.assign(t.on, fit(t.on.x + dx * 9, t.on.y + dy * 6));
          t.on.turn = clamp(t.on.turn + dx * 0.07, -0.3, 0.3);
          t.slap = { at: 0.06, v: 2 };
          shove(dx * 40, dy * 40);
        } else {
          kick(tail(t), dx * 330, dy * 160, 1 / 240);
          kick(hole(t), dx * 220, dy * 100, 1 / 240);
        }
        quiet = 0;
        return true;
      },
      draw(g) {
        papers ??= tagArt(ink);
        picture ??= adArt(ink, ad.w, ad.h);
        // the rail the reels hang on
        const rail = (a: number, b: number) => {
          block(g, a, box.top, b - a, 4, ink.night);
          block(g, a, box.top, b - a, 2, ink.line);
        };
        const [a, b, c, d] = tags.map((t) => t.hook.x);
        if (box.side) rail(box.left, box.right);
        else {
          rail((a ?? 0) - 12, (b ?? 0) + 12);
          rail((c ?? 0) - 12, (d ?? 0) + 12);
        }
        g.save();
        g.translate(ad.x + jolt.x.at, ad.y + jolt.y.at);
        g.rotate(jolt.turn.at);
        g.globalAlpha = 0.5;
        block(g, -ad.w / 2 + 2, -ad.h / 2 + 4, ad.w, ad.h - 2, ink.night);
        g.globalAlpha = 1;
        g.drawImage(picture.art, -ad.w / 2, -ad.h / 2, ad.w, ad.h);
        g.restore();
        const held = hand?.tag ?? -1;
        const order = tags
          .map((t, i) => ({ t, i, z: i === held ? 2 : t.on ? 0 : 1 }))
          .sort((p, q) => p.z - q.z);
        for (const { t, i } of order) {
          const s = papers[i];
          const far = Math.hypot(t.pull.x, t.pull.y);
          if (s)
            drawTag(g, ink, s, {
              ...pose(t),
              pull: t.pull,
              free: !t.on,
              up: t.on ? far * 0.25 : i === held ? 5 : 2,
              off: clamp((GLUE - t.glue + far / 18) / GLUE, 0, 0.9),
              size: 1 + (t.on ? t.slap.at : 0),
            });
          const line = t.beads.slice(0, -1);
          rope(g, line, ink.night, 4);
          rope(g, line, ink.ink, 2);
          block(g, t.hook.x - 5, box.top, 10, 6, ink.night);
          block(g, t.hook.x - 3, box.top, 6, 4, ink.dim);
          block(g, t.hook.x - 3, box.top, 6, 2, ink.ink);
        }
      },
    };
  },
};
