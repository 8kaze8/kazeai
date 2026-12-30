/**
 * Beside the post about MCP: one heavy plug on a thick cable, and devices
 * that have nothing in common but their socket. The plug swings like a
 * weight; near a socket it is pulled in, and the device wakes in its own way
 * until it is lit and still. Pulled out, it runs down.
 */
import { clamp } from "@/engine/math";
import {
  calmed,
  carry,
  fastest,
  kick,
  lay,
  makeCord,
  put,
  swing,
  type Bead,
} from "./cord";
import { block, rope, stamp, type Sprite } from "./pen";
import {
  drawBox,
  drawDevice,
  LOW,
  plugArt,
  SINK,
  TALL,
  WIDE,
  type Device,
} from "./plugArt";
import {
  BEADS,
  closest,
  drawSpark,
  live,
  newHand,
  stiffen,
  type Hand,
  type Shake,
} from "./plugBody";
import type { Box, Point, ToyModule } from "./types";

const H = 1 / 240;
const COUNT = 4;
/** The plug is this much harder to move than a piece of its cable. */
const HEAVY = 0.2;
const POP = 26;
const MAGNET = 26;
const REEL = 260;
/** A device has done all its waking by then. */
const AWAKE = 1.9;

export const toy: ToyModule = {
  // The plug comes last: where it sits on a device, it is on top.
  nudge: "plug",
  handles: [
    ...Array.from({ length: COUNT }, (_, i) => ({
      id: `device${i + 1}`,
      label: "device",
      n: i + 1,
    })),
    { id: "plug", label: "plug" },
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
    const devices: Device[] = Array.from({ length: COUNT }, () => ({
      x: 0,
      on: false,
      t: 99,
      power: 0,
      turn: 0.4,
      spin: 0,
      open: { at: 0, v: 0 },
      dx: { at: 0, v: 0 },
      dy: { at: 0, v: 0 },
    }));
    const beads = makeCord(BEADS);
    const neck = beads[BEADS - 2] as Bead;
    const tip = beads[BEADS - 1] as Bead;
    const exit: Point = { x: 0, y: 0 };
    let count = COUNT;
    let cell = 2;
    let tall = TALL;
    /** The plug's length, and the cable's while it only hangs. */
    let long = 24;
    let home = 12;
    let len = 12;
    /** The device it is in. */
    let into: number | null = null;
    let hand: Hand | null = null;
    let shake: Shake | null = null;
    let fly = 0;
    let spark = 0;
    /** The device the loose plug is passing. */
    let passing = -1;
    let quiet = 1;
    let art: Sprite | null = null;

    const centre = (): Point => ({
      x: (neck.x + tip.x) / 2,
      y: (neck.y + tip.y) / 2,
    });
    const top = () => box.bottom - tall * cell;
    /** The plug's middle when it is in this device. */
    const seat = (d: Device): Point => ({
      x: d.x,
      y: top() + SINK * cell - long / 2,
    });
    const nearest = (p: Point, far: number, not: number | null) =>
      closest(devices.slice(0, count).map(seat), p, far, not);
    const loose = (yes: boolean) => {
      neck.give = tip.give = yes ? HEAVY : 0;
    };
    const plugIn = (i: number) => {
      const d = devices[i];
      if (!d) return;
      into = i;
      fly = 0;
      spark = 0.18;
      loose(false);
      d.on = true;
      d.t = 0;
      // All that weight lands on it, and the neighbours feel it.
      d.dy.v += 170;
      d.dx.v += clamp((hand?.vx ?? 0) * 0.35, -130, 130);
      devices.forEach((o, k) => {
        if (k !== i) o.dy.v -= 46 / Math.abs(k - i);
      });
    };
    const popOut = (ux: number, uy: number) => {
      const d = devices[into ?? -1];
      into = null;
      if (!d) return;
      d.on = false;
      d.t = 0;
      d.dx.v -= ux * 170;
      d.dy.v -= uy * 210;
    };
    /** How far the hand strains the plug while the socket holds it. */
    const strain = (): Point => {
      if (!hand || into === null) return { x: 0, y: 0 };
      const dx = hand.at.x - hand.from.x;
      const dy = hand.at.y - hand.from.y;
      const d = Math.hypot(dx, dy) || 1;
      const f = (7 * (1 - Math.exp(-d / 14))) / d;
      return { x: dx * f * 0.7, y: Math.min(1, dy * f) };
    };
    const letGo = () => {
      const was = hand;
      hand = null;
      if (!was || into !== null) return;
      loose(true);
      const i = was.auto === "out" ? null : nearest(centre(), 24, was.left);
      if (i !== null) plugIn(i);
    };
    const take = (at: Point, auto: Hand["auto"]) => {
      letGo();
      hand = newHand(at, centre(), auto);
      loose(false);
      fly = quiet = 0;
    };
    const move = (at: Point) => {
      if (!hand) return;
      hand.at = at;
      if (into === null) return;
      const dx = at.x - hand.from.x;
      const dy = at.y - hand.from.y;
      const d = Math.hypot(dx, dy);
      if (d < POP) return;
      hand.left = into;
      popOut(dx / d, dy / d);
      const p = centre();
      hand.grip = { x: at.x - p.x, y: at.y - p.y };
      hand.vx = (dx / d) * 380;
      hand.vy = (dy / d) * 380;
    };
    /** The plug in the hand: slow to follow, and it feels the sockets. */
    const lead = (o: Hand, h: number) => {
      const p = centre();
      const wide = 6 * cell;
      o.grip.x -= o.grip.x * 5 * h;
      o.grip.y -= o.grip.y * 5 * h;
      let x = clamp(o.at.x - o.grip.x, box.left + wide, box.right - wide);
      let y = clamp(
        o.at.y - o.grip.y,
        box.top + 3 + long / 2,
        box.bottom - 2 - long / 2,
      );
      const old = devices[o.left ?? -1];
      if (old && Math.hypot(seat(old).x - x, seat(old).y - y) > MAGNET + 4)
        o.left = null;
      const near = o.auto === "out" ? null : nearest({ x, y }, MAGNET, o.left);
      // A tap goes past the other sockets.
      const i = typeof o.auto === "number" && near !== o.auto ? null : near;
      const d = devices[i ?? -1];
      if (d && i !== null) {
        const q = seat(d);
        x += (q.x - x) * 0.7;
        y += (q.y - y) * 0.7;
        if (Math.hypot(q.x - p.x, q.y - p.y) < 9) {
          plugIn(i);
          o.from = o.at;
          if (o.auto !== null) letGo();
          return;
        }
      }
      o.vx += ((x - p.x) * 1300 - o.vx * 50) * h;
      o.vy += ((y - p.y) * 1300 - o.vy * 50) * h;
      // The weight hangs behind the hand.
      const lean = clamp(-o.vx * 0.0016, -0.7, 0.7);
      o.tilt += (lean - o.tilt) * 11 * h;
      const cx = p.x + o.vx * h;
      const cy = p.y + o.vy * h;
      const sx = (Math.sin(o.tilt) * long) / 2;
      const sy = (Math.cos(o.tilt) * long) / 2;
      carry(neck, cx - sx, cy - sy);
      carry(tip, cx + sx, cy + sy);
    };
    /** What a tap does, done the way a hand would. */
    const ghost = (h: number) => {
      if (!hand || hand.auto === null) return;
      hand.age += h;
      const { at, auto } = hand;
      if (into !== null) return move({ x: at.x, y: at.y - 130 * h });
      if (auto === "out") {
        if (centre().y < seatY() - 9 || hand.age > 0.6) letGo();
        return;
      }
      const d = devices[auto];
      if (!d || hand.age > 3) return letGo();
      const q = seat(d);
      const dx = q.x - at.x;
      const dy = q.y - (Math.abs(dx) < 12 ? 0 : 16) - at.y;
      const far = Math.hypot(dx, dy) || 1;
      const go = Math.min(1, (330 * h) / far);
      move({ x: at.x + dx * go, y: at.y + dy * go });
    };
    const seatY = () => top() + SINK * cell - long / 2;

    const step = (h: number) => {
      ghost(h);
      spark = Math.max(0, spark - h);
      fly = Math.max(0, fly - h);
      devices.forEach((o, i) =>
        live(o, h, shake?.i === i ? shake : null, i === into ? strain() : null),
      );
      const d = devices[into ?? -1];
      if (d) {
        const s = strain();
        const x = d.x + d.dx.at + s.x * 0.5;
        const y = top() + SINK * cell + d.dy.at + s.y;
        carry(tip, x, y);
        carry(neck, x + s.x * 1.4, y - long);
      } else if (hand) lead(hand, h);
      const far = Math.hypot(neck.x - exit.x, neck.y - exit.y);
      const out = into !== null || hand !== null || fly > 0;
      const want = into === null ? home : far * 1.03 + 5;
      len = Math.max(want, len - REEL * h);
      if (out) len = Math.max(len, far + 2);
      stiffen(beads, len);
      swing(
        beads,
        h,
        {
          gap: len / (BEADS - 2),
          last: long,
          gravity: 1000,
          drag: 3,
          rounds: 16,
        },
        { ...box, top: box.top + 5 },
        5 * cell,
      );
      if (into === null && !hand) {
        const p = centre();
        const i = nearest(p, fly > 0 ? 17 : 0, null);
        if (i !== null) plugIn(i);
        const at = devices.findIndex(
          (o, k) =>
            k < count &&
            Math.abs(o.x - tip.x) < (WIDE * cell) / 2 &&
            tip.y > top() + 3 * cell,
        );
        const hit = devices[at];
        // Swinging by, it bumps into things.
        if (hit && at !== passing)
          hit.dx.v += clamp(((tip.x - tip.px) / h) * 0.5, -120, 120);
        passing = at;
      }
      const still =
        !hand &&
        !shake &&
        !spark &&
        fastest(beads, h) < 5 &&
        devices.every(
          (o) =>
            calmed(o.dx, 0, 0.1) &&
            calmed(o.dy, 0, 0.1) &&
            calmed(o.open, o.on ? 1 : 0, 0.03) &&
            (o.on ? o.t > AWAKE : !o.power && !o.spin),
        );
      quiet = still ? quiet + h : 0;
    };
    /** Everything at once where it would come to rest. */
    const settle = () => {
      hand = shake = null;
      fly = spark = 0;
      passing = -1;
      devices.forEach((d, i) => {
        d.on = i === into;
        d.t = 99;
        d.power = d.on ? 1 : 0;
        d.spin = d.on ? 24 : 0;
        d.open = { at: d.on ? 1 : 0, v: 0 };
        d.dx = { at: 0, v: 0 };
        d.dy = { at: 0, v: 0 };
      });
      const d = devices[into ?? -1];
      const p = d ? seat(d) : { x: exit.x, y: exit.y + home + long / 2 };
      const end = { x: p.x, y: p.y - long / 2 };
      lay(beads.slice(0, -1), exit, end);
      put(tip, p.x, p.y + long / 2);
      for (const b of beads) b.give = 1;
      const first = beads[0];
      if (first) first.give = 0;
      loose(!d);
      len = d ? Math.hypot(end.x - exit.x, end.y - exit.y) * 1.03 + 5 : home;
      quiet = 0;
      for (let i = 0; i < 1200 && quiet < 0.12; i++) step(H);
    };
    const index = (id: string) =>
      id.startsWith("device") ? Number(id.slice(6)) - 1 : null;
    const send = (i: number) => {
      if (i < 0 || i >= count || i === into) return false;
      take(centre(), i);
      return true;
    };
    const pull = () => {
      if (into === null) return false;
      take(centre(), "out");
      return true;
    };

    return {
      resize(b) {
        box = b;
        const w = b.right - b.left;
        count = b.low || w < 200 ? 3 : COUNT;
        cell = b.side && w / count >= 60 ? 3 : 2;
        tall = b.low ? LOW : TALL;
        long = (b.low ? 8 : 12) * cell;
        const bay = b.side ? 0 : b.low ? 52 : 58;
        const col = Math.min(b.side ? 90 : 76, (w - bay) / count);
        const start = (b.left + b.right - bay - col * count) / 2;
        const half = Math.floor(count / 2);
        devices.forEach((d, i) => {
          d.x = Math.round(start + col * (i + 0.5) + (i < half ? 0 : bay));
        });
        exit.x = Math.round(
          b.side ? (b.left + b.right) / 2 : start + col * half + bay / 2,
        );
        exit.y = b.top + (b.low ? 4 : 6) * cell;
        home = b.side ? (cell === 3 ? 62 : 84) : b.low ? 6 : 12;
        if (into !== null && into >= count) into = null;
        art = null;
        settle();
      },
      step,
      busy: () => quiet < 0.1,
      dirty: () => into !== null,
      reset() {
        shake = null;
        pull();
      },
      spot(id) {
        const i = index(id);
        if (i === null) return centre();
        const d = devices[i];
        if (!d || i >= count) return null;
        const h = tall * cell;
        return { x: d.x, y: box.bottom - h / 2, w: WIDE * cell, h };
      },
      press(id, down) {
        quiet = 0;
        if (!down) return;
        const d = devices[index(id) ?? into ?? -1];
        if (d) d.dy.v += 50;
        else kick(tip, 24, 0, H);
      },
      grab(id, at) {
        quiet = 0;
        const i = index(id);
        if (i === null) take(at, null);
        else shake = { i, from: at, at };
      },
      move(at) {
        if (shake) shake.at = at;
        else move(at);
      },
      drop({ vx, vy }) {
        quiet = 0;
        if (shake) {
          shake = null;
          return;
        }
        if (!hand) return;
        letGo();
        if (into !== null) return;
        for (const b of [neck, tip]) {
          put(b, b.x, b.y);
          kick(b, clamp(vx, -800, 800), clamp(vy, -600, 600), H);
        }
        if (Math.hypot(vx, vy) > 200) fly = 0.45;
      },
      tap(id) {
        quiet = 0;
        const i = index(id);
        if (i !== null) {
          if (!send(i)) pull();
          return;
        }
        // One after the other, then it hangs again.
        if (!send(into === null ? 0 : into + 1)) pull();
      },
      arrow(id, dx, dy) {
        quiet = 0;
        const i = index(id);
        if (i !== null) {
          const d = devices[i];
          if (!d) return false;
          d.dx.v += dx * 190;
          d.dy.v += dy * 120;
          return true;
        }
        if (dy < 0) return pull();
        if (into !== null) return dx !== 0 && send(into + dx);
        if (dx) return send(Math.floor(count / 2) - (dx < 0 ? 1 : 0));
        return send(nearest(centre(), 999, null) ?? 0);
      },
      draw(g) {
        art ??= plugArt(ink, box.low, cell);
        block(g, box.left, box.bottom - 2, box.right - box.left, 2, ink.line);
        const device = (d: Device, i: number) =>
          drawDevice(g, ink, d, i, box.bottom, tall, cell);
        devices.forEach((d, i) => {
          if (i < count && i !== into) device(d, i);
        });
        const line = beads.slice(0, -1);
        const thick = box.low ? 4 : cell * 2 + 2;
        rope(g, line, ink.night, thick + 4);
        rope(g, line, ink.lilac, thick);
        const shine = line.map((b) => ({ x: b.x - 1, y: b.y - 2 }));
        rope(g, shine, ink.ink, 2);
        const { h } = art;
        const p = centre();
        const turn = Math.atan2(neck.x - tip.x, tip.y - neck.y);
        stamp(g, art, p.x, p.y, { turn: Math.abs(turn) < 0.02 ? 0 : turn });
        const d = devices[into ?? -1];
        // The device in front of the plug: its prongs are in the socket.
        if (d && into !== null) device(d, into);
        if (d && spark) drawSpark(g, ink, tip, spark, cell);
        const tallBox = h > 16 ? 6 : 4;
        drawBox(g, ink, exit.x, box.top, tallBox, cell, into !== null);
      },
    };
  },
};
