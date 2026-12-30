/**
 * Beside the workflow tools post: six small boxes and two patch cables. A
 * plug holds on, then pops out; the cable swings with its weight; near a free
 * socket the plug snaps in and one light runs to the other end. The cables
 * themselves can be plucked.
 */
import { clamp } from "@/engine/math";
import {
  BEADS,
  centre,
  drawCable,
  ENDS,
  middle,
  nearest,
  seat,
  strain,
  tug,
  DEEP,
  type Hand,
  neck,
  next,
  PLUG,
  tip,
  type Cable,
  type Node,
} from "./cablesBody";
import { CABLES, nodeArt, plugArt, type NodeArt } from "./cablesArt";
import {
  bounce,
  calmed,
  carry,
  fastest,
  kick,
  lay,
  makeCord,
  put,
  swing,
} from "./cord";
import { stamp, type Sprite } from "./pen";
import type { Box, Point, ToyModule } from "./types";

const H = 1 / 240;
const NODES = 6;
/** The pull that gets a plug out. */
const POP = 20;
const LIGHT = 330;
const START = [
  [0, 2],
  [3, 5],
] as const;

export const toy: ToyModule = {
  // The plugs come last: where they meet a cable, the plug is on top.
  nudge: "plug1",
  handles: [
    { id: "cable1", label: "cable", n: 1 },
    { id: "cable2", label: "cable", n: 2 },
    { id: "plug1", label: "plug", n: 1 },
    { id: "plug2", label: "plug", n: 2 },
    { id: "plug3", label: "plug", n: 3 },
    { id: "plug4", label: "plug", n: 4 },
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
    const nodes: Node[] = Array.from({ length: NODES }, () => ({
      x: 0,
      y: 0,
      dx: { at: 0, v: 0 },
      dy: { at: 0, v: 0 },
      flash: 0,
    }));
    const cables: Cable[] = START.map(([a, b]) => ({
      beads: makeCord(BEADS),
      in: [a, b],
      len: 100,
      hum: { at: 0, v: 0 },
      light: null,
      back: false,
      fly: 0,
    }));
    let hand: Hand | null = null;
    let quiet = 0;
    let placed = false;
    let wide = 18;
    let tall = 12;
    let boxes: NodeArt[] | null = null;
    let plugs: Sprite[] | null = null;

    const find = (id: string) => {
      const n = Number(id.slice(-1)) - 1;
      const plug = id.startsWith("plug");
      const c = cables[plug ? n >> 1 : n] as Cable;
      return { c, e: plug ? ((n % 2) as 0 | 1) : null };
    };
    const pluck = (c: Cable, v: number) => {
      c.hum.v += clamp(v, -900, 900);
      if (c.in[0] !== null && c.in[1] !== null) c.light ??= 0;
    };
    const plugIn = (c: Cable, e: 0 | 1, s: number) => {
      const n = nodes[s];
      if (!n) return;
      c.in[e] = s;
      c.fly = 0;
      tip(c, e).give = neck(c, e).give = 0;
      n.dy.v -= 150;
      n.dx.v += clamp((hand?.vx ?? 0) * 0.2, -90, 90);
      n.flash = 0.5;
      if (c.in[e ? 0 : 1] === null) return;
      c.light = 0;
      c.back = e === 1;
    };
    const popOut = (c: Cable, e: 0 | 1, ux: number, uy: number) => {
      const n = nodes[c.in[e] ?? -1];
      if (n) {
        n.dx.v -= ux * 190;
        n.dy.v -= uy * 150;
      }
      c.in[e] = null;
      c.light = null;
      // The jerk runs down the cable.
      for (const b of c.beads)
        if (b.give === 1) kick(b, ux * 160, uy * 120 - 60, H);
    };
    const letGo = () => {
      const was = hand;
      hand = null;
      if (!was) return;
      const { cable: c, end: e } = was;
      if (e === null) {
        middle(c).give = 1;
        return;
      }
      if (c.in[e] !== null) return;
      tip(c, e).give = neck(c, e).give = 0.5;
      const s = nearest(nodes, cables, centre(c, e), 24, was.left);
      if (s !== null) plugIn(c, e, s);
    };
    const take = (c: Cable, e: 0 | 1 | null, at: Point) => {
      letGo();
      const p = e === null ? middle(c) : centre(c, e);
      hand = {
        cable: c,
        end: e,
        at,
        from: at,
        grip: { x: at.x - p.x, y: at.y - p.y },
        vx: 0,
        vy: 0,
        tilt: 0,
        left: null,
        auto: null,
        age: 0,
      };
      if (e === null) middle(c).give = 0;
      else tip(c, e).give = neck(c, e).give = 0;
    };
    const move = (at: Point) => {
      if (!hand) return;
      hand.at = at;
      const { cable: c, end: e } = hand;
      if (e === null || c.in[e] === null) return;
      const dx = at.x - hand.from.x;
      const dy = at.y - hand.from.y;
      const d = Math.hypot(dx, dy);
      if (d < POP) return;
      hand.left = c.in[e];
      popOut(c, e, dx / d, dy / d);
      const p = centre(c, e);
      hand.grip = { x: at.x - p.x, y: at.y - p.y };
      hand.vx = (dx / d) * 420;
      hand.vy = (dy / d) * 420;
    };

    /** A held plug that is out: it follows the hand and feels the sockets. */
    const lead = (o: Hand, e: 0 | 1, h: number) => {
      const c = o.cable;
      const p = centre(c, e);
      o.grip.x -= o.grip.x * 7 * h;
      o.grip.y -= o.grip.y * 7 * h;
      let x = clamp(o.at.x - o.grip.x, box.left + 10, box.right - 10);
      let y = clamp(o.at.y - o.grip.y, box.top + 11, box.bottom - 11);
      const old = nodes[o.left ?? -1];
      if (old && Math.hypot(seat(old).x - x, seat(old).y - y) > 25)
        o.left = null;
      const s = nearest(nodes, cables, { x, y }, 20, o.left);
      const n = nodes[s ?? -1];
      if (n && s !== null) {
        // A magnet: the last bit goes by itself.
        const q = seat(n);
        x += (q.x - x) * 0.6;
        y += (q.y - y) * 0.6;
        if (Math.hypot(q.x - p.x, q.y - p.y) < 8) {
          plugIn(c, e, s);
          o.from = o.at;
          if (o.auto !== null) letGo();
          return;
        }
      }
      o.vx += ((x - p.x) * 2400 - o.vx * 60) * h;
      o.vy += ((y - p.y) * 2400 - o.vy * 60) * h;
      const lean = clamp(o.vx * 0.0012, -0.6, 0.6);
      o.tilt += (lean - o.tilt) * 14 * h;
      const cx = p.x + o.vx * h;
      const cy = p.y + o.vy * h;
      const sx = (Math.sin(o.tilt) * PLUG) / 2;
      const sy = (Math.cos(o.tilt) * PLUG) / 2;
      carry(tip(c, e), cx + sx, cy - sy);
      carry(neck(c, e), cx - sx, cy + sy);
    };
    /** What a tap does, done the way a hand would. */
    const ghost = (h: number) => {
      if (hand?.auto == null) return;
      hand.age += h;
      const { cable: c, end: e, at, auto } = hand;
      const n = nodes[auto];
      if (hand.age > 3 || e === null || !n) return letGo();
      if (c.in[e] !== null) return move({ x: at.x, y: at.y + 90 * h });
      const q = seat(n);
      const dx = q.x - at.x;
      // Under the sockets on its way, up into the right one at the end.
      const near = Math.abs(dx) < 16;
      const dy = q.y + (near ? 0 : 12) - at.y;
      const d = Math.hypot(dx, dy);
      const go = Math.min(1, (430 * h) / (d || 1));
      move({ x: at.x + dx * go, y: at.y + dy * go });
    };

    const sag = () => (box.side ? 40 : Math.max(5, box.bottom - 46));
    const wants = (c: Cable) => {
      const a = neck(c, 0);
      const b = neck(c, 1);
      const d = Math.max(12, Math.hypot(a.x - b.x, a.y - b.y));
      const held = hand?.cable === c && hand.end !== null;
      if (held || (c.in[0] !== null && c.in[1] !== null))
        return d + (2.67 * sag() ** 2) / d;
      return box.side ? 92 : 74;
    };
    const step = (h: number) => {
      ghost(h);
      let fast = 0;
      for (const n of nodes) {
        bounce(n.dx, 0, 900, 24, h);
        bounce(n.dy, 0, 900, 24, h);
        n.dx.at = clamp(n.dx.at, -4, 4);
        n.dy.at = clamp(n.dy.at, -1, 4);
        n.flash = Math.max(0, n.flash - h);
      }
      for (const c of cables) {
        for (const e of ENDS) {
          const n = nodes[c.in[e] ?? -1];
          if (n) {
            const s = strain(hand, c, e);
            n.dx.v += s.x * 50 * h * 6;
            n.dy.v += s.y * 50 * h * 6;
            const x = n.x + n.dx.at + s.x;
            const y = n.y - DEEP + n.dy.at + s.y;
            carry(tip(c, e), x - s.x * 0.5, y);
            carry(neck(c, e), x + s.x * 0.3, y + PLUG);
          } else if (hand?.cable === c && hand.end === e) lead(hand, e, h);
        }
        if (hand?.cable === c && hand.end === null) tug(hand, box);
        const want = wants(c);
        const a = neck(c, 0);
        const b = neck(c, 1);
        const far = Math.hypot(a.x - b.x, a.y - b.y);
        const loose = c.in[0] === null || c.in[1] === null;
        c.len += clamp(want - c.len, -260 * h, 700 * h);
        if (!loose || hand?.cable === c) c.len = Math.max(c.len, far + 3);
        swing(
          c.beads,
          h,
          {
            gap: c.len / (BEADS - 3),
            first: PLUG,
            last: PLUG,
            gravity: 1700,
            drag: 2.4,
            rounds: 14,
          },
          box,
          6,
        );
        bounce(c.hum, 0, 3000, 6, h);
        c.fly = Math.max(0, c.fly - h);
        if (c.fly > 0)
          for (const e of ENDS) {
            if (c.in[e] !== null) continue;
            const s = nearest(nodes, cables, centre(c, e), 13, null);
            if (s !== null) plugIn(c, e, s);
          }
        if (c.light !== null) {
          c.light += LIGHT * h;
          if (c.light >= c.len) {
            const n = nodes[c.in[c.back ? 0 : 1] ?? -1];
            if (n) {
              n.flash = 0.45;
              n.dy.v += 70;
            }
            c.light = null;
          }
        }
        fast = Math.max(fast, fastest(c.beads, h));
      }
      const still =
        !hand &&
        fast < 6 &&
        cables.every((c) => c.light === null && calmed(c.hum, 0, 0.2)) &&
        nodes.every(
          (n) => !n.flash && calmed(n.dx, 0, 0.1) && calmed(n.dy, 0, 0.1),
        );
      quiet = still ? quiet + h : 0;
    };
    /** Puts every plug and cable where it belongs, already at rest. */
    const settle = (old: Box) => {
      hand = null;
      for (const n of nodes) {
        n.dx.at = n.dx.v = n.dy.at = n.dy.v = 0;
        n.flash = 0;
      }
      for (const c of cables) {
        const spots = ENDS.map((e) => {
          const n = nodes[c.in[e] ?? -1];
          if (n) return { x: n.x, y: n.y - DEEP };
          const t = (tip(c, e).x - old.left) / (old.right - old.left);
          return {
            x: clamp(
              box.left + t * (box.right - box.left),
              box.left + 10,
              box.right - 10,
            ),
            y: box.bottom - PLUG - 6,
          };
        });
        const [a, b] = spots;
        if (!a || !b) continue;
        const down = (p: Point) => ({ x: p.x, y: p.y + PLUG });
        lay(c.beads.slice(1, -1), down(a), down(b));
        for (const q of c.beads) q.give = 1;
        for (const e of ENDS) {
          const p = e ? b : a;
          put(tip(c, e), p.x, p.y);
          tip(c, e).give = neck(c, e).give = c.in[e] === null ? 0.5 : 0;
        }
        c.hum = { at: 0, v: 0 };
        c.light = null;
        c.fly = 0;
        c.len = wants(c);
      }
      quiet = 0;
      for (let i = 0; i < 1200 && quiet < 0.12; i++) step(H);
    };
    const send = (c: Cable, e: 0 | 1, s: number | null) => {
      if (s === null) return false;
      take(c, e, centre(c, e));
      if (hand) hand.auto = s;
      quiet = 0;
      return true;
    };
    return {
      resize(b) {
        const old = placed ? box : b;
        placed = true;
        box = b;
        const cols = b.side ? 3 : NODES;
        const cell = (b.right - b.left) / cols;
        wide = Math.floor(Math.min(b.side ? 52 : 40, cell - 5) / 2);
        if (wide % 2 === 0) wide--;
        tall = b.side ? 15 : b.low ? 9 : 12;
        nodes.forEach((n, i) => {
          n.x = Math.round(b.left + cell * ((i % cols) + 0.5));
          const row = b.side && i >= cols ? 1 : 0;
          n.y = b.top + tall * 2 + (b.side ? 6 + row * 122 : 0);
        });
        boxes = null;
        settle(old);
      },
      step,
      busy: () => quiet < 0.1,
      dirty: () =>
        cables.some((c, i) => ENDS.some((e) => c.in[e] !== START[i]?.[e])),
      reset() {
        cables.forEach((c, i) => {
          const s = START[i];
          if (s) c.in = [s[0], s[1]];
        });
        settle(box);
        for (const c of cables) pluck(c, 260);
        quiet = 0;
      },
      spot(id) {
        const { c, e } = find(id);
        if (e !== null) return centre(c, e);
        const { x, y } = middle(c);
        return { x, y };
      },
      press(id, down) {
        const { c, e } = find(id);
        quiet = 0;
        if (!down) return;
        const n = e === null ? undefined : nodes[c.in[e] ?? -1];
        if (n) n.dy.v -= 50;
        else if (e === null) c.hum.v += 90;
      },
      grab(id, at) {
        const { c, e } = find(id);
        take(c, e, at);
        quiet = 0;
      },
      move,
      drop({ vx, vy }) {
        const was = hand;
        if (!was) return;
        const { cable: c, end: e } = was;
        const b = middle(c);
        const pull = b.y - (neck(c, 0).y + neck(c, 1).y) / 2 - sag();
        letGo();
        quiet = 0;
        if (e === null) return pluck(c, -pull * 40 + vy * 0.5 + 200);
        if (c.in[e] !== null) return;
        for (const q of [tip(c, e), neck(c, e)]) {
          put(q, q.x, q.y);
          kick(q, clamp(vx, -900, 900), clamp(vy, -700, 700), H);
        }
        if (Math.hypot(vx, vy) > 200) c.fly = 0.5;
      },
      tap(id) {
        const { c, e } = find(id);
        quiet = 0;
        if (e === null) pluck(c, 620);
        else send(c, e, next(nodes, cables, c, e, 1, true));
      },
      arrow(id, dx, dy) {
        const { c, e } = find(id);
        quiet = 0;
        if (e === null) {
          pluck(c, (dx || dy) * 520);
          for (const b of c.beads) if (b.give) kick(b, dx * 260, dy * 120, H);
          return true;
        }
        if (dx) return send(c, e, next(nodes, cables, c, e, dx, false));
        if (dy < 0)
          return (
            c.in[e] === null && send(c, e, next(nodes, cables, c, e, 1, true))
          );
        if (c.in[e] === null) return false;
        letGo();
        popOut(c, e, 0, 1);
        tip(c, e).give = neck(c, e).give = 0.5;
        return true;
      },
      draw(g) {
        boxes ??= nodeArt(ink, wide, tall);
        plugs ??= plugArt(ink);
        nodes.forEach((n, i) => {
          const art = boxes?.[i];
          if (!art) return;
          const lit = cables.some(
            (c) => c.in.includes(i) && !c.in.includes(null),
          );
          const s = n.flash > 0.12 ? art.flash : lit ? art.lit : art.off;
          stamp(g, s, n.x + n.dx.at, n.y - tall + n.dy.at);
        });
        const order = cables.map((c, i) => ({ c, i }));
        if (hand?.cable === cables[0]) order.reverse();
        for (const { c, i } of order) {
          drawCable(g, ink, c, ink[CABLES[i] ?? "coral"], plugs[i], box);
        }
      },
    };
  },
};
