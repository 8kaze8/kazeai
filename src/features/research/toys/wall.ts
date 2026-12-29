/**
 * Beside the guardrails post: small commits and a brick wall with a slot.
 * Harmless ones slip through, fall into a pipe and come out of the other
 * one; for the spiky ones the slot shuts, always, and they bounce off.
 */
import { clamp } from "@/engine/math";
import { createRng } from "@/engine/rng";
import { block, stamp } from "./pen";
import type { Box, Point, ToyModule } from "./types";
import {
  blow,
  brick,
  drawDust,
  gate,
  layBricks,
  pipe,
  THICK,
  wallArt,
  type Brick,
  type Dust,
  type WallArt,
} from "./wallArt";

const R = 13;
const FASTEST = 1500;
const FLOOR_DRAG = 620;
/** Behind the wall: the second pipe. */
const BEHIND = 30;

/**
 * free: in the hand's half. slot: on its way through the wall. pipe: out of
 * sight. home: going back to its place after a reset.
 */
type Mode = "free" | "slot" | "pipe" | "home";

interface Commit extends Point {
  bad: boolean;
  face: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  /** Pressed flat against the wall, 1 to 0. */
  flat: number;
  /** The moment it sticks to the wall before it flies back. */
  stop: number;
  mode: Mode;
  /** In the air after a throw: it passes in front of the others. */
  flying: boolean;
  asleep: boolean;
  calmFor: number;
  wait: number;
}
export const toy: ToyModule = {
  handles: [
    { id: "a", label: "commit", n: 1 },
    { id: "b", label: "risky", n: 1 },
    { id: "c", label: "commit", n: 2 },
    { id: "d", label: "risky", n: 2 },
  ],
  make({ ink }) {
    const rnd = createRng(14);
    let art: WallArt | null = null;
    let box: Box = {
      side: false,
      low: false,
      left: 92,
      right: 386,
      top: 2,
      bottom: 66,
    };
    const make = (bad: boolean, face: number): Commit => ({
      bad,
      face,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      turn: 0,
      spin: 0,
      flat: 0,
      stop: 0,
      mode: "free",
      flying: false,
      asleep: true,
      calmFor: 0,
      wait: 0,
    });
    // From the wall back to the hand.
    const all: Commit[] = [
      make(false, 0),
      make(true, 0),
      make(false, 1),
      make(true, 1),
    ];
    const ids = ["a", "b", "c", "d"];
    let bricks: Brick[] = [];
    let dust: Dust[] = [];
    let held: Commit | null = null;
    let grip = { x: 0, y: 0 };
    let hand = { x: 0, y: 0 };
    let touched = false;
    let placed = false;
    /** The slot's shutter, 0 open to 1 shut, and the pipes' gulps. */
    let shut = 0;
    let shutFor = 0;
    let gulpIn = 0;
    let gulpOut = 0;

    const face = () => box.right - BEHIND - THICK;
    const floor = () => box.bottom - (box.low ? 3 : 4);
    const start = () => box.left + (box.side ? 2 : 14);
    const slotY = () =>
      box.side ? box.bottom - 74 : Math.round((box.top + box.bottom) / 2);
    const slotH = () => (box.low ? 30 : 32);
    const pull = () => (box.side ? 1300 : 800);
    const fit = (v: number, a: number, b: number) =>
      clamp(v, a, Math.max(a, b));
    const home = (i: number) => {
      const room = face() - start();
      const gap = Math.max(20, room / all.length);
      const x = face() - gap * (i + 0.5);
      // Too narrow for a row: the last one lies on top of the others.
      const two = gap * all.length > room + 1 && i === all.length - 1;
      return {
        x: fit(two ? x + gap * 1.5 : x, start() + R, face() - R),
        y: floor() - R - (two ? 24 : 0),
      };
    };
    const wakeAll = () => {
      for (const c of all) {
        c.asleep = false;
        c.calmFor = 0;
      }
    };
    const lay = () => {
      const half = slotH() / 2;
      bricks = layBricks(rnd, face(), slotY() - half, slotY() + half, box);
    };
    const puff = (x: number, y: number, n: number, push: number) => {
      for (let i = 0; i < n && dust.length < 40; i++)
        dust.push({
          x,
          y: y + (rnd() - 0.5) * 22,
          vx: -push * (0.2 + rnd()),
          vy: (rnd() - 0.7) * push,
          left: 0.35 + rnd() * 0.35,
          size: rnd() < 0.4 ? 4 : 2,
        });
    };
    /** Something hits the wall at height y with this speed. */
    const thud = (y: number, speed: number) => {
      const hit = clamp(speed / 700, 0.15, 1.6);
      for (const b of bricks) {
        const far = Math.abs(b.y + b.h / 2 - y) + (b.x - face()) * 0.6;
        b.v += hit * 330 * Math.exp(-far / 26) * (0.7 + rnd() * 0.6);
      }
      puff(face(), y, Math.round(3 + hit * 8), 60 + hit * 90);
    };
    const enter = (c: Commit) => {
      c.mode = "slot";
      c.vx = clamp(c.vx, 240, 520);
      c.vy = 0;
      c.flying = false;
      if (held === c) held = null;
    };
    const launch = (c: Commit, vx: number, vy: number) => {
      wakeAll();
      touched = true;
      c.vx = clamp(vx, -FASTEST, FASTEST);
      c.vy = clamp(vy, -FASTEST, FASTEST);
      c.spin = clamp(vx / 60, -14, 14);
      c.flying = Math.hypot(vx, vy) > 120;
    };
    /** Straight at the slot, whatever it is. */
    const aim = (c: Commit) => {
      const vx = box.side ? 420 : 560;
      const t = Math.max(0.12, (face() - R - c.x) / vx);
      launch(c, vx, (slotY() - c.y) / t - (pull() * t) / 2);
    };

    const through = (c: Commit, h: number) => {
      if (c.mode === "pipe") {
        c.wait -= h;
        if (c.wait > 0) return;
        // Out of the first pipe, with another face on.
        c.mode = "free";
        c.face = (c.face + 1) % 4;
        const same = all.find((o) => o !== c && !o.bad && o.face === c.face);
        if (same) c.face = (c.face + 1) % 4;
        c.turn = 0;
        gulpOut = 1;
        c.flying = true;
        c.x = box.side ? box.left + 20 : start() + 2;
        c.y = box.side ? box.top + 16 : slotY();
        c.vx = box.side ? 20 : 150;
        c.vy = box.side ? 60 : -30;
        c.spin = box.side ? 3 : 5;
        return;
      }
      c.x += c.vx * h;
      const near = Math.round(c.turn / (Math.PI / 2)) * (Math.PI / 2);
      c.turn += (near - c.turn) * Math.min(1, 26 * h);
      c.y += (slotY() - c.y) * Math.min(1, 26 * h);
      const back = face() + THICK;
      if (box.side && c.x > back + BEHIND / 2 - 2) {
        // It tips out behind the wall and drops into the pipe on the floor.
        c.x = back + BEHIND / 2 - 2;
        c.wait += h;
        c.y = slotY() + 650 * c.wait * c.wait;
        if (c.y < floor() + 6) return;
      } else if (c.x < back + BEHIND + 4) return;
      c.mode = "pipe";
      c.wait = 0.32;
      gulpIn = 1;
    };
    const free = (c: Commit, h: number) => {
      if (c.stop > 0) {
        c.stop -= h;
        return;
      }
      const right = face() - R;
      const drawn = !c.bad && c.flying && c.vx > 60 && c.x > right - 70;
      if (drawn) c.vy += ((slotY() - c.y) * 260 - c.vy * 26) * h;
      else c.vy += pull() * h;
      c.vx = clamp(c.vx, -FASTEST, FASTEST);
      c.vy = clamp(c.vy, -FASTEST, FASTEST);
      c.x += c.vx * h;
      c.y += c.vy * h;
      c.turn += c.spin * h;

      if (c.x > right) {
        c.x = right;
        if (c.bad && c.vx > 30) {
          thud(c.y, c.vx);
          c.flat = clamp(c.vx / 700, 0.3, 1);
          c.stop = 0.05;
          c.spin = -c.spin * 0.6 - c.vx / 110;
          c.vy = c.vy * 0.4 - c.vx * (box.side ? 0.32 : 0.14);
          c.vx = -Math.max(90, c.vx * 0.5);
        } else if (!c.bad && c.vx > 30) {
          // Beside the slot it slides along the wall until it fits.
          const off = slotY() - c.y;
          if (Math.abs(off) < 5) return enter(c);
          c.y += Math.sign(off) * Math.min(Math.abs(off), 700 * h);
          c.vy = 0;
          c.flying = true;
        } else c.vx = Math.min(0, c.vx);
      }
      if (c.x < start() + R) {
        c.x = start() + R;
        c.vx = Math.abs(c.vx) * 0.4;
      }
      if (c.y < box.top + R) {
        c.y = box.top + R;
        c.vy = Math.abs(c.vy) * 0.3;
      }
      let ground = false;
      if (c.y > floor() - R) {
        c.y = floor() - R;
        ground = true;
        if (c.vy > 90) {
          c.vy *= -0.32;
          c.spin = c.spin * 0.6 + c.vx / 40;
        } else c.vy = 0;
      }
      if (!c.flying || (ground && Math.abs(c.vx) < 170)) {
        c.flying = false;
        for (const o of all) {
          if (o === c || o === held || o.flying || o.mode !== "free") continue;
          const dx = c.x - o.x || 0.01;
          const dy = c.y - o.y;
          const far = Math.hypot(dx, dy);
          if (far >= R * 2 - 0.5) continue;
          const gap = R * 2 - 0.5 - far;
          // Edges, not balls: they part sideways unless one lies on top.
          const nx = dx / far;
          const ny = dy / far;
          const k = Math.min(1, 24 * h);
          c.x += nx * gap * k * 0.5;
          o.x -= nx * gap * k * 0.5;
          if (ny < -0.5) {
            c.y += ny * gap;
            c.vy = Math.min(c.vy, 0);
            ground = true;
          }
          c.vx += nx * 160 * h;
          if (gap > 1) o.asleep = false;
          o.x = fit(o.x, start() + R, right);
          c.x = fit(c.x, start() + R, right);
        }
      }
      if (ground) {
        const slow = FLOOR_DRAG * h;
        c.vx = Math.abs(c.vx) < slow ? 0 : c.vx - Math.sign(c.vx) * slow;
        // It tumbles from side to side and comes to lie on one.
        const q = Math.PI / 2;
        const flat = Math.round(c.turn / q) * q;
        c.spin += ((flat - c.turn) * 420 - c.spin * 22) * h;
      }
      const still = ground && Math.hypot(c.vx, c.vy) < 26;
      c.calmFor = still ? c.calmFor + h : 0;
      if (c.calmFor > 0.35) {
        c.asleep = true;
        c.vx = c.vy = c.spin = 0;
        c.turn = (Math.round(c.turn / (Math.PI / 2)) * Math.PI) / 2;
      }
    };
    const follow = (c: Commit, h: number) => {
      const right = face() - R;
      const wasX = c.x;
      const to = fit(hand.x, start() + R, right);
      const k = Math.min(1, 38 * h);
      c.x += (to - c.x) * k;
      c.y += (fit(hand.y, box.top + R, floor() - R) - c.y) * k;
      c.vx = (c.x - wasX) / h;
      c.turn += (clamp(c.vx / 900, -0.5, 0.5) - c.turn) * Math.min(1, 14 * h);
      if (hand.x < right + 4 || c.x < right - 3) return;
      if (!c.bad) {
        c.y += (slotY() - c.y) * k;
        if (Math.abs(c.y - slotY()) < 6) enter(c);
      } else if (c.flat < 0.05 && wasX < right - 3.2) {
        thud(c.y, 420);
        c.flat = 0.6;
      }
    };

    return {
      resize(b) {
        const old = box;
        const from = { a: start(), b: face(), f: floor() };
        box = b;
        lay();
        dust = [];
        all.forEach((c, i) => {
          if (!placed || !touched || old.side !== b.side) {
            Object.assign(c, home(i), { vx: 0, vy: 0, turn: 0, spin: 0 });
            c.mode = "free";
            return;
          }
          const t = (c.x - from.a) / Math.max(1, from.b - from.a);
          c.x = fit(start() + t * (face() - start()), start() + R, face() - R);
          c.y = fit(floor() - (from.f - c.y), box.top + R, floor() - R);
          c.mode = "free";
          c.vx = c.vy = 0;
          c.asleep = false;
        });
        placed = true;
      },
      step(h) {
        all.forEach((c, i) => {
          c.flat = Math.max(0, c.flat - h * 7);
          if (c === held) follow(c, h);
          else if (c.mode === "home") {
            const to = home(i);
            const k = Math.min(1, 12 * h);
            c.x += (to.x - c.x) * k;
            c.y += (to.y - c.y) * k;
            c.turn -= c.turn * k;
            if (Math.hypot(to.x - c.x, to.y - c.y) > 0.4) return;
            Object.assign(c, to, { turn: 0, spin: 0, vx: 0, vy: 0 });
            c.mode = "free";
            c.asleep = true;
            c.face = i >> 1;
          } else if (c.mode !== "free") through(c, h);
          else if (!c.asleep) free(c, h);
        });
        // The rule looks at what is coming, not at how fast or from where.
        const risk = all.some(
          (c) =>
            c.bad &&
            c.mode === "free" &&
            c.x > face() - 74 &&
            (c === held || (c.flying && c.vx > 0)),
        );
        shutFor = risk ? 0.45 : Math.max(0, shutFor - h);
        const want = shutFor > 0 ? 1 : 0;
        shut = clamp(shut + (want ? 16 : -5) * h, 0, 1);
        gulpIn = Math.max(0, gulpIn - h * 4);
        gulpOut = Math.max(0, gulpOut - h * 4);
        for (const b of bricks) {
          if (!b.in && !b.v) continue;
          b.v += (-b.in * 1500 - b.v * 17) * h;
          b.in = clamp(b.in + b.v * h, -4, 7);
          if (Math.abs(b.in) < 0.05 && Math.abs(b.v) < 4) b.in = b.v = 0;
        }
        dust = blow(dust, floor(), h);
      },
      busy: () =>
        dust.length > 0 ||
        shut > 0 ||
        gulpIn + gulpOut > 0 ||
        bricks.some((b) => b.in !== 0 || b.v !== 0) ||
        all.some((c) => c.mode !== "free" || !c.asleep || c.flat > 0),
      dirty: () => touched,
      reset() {
        held = null;
        touched = false;
        for (const c of all) {
          c.mode = "home";
          c.flying = false;
          c.stop = 0;
        }
      },
      spot(id) {
        const c = all[ids.indexOf(id)];
        return c?.mode === "free" ? { x: c.x, y: c.y } : null;
      },
      grab(id, at) {
        const c = all[ids.indexOf(id)];
        if (!c || c.mode !== "free") return;
        wakeAll();
        touched = true;
        held = c;
        c.flying = false;
        c.stop = 0;
        grip = { x: at.x - c.x, y: at.y - c.y };
        hand = { x: c.x, y: c.y };
      },
      move(at) {
        hand = { x: at.x - grip.x, y: at.y - grip.y };
      },
      drop({ vx, vy }) {
        const c = held;
        held = null;
        if (c) launch(c, vx, vy);
      },
      tap(id) {
        const c = all[ids.indexOf(id)];
        if (c?.mode === "free") aim(c);
      },
      arrow(id, dx, dy) {
        const c = all[ids.indexOf(id)];
        if (c?.mode !== "free" || dy > 0) return false;
        if (dx > 0) aim(c);
        else launch(c, dx * 260, box.side ? -380 : -150);
        return true;
      },
      draw(g) {
        art ??= wallArt(ink);
        const pics = art;
        const x0 = face();
        const y0 = slotY() - slotH() / 2;
        const show = (c: Commit) => {
          const set = c.bad ? pics.bad : pics.good;
          const pic = set[c.face % set.length];
          if (!pic) return;
          const dx = c.flat * 5;
          stamp(g, pic, c.x + dx, c.y, {
            turn: c.turn,
            // Flat against the wall whichever way it is turned.
            sx: 1 - c.flat * 0.35 * Math.abs(Math.cos(c.turn)),
            sy: 1 - c.flat * 0.35 * Math.abs(Math.sin(c.turn)),
          });
        };
        // the ground, and the dark inside of the slot
        block(g, start(), floor(), x0 - start(), 2, ink.line);
        block(g, x0 + 2, y0, THICK - 4, slotH(), ink.night);
        for (const c of all) if (c.mode === "slot") show(c);
        const back = x0 + THICK;
        if (box.side) {
          pipe(g, ink, back + 15, floor() - 18, 0, -1, 30, 26, gulpIn * 6);
          pipe(g, ink, box.left + 20, box.top + 12, 0, 1, 34, 14, gulpOut * 6);
        } else {
          const wide = box.low ? 34 : 38;
          pipe(g, ink, back + 8, slotY(), -1, 0, wide, 24, gulpIn * 6);
          pipe(g, ink, start(), slotY(), 1, 0, wide, 14, gulpOut * 6);
        }
        for (const b of bricks)
          brick(g, ink, b.x + b.in, b.y, b.w, b.h, b.shade);
        gate(g, ink, x0, y0, slotH(), shut, (bricks[0]?.in ?? 0) * 0.5);
        for (const c of all)
          if (c.mode !== "slot" && c.mode !== "pipe" && c !== held) show(c);
        if (held) show(held);
        drawDust(g, ink, dust);
      },
    };
  },
};
