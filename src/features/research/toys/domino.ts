/**
 * Beside the post about runs that survive a crash: a row of dominoes. Push
 * one and the run goes; hold one and it stops there. What has fallen stays
 * fallen, a small flag marks the place, and the next push goes on from it.
 * Sweep back over the fallen ones and they stand up again.
 */
import { clamp } from "@/engine/math";
import { createRng } from "@/engine/rng";
import {
  block,
  nook,
  rope,
  sprite,
  stamp,
  type InkName,
  type Sprite,
} from "./pen";
import type { Box, Point, ToyModule } from "./types";

const COLOURS = [
  "coral",
  "amber",
  "lime",
  "mint",
  "cyan",
  "sky",
  "lilac",
  "rose",
] as const satisfies readonly InkName[];
export const COUNT = COLOURS.length;
/** Gravity on a domino, as a turn: low enough for a hand to catch the run. */
const PULL = 46;
const KICK = 2.7;
const FLAT = Math.PI / 2;

interface Domino {
  /** The middle of its foot. */
  x: number;
  /** Its lean; to the right is positive. */
  a: number;
  v: number;
  /** Seconds until it stands up by itself; -1: it doesn't. */
  rise: number;
  /** Saved: it lies where it lies and pushes nothing any more. */
  soft: boolean;
  was: number;
  /** The most it can lean to the left and to the right: flat, or a wall. */
  far: [number, number];
}

/** The physics of the row, apart from hands and drawing. */
export function makeRow(land: (d: Domino, hard: number) => void) {
  const all: Domino[] = COLOURS.map(() => ({
    x: 0,
    a: 0,
    v: 0,
    rise: -1,
    soft: false,
    was: 0,
    far: [FLAT, FLAT],
  }));
  const row = {
    all,
    tall: 38,
    thick: 10,
    held: null as Domino | null,
    /** Where the hand wants the held one. */
    aim: 0,
    awake: false,
    quiet: 0,
    /** Past this lean a domino falls by itself. */
    tip: () => Math.atan2(row.thick, row.tall),
    wake() {
      row.awake = true;
      row.quiet = 0;
    },
    /** Lets the ones that lean here lie as they are. */
    save() {
      for (const d of all)
        if (d !== row.held && d.rise < 0 && Math.abs(d.a) > row.tip())
          d.soft = true;
    },
    step,
  };
  const driven = (d: Domino) => d === row.held || d.rise === 0;

  /** `l` leans right against `r`; for the other way both are mirrored. */
  const meet = (l: Domino, r: Domino, m: 1 | -1) => {
    const la = l.a * m;
    const ra = r.a * m;
    const { tall, thick } = row;
    // From the foot `r` turns on to the top corner of `l`.
    const turnsOn = ra >= 0 ? thick / 2 : -thick / 2;
    const dx = (l.x - r.x) * m + thick / 2 - turnsOn + tall * Math.sin(la);
    const dy = tall * Math.cos(la);
    const deep = dx * Math.cos(ra) - dy * Math.sin(ra) + (ra >= 0 ? thick : 0);
    if (deep <= 0) return;
    let wl = driven(l) ? 0 : 1;
    let wr = driven(r) ? 0 : 1;
    if (l.soft && !r.soft) wr = 0;
    if (r.soft && !l.soft) wl = 0;
    const armL = tall * Math.cos(la - ra);
    const armR = dx * Math.sin(ra) + dy * Math.cos(ra);
    const mass = wl * armL * armL + wr * armR * armR;
    if (mass < 1) return;
    const push = deep / mass;
    l.a -= push * wl * armL * m;
    r.a += push * wr * armR * m;
    const speed = (l.v * armL - r.v * armR) * m;
    if (speed <= 0) return;
    const hit = (speed * 1.08) / mass;
    l.v -= hit * wl * armL * m;
    r.v += hit * wr * armR * m;
  };

  function step(h: number) {
    if (!row.awake && !row.held) return;
    const tip = row.tip();
    for (const d of all) {
      if (d.rise > 0) d.rise = Math.max(0, d.rise - h);
      const from = d.a;
      if (d === row.held) {
        d.a += (row.aim - d.a) * Math.min(1, 34 * h);
        d.v = clamp((d.a - from) / h, -14, 14);
        continue;
      }
      if (d.rise === 0) {
        // Up with a little swing past the middle.
        d.v += (-d.a * 330 - d.v * 25) * h;
        d.a += d.v * h;
        if (Math.abs(d.a) < 0.006 && Math.abs(d.v) < 0.15) {
          d.a = d.v = 0;
          d.rise = -1;
        }
        continue;
      }
      const side = Math.sign(d.a);
      d.v += side * PULL * Math.sin(Math.abs(d.a) - tip) * h;
      d.v = clamp(d.v - d.v * 0.5 * h, -16, 16);
      d.a += d.v * h;
      // From one edge of its foot to the other: a knock each time.
      if (side && Math.sign(d.a) !== side) d.v *= 0.5;
      if (Math.abs(d.a) < 0.006 && Math.abs(d.v) < 0.14) d.a = d.v = 0;
      if (Math.abs(d.a) < tip) d.soft = false;
    }
    for (let n = 0; n < 6; n++)
      for (let i = 1; i < all.length; i++) {
        const l = all[i - 1];
        const r = all[i];
        if (!l || !r) continue;
        if (l.a + r.a >= 0) meet(l, r, 1);
        else meet(r, l, -1);
      }
    for (const d of all) {
      const most = d.far[d.a < 0 ? 0 : 1];
      if (Math.abs(d.a) < most) continue;
      d.a = Math.sign(d.a) * most;
      if (d.v * d.a <= 0) continue;
      if (Math.abs(d.v) > 3 && most === FLAT) land(d, Math.abs(d.v));
      d.v = Math.abs(d.v) > 2 ? d.v * -0.24 : 0;
    }
    row.quiet += h;
    if (row.quiet < 0.12) return;
    row.quiet = 0;
    const still = all.every((d) => d.rise < 0 && Math.abs(d.a - d.was) < 0.003);
    for (const d of all) d.was = d.a;
    if (!still) return;
    row.save();
    for (const d of all) d.v = 0;
    row.awake = all.some((d) => !d.soft && d !== row.held && d.a !== 0);
  }
  return row;
}

interface Dust extends Point {
  vx: number;
  t: number;
}

export const toy: ToyModule = {
  handles: [{ id: "row", label: "row" }],
  make({ ink }) {
    const rng = createRng(8);
    let box: Box = {
      side: false,
      low: false,
      left: 0,
      right: 294,
      top: 0,
      bottom: 66,
    };
    let dust: Dust[] = [];
    const row = makeRow((d, hard) => {
      for (let i = 0; i < 4 && dust.length < 24; i++)
        dust.push({
          x: clamp(
            d.x + Math.sign(d.a) * row.tall * (0.4 + rng() * 0.6),
            box.left + 3,
            box.right - 3,
          ),
          y: rng() * 3,
          vx: (rng() - 0.5) * 14 * hard,
          t: 0.2 + rng() * 0.25,
        });
    });
    const { all } = row;
    /** All there are; a narrow desk has room for fewer. */
    const spares = [...all];
    let art: Sprite[] = [];
    /** The way the run goes, and how the hand is on it. */
    let way: 1 | -1 = 1;
    let sweeping = false;
    let from = { x: 0, a: 0 };
    let handX = 0;
    const flag = { x: 0, v: 0, up: 0, upV: 0, sway: 0, swayV: 0, to: 0 };

    const floor = () => box.bottom - (box.low ? 5 : 7);
    const fallen = (d: Domino) => Math.abs(d.a) > row.tip();
    /** The row as the run meets it; always a copy, so it can be turned. */
    const order = () => (way > 0 ? [...all] : [...all].reverse());
    const gap = () => (all[1]?.x ?? 0) - (all[0]?.x ?? 0);
    /** The flag's place: before the first one that still stands. */
    const mark = () => {
      const line = order();
      const n = line.findIndex((d) => !fallen(d));
      const last = line.at(-1)?.x ?? 0;
      const x = n < 0 ? last + way * gap() : (line[n]?.x ?? 0);
      return x - (way * gap()) / 2;
    };
    const stand = (d: Domino, after = 0) => {
      d.rise = after;
      d.soft = false;
      row.wake();
    };
    const standAll = () => {
      // From the far end back, as each lies on the next.
      let n = 0;
      for (const d of order().reverse()) if (d.a !== 0) stand(d, 0.07 * n++);
    };
    const push = () => {
      const next = order().find((d) => !fallen(d) && d.rise < 0);
      if (!next) return false;
      next.v = way * KICK;
      next.a += way * 0.01;
      row.wake();
      return true;
    };
    const nearest = (at: Point) => {
      let best = all[0] ?? null;
      let least = Infinity;
      for (const d of all) {
        const sx = Math.sin(d.a) * row.tall;
        const sy = -Math.cos(d.a) * row.tall;
        const px = at.x - d.x;
        const py = at.y - floor();
        const t = clamp((px * sx + py * sy) / (row.tall * row.tall), 0, 1);
        const far = Math.hypot(px - sx * t, py - sy * t);
        if (far >= least) continue;
        least = far;
        best = d;
      }
      return best;
    };
    /** The hand goes over the row: back up, or over they go. */
    const sweep = (x: number) => {
      const go = Math.sign(x - handX);
      for (const d of all) {
        if (!go || (d.x - handX) * go < 0 || (x - d.x) * go < 0) continue;
        if (Math.abs(d.a) > row.tip()) {
          if (d.a * go < 0 && d.rise < 0) stand(d);
        } else if (d.rise < 0) {
          d.v = go * KICK * 1.3;
          d.a += go * 0.01;
          row.wake();
        }
      }
      handX = x;
    };
    const moving = () =>
      Math.abs(flag.to - flag.x) > 0.3 ||
      Math.abs(flag.v) > 2 ||
      flag.up > 0 ||
      Math.abs(flag.sway) > 0.02 ||
      Math.abs(flag.swayV) > 0.1;

    return {
      resize(b) {
        box = b;
        const w = b.right - b.left;
        const [tall, thick] = b.side
          ? [w < 200 ? 64 : 76, w < 150 ? 10 : w < 200 ? 12 : 14]
          : w < 230
            ? [28, 8]
            : w < 300
              ? [38, 10]
              : [44, 12];
        row.tall = b.low ? Math.min(28, tall) : tall;
        row.thick = thick;
        const n = !b.side || w > 290 ? COUNT : w < 200 ? 5 : 6;
        all.splice(0, all.length, ...spares.slice(0, n));
        // In the strip the last one falls flat, in the nook against the wall.
        const edge = b.side ? tall * 0.44 : row.tall + thick / 2 + 1;
        all.forEach((d, i) => {
          d.x = b.left + edge + ((w - edge * 2) * i) / (n - 1);
          const most = (room: number) =>
            Math.asin(Math.min(1, (room - thick / 2) / row.tall));
          d.far = [most(d.x - b.left), most(b.right - d.x)];
        });
        row.held = null;
        sweeping = false;
        art = [];
        dust = [];
        flag.to = flag.x = mark();
        flag.v = flag.up = flag.upV = 0;
        // Other gaps, other leans: let the fallen ones find theirs.
        if (all.some((d) => d.a !== 0)) row.wake();
      },
      step(h) {
        row.step(h);
        const to = mark();
        if (to !== flag.to) {
          flag.to = to;
          flag.upV = 90;
        }
        flag.v += ((flag.to - flag.x) * 300 - flag.v * 26) * h;
        flag.x += flag.v * h;
        flag.upV -= 900 * h;
        flag.up += flag.upV * h;
        if (flag.up <= 0) flag.up = flag.upV = 0;
        flag.swayV += (-flag.sway * 160 - flag.swayV * 7 - flag.v * 0.25) * h;
        flag.sway = clamp(flag.sway + flag.swayV * h, -0.6, 0.6);
        if (!dust.length) return;
        for (const d of dust) {
          d.x = clamp(d.x + d.vx * h, box.left + 2, box.right - 2);
          d.y += 26 * h;
          d.t -= h;
        }
        if (dust.some((d) => d.t <= 0)) dust = dust.filter((d) => d.t > 0);
      },
      busy: () => row.awake || dust.length > 0 || moving(),
      dirty: () => all.some((d) => Math.abs(d.a) > row.tip()),
      reset() {
        row.held = null;
        sweeping = false;
        standAll();
        way = 1;
      },
      spot: () => ({
        x: (box.left + box.right) / 2,
        y: floor() - row.tall / 2,
        w: box.right - box.left,
        h: row.tall + 8,
      }),
      grab(_, at) {
        const d = nearest(at);
        handX = at.x;
        row.wake();
        // One that lies is swept; one that stands or is falling is caught.
        sweeping = !d || d.soft || Math.abs(d.a) > 1;
        if (sweeping || !d) return;
        row.held = d;
        d.rise = -1;
        const calm = row.tip() * 0.4;
        from = { x: at.x, a: clamp(d.a, -calm, calm) };
        row.aim = from.a;
      },
      move(at) {
        if (sweeping) return sweep(at.x);
        const d = row.held;
        if (!d) return;
        row.wake();
        row.aim = clamp(from.a + (at.x - from.x) / (row.tall * 0.8), -1.3, 1.3);
        handX = at.x;
        if (Math.abs(row.aim) < (box.side ? 0.5 : 1.2)) return;
        // Laid right down: the hand slides off it and on along the row.
        way = row.aim > 0 ? 1 : -1;
        row.held = null;
        sweeping = true;
      },
      drop(hand) {
        const d = row.held;
        sweeping = false;
        if (!d) return;
        if (Math.abs(d.a) > row.tip()) way = d.a > 0 ? 1 : -1;
        // Held upright, it took the run's force: what leans on it is saved.
        else row.save();
        row.held = null;
        d.v = clamp(hand.vx / row.tall, -5, 5);
        if (Math.abs(d.v) > 1.8) way = d.v > 0 ? 1 : -1;
        row.wake();
      },
      tap() {
        if (!push()) standAll();
      },
      arrow(_, dx, dy) {
        if (dy) {
          if (dy < 0) standAll();
          return dy < 0;
        }
        if (!dx) return false;
        const last = order()
          .reverse()
          .find((d) => fallen(d) && d.rise < 0);
        if (!last) way = dx;
        if (dx === way) return push();
        if (last) stand(last);
        return true;
      },
      draw(g) {
        const u = 2;
        const { tall, thick } = row;
        if (!art.length) {
          const n = thick / u;
          const rows = Array.from({ length: tall / u }, (_, y) => {
            if (y === 0 || y === tall / u - 1) return "n".repeat(n);
            const pip = box.side
              ? y === tall / u / 2 || y === 8 || y === tall / u - 8
              : y % 5 === 3 && n > 4;
            const mid = (pip ? "n" : "c").repeat(Math.max(0, n - 4));
            return n > 3 ? `n${y < 3 ? "i" : "l"}${mid}dn` : "ncn";
          });
          art = COLOURS.map((name) =>
            sprite(
              rows,
              {
                n: ink.night,
                i: ink.ink,
                l: ink[name],
                c: ink[name],
                d: ink["tile-c"],
              },
              u,
            ),
          );
        }
        const y = floor();
        if (box.side) nook(g, box, tall + 46, ink);
        // the shelf, with a place marked for each
        const w = box.right - box.left;
        block(g, box.left, y, w, 2, ink["tile-c"]);
        block(g, box.left, y + 2, w, box.low ? 2 : 4, ink.line);
        for (const d of all)
          block(g, d.x - thick / 2, y + 2, thick, 2, ink.night);

        // the flag stands behind the row
        const foot = { x: flag.x, y: y - flag.up };
        const high = tall + (box.low ? 9 : 13);
        const top = {
          x: foot.x + Math.sin(flag.sway) * 8,
          y: Math.max(box.top + 2, foot.y - high),
        };
        rope(g, [foot, top], ink.dim, 2);
        const rowsUp = box.low ? 4 : 5;
        for (let i = 0; i < rowsUp; i++) {
          const long = (rowsUp - Math.abs(i * 2 - rowsUp + 1)) * 2 + 2;
          const fx = way > 0 ? top.x + 1 : top.x - 1 - long;
          block(g, fx, top.y + i * 2, long, 2, ink.lime);
        }

        // Each lies on the next, so the run's end is drawn first.
        const line = order();
        for (let i = line.length - 1; i >= 0; i--) {
          const d = line[i];
          const s = d && art[all.indexOf(d)];
          if (!d || !s) continue;
          const edge = d.a >= 0 ? thick / 2 : -thick / 2;
          if (d.a === 0) {
            stamp(g, s, d.x, y - tall / 2);
            continue;
          }
          // Its middle, turned round the edge of its foot.
          const sin = Math.sin(d.a);
          const cos = Math.cos(d.a);
          stamp(
            g,
            s,
            d.x + edge - edge * cos + (tall / 2) * sin,
            y - edge * sin - (tall / 2) * cos,
            { turn: d.a },
          );
        }
        for (const d of dust) block(g, d.x, y - 2 - d.y, 2, 2, ink.dim);
      },
    };
  },
};
