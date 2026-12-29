/**
 * Beside the ads through Claude post: a heavy budget knob. Every notch lets
 * one coin into the glass tube or out of it. Somebody has put a post where
 * the budget ends: the knob strains against it, shakes, and comes back; no
 * hand gets past it.
 */
import { clamp } from "@/engine/math";
import { bounce, calmed } from "./cord";
import {
  drawCoin,
  drawPost,
  drawTube,
  drawTurning,
  knobArt,
  type Knob,
  type Tube,
} from "./dialArt";
import { block, stamp, type Sprite } from "./pen";
import type { Box, Point, ToyModule } from "./types";

const NOTCHES = 18;
const NOTCH = Math.PI / 12;
const SWEEP = NOTCHES * NOTCH;
/** The knob at nothing points down left, at the limit down right. */
const ZERO = Math.PI * 0.75;
const START = 5;
/** The torque of a notch: less speed than this allows and it is caught. */
const CATCH = 60;
/** How far the hand can wind itself up against a post. */
const PAST = 0.9;
const FASTEST = 15;
/** Seconds between two coins. */
const EVERY = 0.045;

interface Coin {
  /** Its lower side, from the foot of the tube. */
  s: number;
  v: number;
}
interface Hand {
  /** Where the hand wants the knob. */
  want: number;
  last: Point;
  /** A tap or a key: the turn it makes, and the time it has left. */
  auto: { to: number; left: number } | null;
}

export const toy: ToyModule = {
  handles: [
    { id: "knob", label: "knob" },
    { id: "tube", label: "tube" },
  ],
  make({ ink }) {
    let box: Box = {
      side: false,
      low: false,
      left: 0,
      right: 294,
      top: 0,
      bottom: 66,
    };
    const knob: Knob = { x: 0, y: 0, r: 24, size: 6 };
    const tube: Tube = { x: 0, y: 0, up: false, len: 200, half: 15, thick: 10 };
    let angle = START * NOTCH;
    let speed = 0;
    /** How far the knob is bent past its end by force, in radians. */
    let give = 0;
    let hand: Hand | null = null;
    /** The hand on the tube, from where it took hold. */
    let shake: { from: Point; at: Point } | null = null;
    let bumped = false;
    let hot = 0;
    let time = 0;
    let wait = 0;
    let quiet = 0;
    let coins: Coin[] = [];
    let leaving: Coin[] = [];
    const jolt = { x: { at: 0, v: 0 }, y: { at: 0, v: 0 } };
    /** The tube on its rubber feet: along itself and across. */
    const rock = { along: { at: 0, v: 0 }, across: { at: 0, v: 0 } };
    const rattle = { at: 0, v: 0 };
    const pawl = { at: 0, v: 0 };
    let body: Sprite | null = null;

    const level = () => clamp(Math.round(angle / NOTCH), 0, NOTCHES);
    /** How hard the hand pushes against a post: 0 to 1, with its side. */
    const strain = () => {
      if (!hand) return 0;
      const over = Math.max(0, hand.want - SWEEP) + Math.min(0, hand.want);
      return Math.sign(over) * (1 - Math.exp(-Math.abs(over) / 0.35));
    };
    const hit = (v: number) => {
      const f = clamp(v / 10, -1.2, 1.2);
      hot = Math.abs(f) > 0.15 && f > 0 ? 0.14 : hot;
      jolt.x.v += f * 90;
      jolt.y.v += Math.abs(f) * 170;
      rock.along.v += f * 90;
      rattle.v += f * 120;
      coins.forEach((c, i) => {
        c.v += Math.abs(f) * (30 + i * 9);
      });
    };
    const release = () => {
      const s = strain();
      hand = null;
      if (Math.abs(s) < 0.2) return;
      // What was wound up comes back into the hand.
      speed = -s * 4.6;
      hit(s * 5);
    };

    const turn = (h: number) => {
      if (hand?.auto) {
        const a = hand.auto;
        a.left -= h;
        const go = 7 * h;
        hand.want += clamp(a.to - hand.want, -go, go);
        const there = hand.want === a.to || Math.abs(hand.want - a.to) < 0.001;
        const inside = a.to >= 0 && a.to <= SWEEP;
        if (there && inside && Math.abs(angle - a.to) < 0.05) hand = null;
        else if (a.left <= 0) release();
      }
      const before = Math.round(angle / NOTCH);
      const force = strain();
      if (hand) speed += ((hand.want - angle) * 1000 - speed * 58) * h;
      const slow = Math.max(0, 1 - Math.abs(speed) / 3);
      speed -= CATCH * Math.sin((angle / NOTCH) * Math.PI * 2) * h;
      speed -= speed * (1.2 + slow * 11) * h;
      speed = clamp(speed, -FASTEST, FASTEST);
      angle += speed * h;
      // The post gives a hair, never more, whatever the hand does.
      give += (force * 0.07 - give) * Math.min(1, 45 * h);
      const most = SWEEP + Math.max(0, give);
      const least = Math.min(0, give);
      const end = angle > most ? most : angle < least ? least : null;
      if (end !== null) {
        const out = angle > most ? speed > 0 : speed < 0;
        angle = end;
        if (out) {
          if (Math.abs(speed) > 2) hit(speed);
          speed *= hand ? -0.1 : -0.42;
          if (Math.abs(speed) < 0.4) speed = 0;
        }
      }
      const now = Math.round(angle / NOTCH);
      if (now === before) return;
      // The click: the pawl springs back, the knob ticks.
      pawl.v -= Math.sign(now - before) * 130;
      jolt.y.v += 14;
      if (now < NOTCHES) bumped = false;
    };

    const fall = (h: number) => {
      const { len, thick } = tube;
      const g = tube.up ? 1500 : 950;
      wait = Math.max(0, wait - h);
      const n = level();
      const top = coins.at(-1);
      const first = coins[0];
      if (!wait && coins.length < n && (!top || top.s < len - thick * 1.4)) {
        coins.push({ s: len, v: -260 });
        wait = EVERY;
      } else if (!wait && coins.length > n && first && first.s < 2) {
        coins.shift();
        leaving.push({ s: first.s, v: -120 });
        wait = EVERY;
      }
      for (const c of leaving) c.s += c.v * h;
      leaving = leaving.filter((c) => c.s > -thick);
      let floor = 0;
      let below = 0;
      for (const c of coins) {
        c.v = clamp(c.v - g * h, -900, 900);
        c.s += c.v * h;
        if (c.s <= floor) {
          const v = c.v - below;
          c.s = floor;
          if (v < -120) rattle.v += (c.s % 3 > 1 ? 1 : -1) * 26;
          // It gives back part of its own speed only: a pile that adds up
          // the bounces of every coin would throw itself up for ever.
          c.v = Math.max(below, v < -45 ? -c.v * 0.28 : 0);
        }
        floor = c.s + thick;
        below = c.v;
      }
      // Shaken up, they stop at the lid.
      let lid = len;
      for (const c of [...coins].reverse()) {
        if (c.s > lid) {
          c.s = lid;
          c.v = Math.min(c.v, 0);
        }
        lid = c.s - thick;
      }
    };

    const sway = (h: number) => {
      const d = shake
        ? { x: shake.at.x - shake.from.x, y: shake.at.y - shake.from.y }
        : { x: 0, y: 0 };
      const soft = (v: number, most: number) =>
        most * Math.tanh(v / (most * 2.5));
      const along = soft(tube.up ? -d.y : d.x, 5);
      const across = soft(tube.up ? d.x : d.y, 3);
      const v = rock.along.v;
      const w = rock.across.v;
      bounce(rock.along, along, 1500, 26, h);
      bounce(rock.across, across, 1500, 26, h);
      rock.along.at = clamp(rock.along.at, -5, 5);
      rock.across.at = clamp(rock.across.at, -3, 3);
      // The coins stay where they were while the glass moves.
      const push = (rock.along.v - v) * 1.7;
      coins.forEach((c, i) => {
        c.v -= push * (0.4 + (0.9 * i) / NOTCHES);
      });
      rattle.v -= (rock.across.v - w) * 0.8;
    };

    const steady = () =>
      coins.length === level() &&
      !leaving.length &&
      coins.every((c, i) => Math.abs(c.v) < 9 && c.s - i * tube.thick < 0.6);

    const start = (to: number, seconds: number) => {
      const want = hand?.want ?? angle;
      hand = { want, last: { x: 0, y: 0 }, auto: { to, left: seconds } };
      quiet = 0;
    };
    const post = (end: 0 | 1): Point => {
      const gap = (knob.size + 1.5) / (knob.r + 3);
      const a = end ? ZERO + SWEEP + gap : ZERO - gap;
      const d = knob.r + 3;
      return { x: knob.x + Math.cos(a) * d, y: knob.y + Math.sin(a) * d };
    };

    return {
      resize(b) {
        box = b;
        hand = null;
        shake = null;
        const w = b.right - b.left;
        const h = b.bottom - b.top;
        knob.size = b.low ? 4 : b.side ? 8 : 6;
        const lug = knob.size + 1;
        tube.up = b.side;
        tube.half = b.side ? 17 : b.low ? 12 : 16;
        knob.r = b.side
          ? 2 * Math.floor(Math.min(56, (w - 58 - lug * 2) / 2) / 2)
          : b.low
            ? 14
            : 24;
        const reach = knob.r + lug;
        const room = b.side ? h - 28 : w - reach * 2 - 32;
        tube.thick = clamp(2 * Math.floor(room / (NOTCHES + 2) / 2), 4, 10);
        tube.len = Math.min(room, tube.thick * (NOTCHES + 3));
        if (b.side) {
          const all = reach * 2 + 14 + tube.half * 2;
          const x = b.left + (w - all) / 2;
          knob.x = Math.round(x + reach);
          knob.y = b.bottom - reach - 10;
          tube.x = Math.round(x + all - tube.half);
          tube.y = b.bottom - 12;
        } else {
          const all = reach * 2 + 30 + tube.len;
          const x = b.left + (w - all) / 2;
          knob.x = Math.round(x + reach);
          knob.y = Math.round((b.top + b.bottom) / 2);
          tube.x = Math.round(x + reach * 2 + 18);
          tube.y = knob.y;
        }
        // Everything at once where it was going.
        const n = level();
        angle = n * NOTCH;
        speed = give = hot = 0;
        for (const q of [jolt.x, jolt.y, rock.along, rock.across, rattle, pawl])
          q.at = q.v = 0;
        leaving = [];
        coins = Array.from({ length: n }, (_, i) => ({
          s: i * tube.thick,
          v: 0,
        }));
        body = null;
        quiet = 1;
      },
      step(h) {
        time = (time + h) % 60;
        hot = Math.max(0, hot - h);
        turn(h);
        sway(h);
        fall(h);
        bounce(jolt.x, 0, 1700, 34, h);
        bounce(jolt.y, 0, 1700, 34, h);
        jolt.x.at = clamp(jolt.x.at, -3, 3);
        jolt.y.at = clamp(jolt.y.at, -2, 2);
        bounce(rattle, 0, 1300, 15, h);
        rattle.at = clamp(rattle.at, -2, 2);
        const phase = angle / NOTCH - Math.round(angle / NOTCH);
        bounce(pawl, clamp(phase * 9, -4, 4), 2600, 38, h);
        const still =
          !hand &&
          !shake &&
          !hot &&
          Math.abs(speed) < 0.05 &&
          Math.abs(angle - level() * NOTCH) < 0.01 &&
          steady() &&
          [jolt.x, jolt.y, rock.along, rock.across, rattle, pawl].every((q) =>
            calmed(q, 0, 0.12),
          );
        quiet = still ? quiet + h : 0;
      },
      busy: () => quiet < 0.1,
      dirty: () => level() !== START,
      reset() {
        shake = null;
        bumped = false;
        start(START * NOTCH, 2);
      },
      spot(id) {
        if (id === "knob")
          return { x: knob.x, y: knob.y, w: knob.r * 2, h: knob.r * 2 };
        const { x, y, len } = tube;
        return tube.up
          ? { x, y: y - len / 2, w: 44, h: len }
          : { x: x + len / 2, y, w: len, h: 44 };
      },
      press(id, down) {
        quiet = 0;
        if (!down) return;
        if (id === "knob") jolt.y.v += 60;
        else rattle.v += 40;
      },
      grab(id, at) {
        quiet = 0;
        if (id === "knob") hand = { want: angle, last: at, auto: null };
        else shake = { from: at, at };
      },
      move(at) {
        if (shake) shake.at = at;
        if (!hand || hand.auto) return;
        // The way round the knob turns it. Near its middle there is no way
        // round, so there a pull to the right or up turns it up.
        const x = hand.last.x - knob.x;
        const y = hand.last.y - knob.y;
        const far = Math.hypot(x, y) || 1;
        const round =
          (x * (at.y - hand.last.y) - y * (at.x - hand.last.x)) / far;
        const rim = clamp(far / knob.r - 0.3, 0, 0.4) / 0.4;
        const pull = at.x - hand.last.x - (at.y - hand.last.y);
        const way = round * rim + pull * (1 - rim);
        hand.want = clamp(
          hand.want + way / Math.max(far, knob.r * 0.7),
          -PAST,
          SWEEP + PAST,
        );
        hand.last = at;
      },
      drop({ vx, vy }) {
        quiet = 0;
        shake = null;
        if (!hand || hand.auto) return;
        const x = hand.last.x - knob.x;
        const y = hand.last.y - knob.y;
        const far = Math.hypot(x, y) || 1;
        const spin = (x * vy - y * vx) / far / Math.max(far, knob.r * 0.7);
        const wound = Math.abs(strain()) >= 0.2;
        release();
        if (!wound) speed = clamp(spin, -FASTEST, FASTEST);
      },
      tap(id) {
        quiet = 0;
        if (id === "tube") {
          rock.along.v += 230;
          rattle.v += 90;
          return;
        }
        const n = level();
        if (n < NOTCHES) return start(Math.min(n + 4, NOTCHES) * NOTCH, 1.2);
        // At the limit it pushes once, then lets everything run out.
        if (!bumped) start(SWEEP + PAST, 0.75);
        else start(0, 2);
        bumped = !bumped;
      },
      arrow(id, dx, dy) {
        quiet = 0;
        const d = dx || -dy;
        if (id === "tube") {
          rock.along.v += (tube.up ? -dy || dx : dx || -dy) * 260;
          rock.across.v += (tube.up ? dx : dy) * 120;
          return true;
        }
        const n = Math.round((hand?.auto?.to ?? angle) / NOTCH) + d;
        if (n > NOTCHES) start(SWEEP + PAST, 0.6);
        else if (n < 0) start(-PAST, 0.6);
        else start(n * NOTCH, 0.8);
        return true;
      },
      draw(g) {
        body ??= knobArt(ink, knob.r);
        const s = strain();
        const pushed = Math.abs(s) > 0.3;
        // Under strain the knob shivers; the post does not move.
        const shiver = pushed ? Math.sin(time * 190) * Math.abs(s) * 1.6 : 0;
        const at: Knob = {
          ...knob,
          x: knob.x + jolt.x.at + shiver,
          y: knob.y + jolt.y.at + shiver * 0.4,
        };
        const glow = hot > 0 || s > 0.3;
        const t: Tube = {
          ...tube,
          x: tube.x + (tube.up ? rock.across.at : rock.along.at),
          y: tube.y + (tube.up ? -rock.along.at : rock.across.at),
        };
        // the rail the knob and the tube stand on
        if (box.side) {
          const x = knob.x - knob.r - 4;
          const w = tube.x + tube.half + 4 - x;
          block(g, x, box.bottom - 6, w, 6, ink.night);
          block(g, x + 2, box.bottom - 6, w - 4, 2, ink.line);
        } else {
          const x = knob.x;
          block(g, x, knob.y - 5, tube.x - x, 10, ink.night);
          block(g, x, knob.y - 3, tube.x - x, 6, ink.line);
          block(g, x, knob.y - 3, tube.x - x, 2, ink["tile-c"]);
        }
        drawTube(g, ink, t, NOTCHES * t.thick, glow, () => {
          const off = (i: number) =>
            clamp(rattle.at * Math.sin(i * 2.4 + 1), -2, 2);
          for (const c of leaving) drawCoin(g, ink, t, c.s, 0);
          coins.forEach((c, i) => {
            if (c.s < t.len) drawCoin(g, ink, t, c.s, off(i));
          });
        });
        // the pawl that clicks over the ridges
        const low = Math.min(box.bottom, knob.y + knob.r + 8);
        block(g, knob.x - 4, low - 4, 8, 4, ink.night);
        block(g, knob.x - 2, low - 4, 4, 2, ink.dim);
        block(g, knob.x + pawl.at - 1, knob.y + knob.r - 2, 2, 8, ink.ink);
        stamp(g, body, at.x, at.y);
        drawTurning(g, ink, at, ZERO + angle, NOTCH);
        drawPost(g, ink, post(0), knob.size, ink["tile-c"], s < -0.3);
        drawPost(g, ink, post(1), knob.size, ink.coral, glow);
      },
    };
  },
};
