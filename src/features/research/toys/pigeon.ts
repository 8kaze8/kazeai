/**
 * Beside the HR automation post: requests as envelopes on a table. They are
 * flicked flat, like cards: they slide, spin, knock each other about and
 * tuck into a rack of pigeonholes. One that is in can be pulled out again.
 */
import { clamp } from "@/engine/math";
import { stamp, type Sprite } from "./pen";
import {
  disc,
  envelopes,
  hit,
  shadow,
  sizeOf,
  SPIN,
  type Letter,
} from "./pigeonArt";
import {
  cabinet,
  cabinetOf,
  depth,
  facing,
  handleOf,
  lip,
  rackOf,
  tuck,
  within,
  type Hole,
} from "./pigeonRack";
import type { Box, ToyModule } from "./types";

const FASTEST = 1100;
/** What the table takes from a slide and from a spin, per second. */
const RUB = 460;
const RUB_SPIN = 9;
/** However they lie by then, they stay so. */
const LONGEST = 3.6;
const IDS = ["a", "b", "c", "d", "e"];

export const toy: ToyModule = {
  handles: IDS.map((id, i) => ({ id, label: "envelope", n: i + 1 })),
  make({ ink }) {
    let pics: Sprite[] = [];
    let dark: Sprite | null = null;
    let box: Box = {
      side: false,
      low: false,
      left: 92,
      right: 386,
      top: 2,
      bottom: 66,
    };
    const all = IDS.map((): Letter => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      turn: 0,
      spin: 0,
      hole: -1,
      behind: false,
      out: false,
      still: true,
      goal: -1,
    }));
    let some: Letter[] = [];
    let holes: Hole[] = [];
    let held: Letter | null = null;
    /** The hand, and the point of the paper it holds (from its middle). */
    let hand = { x: 0, y: 0 };
    let grip = { x: 0, y: 0 };
    let homing = false;
    let touched = false;
    let placed = false;
    let age = 0;

    const size = () => sizeOf(box);
    const hw = () => (size().w * size().cell) / 2;
    const hh = () => (size().h * size().cell) / 2;
    const half = () => ({ x: hw(), y: hh() });
    const fit = (v: number, a: number, b: number) =>
      clamp(v, a, Math.max(a, b));
    const count = () =>
      box.side ? Math.min(5, holes.length + 1) : box.low ? 3 : 4;
    const home = (i: number) => {
      const turn = [-0.12, 0.16, -0.2, 0.1, -0.08][i] ?? 0;
      if (box.side) {
        const per = Math.max(1, Math.floor((box.right - box.left) / 62));
        const row = Math.floor(i / per);
        const inRow = Math.min(per, some.length - row * per);
        const w = (box.right - box.left) / inRow;
        const x = box.left + w * ((i % per) + 0.5);
        return { x, y: box.bottom - 28 - row * 54, turn };
      }
      const end = cabinetOf(box).x - 10;
      const w = (end - box.left) / some.length;
      const mid = (box.top + box.bottom) / 2;
      const off = box.low ? 4 : 9;
      return {
        x: box.left + w * (i + 0.5),
        y: mid + (i % 2 ? -off : off),
        turn,
      };
    };
    const stop = (l: Letter) => {
      l.vx = l.vy = l.spin = 0;
      l.goal = -1;
      l.still = true;
    };
    const lay = () => {
      some.forEach((l, i) => {
        Object.assign(l, home(i), { hole: -1, out: false });
        stop(l);
      });
      homing = false;
    };
    const act = () => {
      touched = true;
      homing = false;
      age = 0;
    };
    const taken = (n: number) => some.some((l) => l !== held && l.hole === n);
    /** The speed into the rack, and the axis it is on. */
    const inward = (l: Letter) => (box.side ? -l.vy : l.vx);
    const setInward = (l: Letter, v: number) => {
      if (box.side) l.vy = -v;
      else l.vx = v;
      l.still = false;
    };
    const rack = (l: Letter) => {
      const n = l.goal >= 0 ? l.goal : facing(l, box, holes, taken);
      const hole = holes[n];
      if (!hole) return;
      const full = taken(n);
      const c = Math.abs(Math.cos(l.turn));
      const s = Math.abs(Math.sin(l.turn));
      const ahead = box.side ? hh() * c + hw() * s : hw() * c + hh() * s;
      const deep = depth(l, box, ahead);
      if (l.out) {
        if (deep <= 0) l.out = false;
        else if (inward(l) > -170) setInward(l, -170);
        return;
      }
      if (deep <= 0) return;
      l.goal = -1;
      const v = Math.max(0, inward(l));
      hole.v += clamp(v, 60, 700) * 0.16;
      if (!full) {
        l.hole = n;
        l.behind = false;
        l.still = false;
        setInward(l, clamp(v, 120, 520));
        return;
      }
      for (const o of some)
        if (o.hole === n) {
          setInward(o, clamp(v * 0.45, 40, 260));
          o.spin += clamp(l.spin, -6, 6) + 3;
        }
      l.out = true;
      l.spin = clamp(-l.spin * 0.7 + (l.spin < 0 ? 4 : -4), -SPIN, SPIN);
      setInward(l, -Math.max(210, v * 0.45));
    };
    const slide = (l: Letter, h: number) => {
      const v = Math.hypot(l.vx, l.vy);
      const k = v > FASTEST ? FASTEST / v : 1;
      const left = Math.max(0, 1 - (RUB * h) / Math.max(v, 1e-6)) * k;
      l.vx *= left;
      l.vy *= left;
      const to = holes[l.goal]?.tuck;
      if (to) {
        // Sent by a tap: whatever it brushes, it gets there.
        const far = Math.hypot(to.x - l.x, to.y - l.y) || 1;
        const go = Math.max(150, Math.hypot(l.vx, l.vy));
        l.vx = ((to.x - l.x) / far) * go;
        l.vy = ((to.y - l.y) / far) * go;
      }
      const s = clamp(l.spin, -SPIN, SPIN);
      const slow = RUB_SPIN * h;
      l.spin = Math.abs(s) < slow ? 0 : s - Math.sign(s) * slow;
      l.x += l.vx * h;
      l.y += l.vy * h;
      l.turn += l.spin * h;
      if (!l.vx && !l.vy && !l.spin) l.still = true;
    };
    const edges = (l: Letter) => {
      const r = hh();
      const wall = (
        px: number,
        py: number,
        nx: number,
        ny: number,
        d: number,
      ) => {
        if (d <= 0) return;
        l.x += nx * d;
        l.y += ny * d;
        const c = hit(l, half(), px, py, nx, ny);
        if (c.at < 0) c.take((-c.at * 1.45) / c.give);
      };
      for (const i of [0, 1]) {
        const p = disc(l, half(), i);
        wall(p.x - r, p.y, 1, 0, box.left - (p.x - r));
        wall(p.x + r, p.y, -1, 0, p.x + r - box.right);
        wall(p.x, p.y - r, 0, 1, box.top - (p.y - r));
        wall(p.x, p.y + r, 0, -1, p.y + r - box.bottom);
      }
    };
    const knock = (a: Letter, b: Letter) => {
      const d = hh() * 2;
      if (Math.hypot(b.x - a.x, b.y - a.y) > hw() * 2 + 2) return;
      for (const i of [0, 1])
        for (const j of [0, 1]) {
          const p = disc(a, half(), i);
          const q = disc(b, half(), j);
          const dx = q.x - p.x || 0.01;
          const dy = q.y - p.y;
          const far = Math.hypot(dx, dy);
          if (far >= d - 0.05) continue;
          const nx = dx / far;
          const ny = dy / far;
          // The hand, or a tap's aim, is stronger than an envelope.
          const sa = a === held || a.goal >= 0;
          const sb = b === held || b.goal >= 0;
          const wa = sa === sb ? 0.5 : sa ? 0 : 1;
          const gap = Math.min(d - far, 1.2);
          a.x -= nx * gap * wa;
          a.y -= ny * gap * wa;
          b.x += nx * gap * (1 - wa);
          b.y += ny * gap * (1 - wa);
          if (gap > 0.3) a.still = b.still = false;
          const mx = (p.x + q.x) / 2;
          const my = (p.y + q.y) / 2;
          const ca = hit(a, half(), mx, my, nx, ny);
          const cb = hit(b, half(), mx, my, nx, ny);
          const into = cb.at - ca.at;
          if (into >= 0) continue;
          const give = (wa ? ca.give : 0) + (wa < 1 ? cb.give : 0);
          const push = (-into * 1.5) / give;
          if (wa) ca.take(-push);
          if (wa < 1) cb.take(push);
        }
    };
    /** Held at one point, the paper drags behind and swings round it. */
    const follow = (l: Letter, h: number) => {
      const c = Math.cos(l.turn);
      const s = Math.sin(l.turn);
      const rx = grip.x * c - grip.y * s;
      const ry = grip.x * s + grip.y * c;
      const k = Math.min(1, 42 * h);
      const x = l.x;
      const y = l.y;
      l.x += (fit(hand.x - rx, box.left + hw(), box.right - hw()) - x) * k;
      l.y += (fit(hand.y - ry, box.top + hh(), box.bottom - hh()) - y) * k;
      l.vx = clamp((l.x - x) / h, -FASTEST, FASTEST);
      l.vy = clamp((l.y - y) / h, -FASTEST, FASTEST);
      const v = Math.hypot(l.vx, l.vy) + 60;
      l.spin += (((rx * l.vy - ry * l.vx) / v) * 9 - l.spin * 7) * h;
      l.turn += l.spin * h;
    };
    const goHome = (h: number) => {
      const k = Math.min(1, 11 * h);
      let far = 0;
      some.forEach((l, i) => {
        const to = home(i);
        l.x += (to.x - l.x) * k;
        l.y += (to.y - l.y) * k;
        l.turn += (to.turn - l.turn) * k;
        far = Math.max(far, Math.hypot(to.x - l.x, to.y - l.y));
      });
      if (far < 0.4) lay();
    };
    const pop = (l: Letter) => {
      const side = l.hole % 2 ? 1 : -1;
      l.hole = -1;
      l.out = true;
      setInward(l, box.side ? -430 : -390);
      l.spin = side * 5;
      if (box.side) l.vx = side * 50;
    };
    /** Flicked at the nearest free pigeonhole, or at a full one. */
    const aim = (l: Letter) => {
      const free = holes.filter((_, n) => !taken(n));
      const far = (q: Hole) => Math.hypot(q.tuck.x - l.x, q.tuck.y - l.y);
      const to = (free.length ? free : holes).reduce((a, b) =>
        far(b) < far(a) ? b : a,
      );
      l.goal = holes.indexOf(to);
      // On its way out it turns round: it can't be sent both ways at once.
      l.out = false;
      const d = far(to) || 1;
      const v = Math.min(FASTEST, Math.sqrt(2 * RUB * d) + 170);
      l.vx = ((to.tuck.x - l.x) / d) * v;
      l.vy = ((to.tuck.y - l.y) / d) * v;
      l.spin = l.y < to.tuck.y ? 5 : -5;
      l.still = false;
    };
    const get = (id: string) => some[IDS.indexOf(id)];
    return {
      resize(b) {
        const old = box;
        box = b;
        held = null;
        const had = some.length;
        holes = rackOf(box, half());
        some = all.slice(0, count());
        pics = [];
        if (!placed || !touched || old.side !== b.side) lay();
        else {
          const kx = (b.right - b.left) / Math.max(1, old.right - old.left);
          const ky = (b.bottom - b.top) / Math.max(1, old.bottom - old.top);
          some.forEach((l, i) => {
            stop(l);
            l.out = false;
            const hole = holes[l.hole];
            if (hole)
              return Object.assign(l, hole.tuck, { turn: 0, behind: true });
            if (l.hole >= 0 || i >= had) Object.assign(l, home(i));
            l.hole = -1;
            const x = b.left + (l.x - old.left) * kx;
            const y = b.top + (l.y - old.top) * ky;
            l.x = fit(x, b.left + hw(), b.right - hw());
            l.y = fit(y, b.top + hh(), b.bottom - hh());
            // One look at the walls, the rack and the others.
            l.still = false;
          });
          age = 0;
        }
        placed = true;
      },
      step(h) {
        if (homing) return goHome(h);
        age = held ? 0 : age + h;
        for (const q of holes) {
          if (!q.push && !q.v) continue;
          q.v += (-q.push * 1500 - q.v * 20) * h;
          q.push = clamp(q.push + q.v * h, -3, 5);
          if (Math.abs(q.push) < 0.05 && Math.abs(q.v) < 4) q.push = q.v = 0;
        }
        for (const l of some) {
          if (l === held) follow(l, h);
          else if (l.still) continue;
          else if (l.hole >= 0) {
            const hole = holes[l.hole];
            if (hole && tuck(l, hole, h)) stop(l);
          } else {
            slide(l, h);
            rack(l);
          }
        }
        for (let i = 0; i < some.length; i++)
          for (let j = i + 1; j < some.length; j++) {
            const a = some[i];
            const b = some[j];
            if (!a || !b || a.hole >= 0 || b.hole >= 0) continue;
            if (a.still && b.still) continue;
            knock(a, b);
          }
        for (const l of some) if (l !== held && l.hole < 0) edges(l);
        if (age > LONGEST)
          for (const l of some) if (l.hole < 0 && !l.out) stop(l);
      },
      busy: () =>
        homing ||
        some.some((l) => !l.still && l !== held) ||
        holes.some((q) => q.push !== 0 || q.v !== 0),
      dirty: () => touched,
      reset() {
        held = null;
        touched = false;
        homing = true;
        for (const l of some) {
          l.hole = l.goal = -1;
          l.out = false;
          // The short way round to lying straight.
          l.turn -= Math.round(l.turn / (Math.PI * 2)) * Math.PI * 2;
        }
      },
      spot(id) {
        const l = get(id);
        if (!l) return null;
        const hole = holes[l.hole];
        return hole ? handleOf(hole, box) : { x: l.x, y: l.y };
      },
      grab(id, at) {
        const l = get(id);
        if (!l) return;
        act();
        held = l;
        l.goal = -1;
        l.hole = -1;
        l.out = false;
        l.still = false;
        const c = Math.cos(l.turn);
        const s = Math.sin(l.turn);
        const dx = at.x - l.x;
        const dy = at.y - l.y;
        grip = {
          x: clamp(dx * c + dy * s, 2 - hw(), hw() - 2),
          y: clamp(dy * c - dx * s, 2 - hh(), hh() - 2),
        };
        hand = at;
      },
      move(at) {
        hand = at;
      },
      drop({ vx, vy }) {
        const l = held;
        held = null;
        if (!l) return;
        act();
        l.vx = vx;
        l.vy = vy;
        // A flick always gives a little spin, as from a wrist.
        const v = Math.hypot(vx, vy);
        if (v > 150) l.spin += clamp(v / 160, 0, 6) * (grip.y > 0 ? -1 : 1);
        l.still = false;
      },
      tap(id) {
        const l = get(id);
        if (!l) return;
        act();
        if (l.hole >= 0) pop(l);
        else aim(l);
      },
      arrow(id, dx, dy) {
        const l = get(id);
        if (!l) return false;
        act();
        if (l.hole >= 0) pop(l);
        else {
          l.goal = -1;
          l.vx = dx * 330;
          l.vy = dy * 330;
          l.spin = (dx || dy) * 5;
          l.still = false;
        }
        return true;
      },
      draw(g) {
        const { w, h, cell } = size();
        if (!pics.length) {
          pics = envelopes(ink, w, h, cell);
          dark = shadow(ink, w, h, cell);
        }
        const show = (l: Letter) => {
          const pic = pics[all.indexOf(l)];
          if (!pic) return;
          const up = l === held ? 3 : 0;
          if (dark)
            stamp(g, dark, l.x + 1 + up, l.y + 2 + up, {
              turn: l.turn,
              alpha: 0.55,
            });
          stamp(g, pic, l.x, l.y - up, { turn: l.turn });
        };
        cabinet(g, ink, cabinetOf(box), holes);
        holes.forEach((q, i) => {
          const l = some.find((o) => o.hole === i && o.behind);
          if (l) within(g, q, () => show(l));
          lip(g, ink, q, i);
        });
        for (const l of some)
          if (l !== held && !(l.hole >= 0 && l.behind)) show(l);
        if (held) show(held);
      },
    };
  },
};
