/**
 * Beside the post about ads that wait for a person: a plan sheet, a closed
 * barrier and a heavy rubber stamp. Only the stamp opens the way: the sheet
 * folds itself into a plane and is off, and the next plan slides in. Pushed
 * at the barrier without it, a sheet just bumps.
 */
import { clamp } from "@/engine/math";
import { createRng } from "@/engine/rng";
import { block, rope, stamp as put, type Sprite } from "./pen";
import { drawParts, print, SHEET_W } from "./stampArt";
import type { Box, Point, ToyModule } from "./types";

const FALL = 2900;
/** From the thud: the barrier lifts, the sheet folds, the plane leaves. */
const LIFT_AT = 0.26;
const FOLD_AT = 0.42;
const FLY_AT = 0.95;
const OPEN = 1.45;
const INK_DRIES = 2.4;

/** What the stamp is doing. */
type Doing = "home" | "held" | "aim" | "fall" | "rest" | "back";
interface Plane extends Point {
  v: number;
  /** Where it heads; 0 is right, negative is up. */
  way: number;
}

export const toy: ToyModule = {
  handles: [
    { id: "stamp", label: "stamp" },
    { id: "sheet", label: "sheet" },
  ],
  air: 90,
  make({ ink }) {
    const rng = createRng(5);
    let box: Box = {
      side: false,
      low: false,
      left: 0,
      right: 300,
      top: 0,
      bottom: 66,
    };
    let u = 3;
    let art: ReturnType<typeof drawParts> | null = null;
    let sized = false;
    let touched = false;
    let held: "stamp" | "sheet" | null = null;
    let grip = { x: 0, y: 0 };
    let goal = { x: 0, y: 0 };

    /** The stamp: its foot on the desk, and `z` above it. */
    const st = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, tilt: 0, tiltV: 0 };
    let doing: Doing = "home";
    let wait = 0;
    let squash = 0;
    let squashV = 0;
    let pad = 0;

    /** The sheet, from its place in the lane. */
    const sh = { x: 0, y: 0, vx: 0, vy: 0, turn: 0, turnV: 0 };
    let crush = 0;
    let count = 0;
    let printed: Sprite | null = null;
    /** Seconds since the thud, or -1 while the plan waits for one. */
    let since = -1;
    let plane: Plane | null = null;
    /** The barrier's angle: 0 across the lane, OPEN out of the way. */
    let gate = 0;
    let gateV = 0;
    let blots: { x: number; y: number; t: number }[] = [];

    const rows = () => (box.side ? 23 : 17);
    const wide = () => box.right - box.left;
    const lane = () => box.bottom - (rows() * u) / 2 - (box.side ? 14 : 5);
    const bed = () => box.left + wide() * 0.37;
    const bar = () => box.left + wide() * 0.63;
    const home = () =>
      box.side
        ? { x: bed(), y: lane() - 28 * u }
        : { x: box.left + 7 * u + 2, y: box.bottom - 5 * u };
    /** The sheet's way to the barrier. */
    const room = () => bar() - bed() - (SHEET_W * u) / 2 - u;
    const high = () => (box.low ? 10 : 16);
    const open = () => since >= LIFT_AT;

    const thud = () => {
      squashV += 13;
      const dx = st.x - bed() - sh.x;
      const dy = st.y - lane() - sh.y;
      const on =
        since < 0 &&
        Math.abs(dx) < (SHEET_W * u) / 2 + u &&
        Math.abs(dy) < (rows() * u) / 2 + u;
      gateV += on ? -1.5 : 0.8;
      if (!on) {
        if (since < 0) sh.vy += 40;
        blots = [...blots.slice(-3), { x: st.x, y: st.y, t: INK_DRIES }];
        return;
      }
      since = 0;
      sh.turnV += clamp(dx / 30, -1, 1) * 1.6;
      sh.vy += 90;
      const plan = art?.sheets[count % 3];
      if (plan && art) printed = print(plan, art.mark, dx / u, dy / u);
    };
    const next = () => {
      count += 1;
      printed = null;
      since = -1;
      Object.assign(sh, { x: 0, vx: 0, vy: 0, turn: 0.12, turnV: 0 });
      sh.y = box.bottom - lane() + rows() * u;
    };
    const aim = (dx: number, dy: number) => {
      if (held || since >= 0) return false;
      touched = true;
      doing = "aim";
      goal = {
        x: bed() + sh.x + dx * 6 * u,
        y: lane() + dy * 4 * u,
      };
      return true;
    };
    const follow = (x: number, y: number, k: number, c: number, h: number) => {
      st.vx += ((x - st.x) * k - st.vx * c) * h;
      st.vy += ((y - st.y) * k - st.vy * c) * h;
    };

    const moveStamp = (h: number) => {
      const was = st.vx;
      if (doing === "held" || doing === "aim" || doing === "back") {
        const to = doing === "back" ? home() : goal;
        // Heavy: it comes after the hand and swings past a little.
        if (doing === "held") follow(to.x, to.y, 900, 44, h);
        else follow(to.x, to.y, 190, 25, h);
        st.vz += ((high() - st.z) * 700 - st.vz * 42) * h;
        const near = Math.hypot(to.x - st.x, to.y - st.y) < 2;
        if (doing !== "held" && near && Math.hypot(st.vx, st.vy) < 60)
          doing = "fall";
      } else if (doing === "fall") {
        st.vz -= FALL * h;
        st.vx -= st.vx * 6 * h;
        st.vy -= st.vy * 6 * h;
        if (st.z + st.vz * h <= 0) {
          st.z = st.vz = st.vx = st.vy = 0;
          const at = home();
          if (Math.hypot(at.x - st.x, at.y - st.y) < 4 * u) {
            Object.assign(st, at);
            doing = "home";
            pad = 1;
            squashV += 6;
          } else {
            thud();
            doing = "rest";
            wait = 0.2;
          }
        }
      } else if (doing === "rest" && (wait -= h) <= 0) doing = "back";
      st.x = clamp(st.x + st.vx * h, box.left + 5 * u, box.right - 5 * u);
      st.y = clamp(st.y + st.vy * h, box.top + 4 * u, box.bottom - 2 * u);
      st.z = Math.max(0, st.z + st.vz * h);
      const lean = st.z > 1 ? 150 : 700;
      st.tiltV += (-st.tilt * lean - st.tiltV * (st.z > 1 ? 9 : 34)) * h;
      st.tiltV -= clamp(st.vx - was, -60, 60) * 0.012;
      st.tilt = clamp(st.tilt + st.tiltV * h, -0.5, 0.5);
      squashV += (-squash * 900 - squashV * 30) * h;
      squash = clamp(squash + squashV * h, -0.2, 0.3);
      pad = Math.max(0, pad - h * 3);
    };

    const moveSheet = (h: number) => {
      if (held === "sheet") {
        const stop = room();
        // Past the barrier the hand only strains it.
        const past = Math.max(0, goal.x - stop);
        const x = Math.min(goal.x, stop) + 5 * (1 - Math.exp(-past / 40));
        const vx = (x - sh.x) * Math.min(1, 30 * h);
        if (sh.x < stop && sh.x + vx >= stop) gateV += Math.min(7, vx / h / 60);
        sh.vx = vx / h;
        sh.x += vx;
        sh.y += (clamp(goal.y, -4, 4) - sh.y) * Math.min(1, 30 * h);
        gateV += Math.max(0, sh.x - stop) * 26 * h;
        crush += (Math.max(0, sh.x - stop) / 5 - crush) * Math.min(1, 40 * h);
        sh.turnV += (goal.y - sh.y) * 0.5 * h;
      } else {
        const slow = 240 * h;
        sh.vx = Math.abs(sh.vx) < slow ? 0 : sh.vx - Math.sign(sh.vx) * slow;
        sh.x += sh.vx * h;
        sh.vy += (-sh.y * 260 - sh.vy * 24) * h;
        sh.y += sh.vy * h;
        crush -= crush * Math.min(1, 18 * h);
        if (sh.x > room() && sh.vx >= 0) {
          // Bump. The bar shivers, the sheet comes back.
          gateV += Math.min(9, sh.vx / 40);
          sh.turnV += (rng() - 0.5) * sh.vx * 0.02;
          crush = Math.min(1, crush + sh.vx / 260);
          sh.vx = -Math.max(26, sh.vx * 0.42);
        }
      }
      const back = bed() - box.left - (SHEET_W * u) / 2;
      if (sh.x < -back) {
        sh.x = -back;
        sh.vx = Math.abs(sh.vx) * 0.3;
      }
      sh.turnV += (-sh.turn * 300 - sh.turnV * 20) * h;
      sh.turn = clamp(sh.turn + sh.turnV * h, -0.2, 0.2);
    };

    const fly = (h: number) => {
      if (since < 0) return;
      const was = since;
      since += h;
      if (was < FLY_AT && since >= FLY_AT)
        plane = { x: bed() + sh.x, y: lane() + sh.y, v: -70, way: 0 };
      if (plane && plane.x > bar() + 14 * u && since > FLY_AT + 0.3) next();
    };
    const movePlane = (h: number) => {
      const p = plane;
      if (!p) return;
      // It draws back a little first, then shoots.
      p.v = Math.min(box.side ? 330 : 400, p.v + 760 * h);
      if (p.x > bar()) {
        const turn = box.side ? 4.3 : 0.95;
        p.way = Math.max(box.side ? -3.35 : -0.75, p.way - turn * h);
      }
      p.x += Math.cos(p.way) * p.v * h;
      p.y += Math.sin(p.way) * p.v * h;
      const gone = 20 * u;
      if (p.y < -90 - gone || p.x < -gone || p.x > box.right + 420)
        plane = null;
    };
    const small = (...v: number[]) => v.every((n) => Math.abs(n) < 0.02);

    return {
      resize(b) {
        const at = sized
          ? { x: sh.x / Math.max(1, room()), n: count }
          : { x: 0, n: 0 };
        box = b;
        u = b.low || wide() < 200 ? 2 : 3;
        art = null;
        held = null;
        doing = "home";
        plane = null;
        blots = [];
        // A stamped plan in the middle of its way counts as gone.
        if (since >= 0) next();
        Object.assign(st, home(), { z: 0, vx: 0, vy: 0, vz: 0 });
        const back = bed() - box.left - (SHEET_W * u) / 2;
        sh.x = clamp(at.x * room(), -back, room());
        sh.y = sh.vx = sh.vy = 0;
        sized = true;
      },
      step(h) {
        moveStamp(h);
        if (since < FOLD_AT) moveSheet(h);
        fly(h);
        movePlane(h);
        const to = open() ? OPEN : 0;
        gateV += ((to - gate) * 210 - gateV * (open() ? 15 : 11)) * h;
        gate += gateV * h;
        if (gate < 0) {
          gate = 0;
          gateV = Math.abs(gateV) * 0.35;
        }
        if (!blots.length) return;
        for (const b of blots) b.t -= h;
        if (blots.some((b) => b.t <= 0)) blots = blots.filter((b) => b.t > 0);
      },
      busy: () =>
        doing !== "home" ||
        since >= 0 ||
        plane !== null ||
        blots.length > 0 ||
        pad > 0 ||
        !small(st.tilt, st.tiltV / 4, squash, squashV / 4, gate, gateV / 4) ||
        !small(sh.vx, sh.y / 9, sh.vy / 9, sh.turn, sh.turnV / 4, crush),
      dirty: () => touched,
      reset() {
        held = null;
        if (doing !== "home") doing = "back";
        blots = [];
        if (since >= 0) next();
        else sh.vy -= 60;
        sh.x = sh.vx = 0;
        touched = false;
      },
      spot(id) {
        if (id === "stamp")
          return { x: st.x, y: st.y - st.z - 5 * u, w: 13 * u, h: 15 * u };
        // While one plan leaves, the handle waits where the next will lie.
        const x = since < 0 ? sh.x : 0;
        return { x: bed() + x, y: lane(), w: SHEET_W * u, h: rows() * u };
      },
      press(id, down) {
        if (id === "stamp" && down) squashV += 5;
        if (id === "sheet" && down) sh.turnV += 0.5;
      },
      grab(id, at) {
        touched = true;
        if (id === "stamp") {
          held = "stamp";
          doing = "held";
          grip = { x: at.x - st.x, y: at.y - st.y + st.z };
        } else if (since < 0) {
          held = "sheet";
          grip = { x: at.x - sh.x, y: at.y - sh.y };
        }
      },
      move(at) {
        goal = { x: at.x - grip.x, y: at.y - grip.y };
        // The stamp hangs in the hand, so its foot is that much lower.
        if (held === "stamp") goal.y += high();
      },
      drop(d) {
        if (held === "stamp") {
          doing = "fall";
          st.vx = clamp(st.vx, -260, 260);
          st.vz = -120;
        } else if (held === "sheet") sh.vx = clamp(d.vx, -520, 520);
        held = null;
      },
      tap(id) {
        if (id === "stamp") aim((rng() - 0.5) * 1.6, (rng() - 0.5) * 0.8);
        else if (since < 0) {
          touched = true;
          sh.vx = 260;
        }
      },
      arrow(id, dx, dy) {
        if (id === "stamp") return aim(dx, dy);
        if (!dx || since >= 0) return false;
        touched = true;
        sh.vx = dx * (dx > 0 ? 260 : 110);
        return true;
      },
      draw(g) {
        art ??= drawParts(ink, u, rows());
        const y = lane();
        const half = (rows() * u) / 2 + 2;
        // the lane, with arrows past the barrier
        const from = bed() - (SHEET_W * u) / 2 - 6;
        const end = box.right;
        block(g, from, y - half, end - from, half * 2, ink.surface);
        block(g, from, y - half, end - from, 2, ink.line);
        block(g, from, y + half - 2, end - from, 2, ink.line);
        for (let x = bar() + 5 * u; x < end - 5 * u; x += 9 * u)
          for (let i = -3; i <= 3; i++)
            block(
              g,
              x + (3 - Math.abs(i)) * u,
              y + (i - 0.5) * u,
              2 * u,
              u,
              ink.raised,
            );
        for (const b of blots)
          put(g, art.mark, b.x, b.y, { alpha: Math.min(0.7, b.t * 0.5) });

        // the ink pad
        const at = home();
        const dip = pad > 0.6 ? 2 : 0;
        block(g, at.x - 7 * u, at.y - 3 * u, 14 * u, 7 * u, ink.night);
        block(g, at.x - 6 * u, at.y - 2 * u, 12 * u, 5 * u, ink.line);
        block(g, at.x - 5 * u, at.y - 2 * u + dip, 10 * u, 4 * u, ink.coral);
        block(g, at.x - 5 * u, at.y - 2 * u + dip, 10 * u, u, ink.night);

        // the plan, whole or folding
        const plan = printed ?? art.sheets[count % 3];
        const px = bed() + sh.x;
        const fold = clamp((since - FOLD_AT) / (FLY_AT - FOLD_AT), 0, 1);
        if (plan && !plane && fold === 0)
          put(g, plan, px - (crush * SHEET_W * u) / 24, y + sh.y, {
            turn: Math.abs(sh.turn) < 0.004 ? 0 : sh.turn,
            sx: crush < 0.02 ? 1 : 1 - crush / 12,
          });
        else if (plan && !plane) {
          // First the corners go in, then the sides, in two snaps.
          const nose = clamp(fold * 2.4, 0, 1) ** 2;
          const slim = clamp(fold * 2.4 - 1.1, 0, 1) ** 2;
          const n = rows();
          const tall = n * (1 - slim * 0.55);
          const up = Math.sin(fold * Math.PI) * 3 * u;
          for (let r = 0; r < tall; r++) {
            const off = Math.abs((r + 0.5) / tall - 0.5) * 2;
            const cells = Math.max(3, SHEET_W - Math.round(nose * 15 * off));
            const ry = y + sh.y - up + (r - tall / 2) * u;
            const src = Math.floor((r / tall) * n);
            const rx = px - (SHEET_W * u) / 2;
            g.drawImage(plan.art, 0, src, cells, 1, rx, ry, cells * u, u);
            block(g, rx + (cells - 1) * u, ry, u * 1.5, u, ink.night);
          }
        }

        // the barrier, hinged at the foot of the lane
        const foot = { x: bar() + u, y: y + half - 3 * u };
        const long = half * 2 - 4 * u;
        const dir = { x: Math.sin(gate), y: -Math.cos(gate) };
        const along = (t: number) => ({
          x: foot.x + dir.x * long * t,
          y: foot.y + dir.y * long * t,
        });
        rope(g, [foot, along(1.03)], ink.night, 3 * u);
        const parts = box.side ? 7 : 5;
        for (let i = 0; i < parts; i++)
          rope(
            g,
            [along(i / parts), along((i + 0.8) / parts)],
            i % 2 ? ink.ink : ink.coral,
            u + 1,
          );
        block(g, foot.x - 3 * u, foot.y - 2 * u, 6 * u, 6 * u, ink.night);
        block(g, foot.x - 2 * u, foot.y - u, 4 * u, 4 * u, ink["tile-c"]);
        const lamp = open() ? ink.mint : ink.amber;
        block(g, foot.x - u, foot.y, 2 * u, 2 * u, lamp);

        if (plane) {
          const p = plane;
          const roll = clamp(Math.cos(p.way) * 3, -1, 1);
          put(g, art.plane, p.x, p.y, {
            turn: p.way,
            sx: clamp(1 + (p.v - 200) / 2000, 0.86, 1.1),
            sy: Math.abs(roll) < 0.2 ? 0.2 : roll,
          });
          for (let i = 1; i < 4 && p.v > 200; i++)
            block(
              g,
              p.x - Math.cos(p.way) * (9 * u + i * 8),
              p.y - Math.sin(p.way) * (9 * u + i * 8),
              6 - i,
              2,
              ink.line,
            );
        }

        // the stamp and its shadow, smaller the higher it hangs
        if (st.z > 0.5) {
          g.save();
          g.globalAlpha = 0.45;
          const s = (12 - st.z * 0.14) * u;
          block(g, st.x - s / 2, st.y - u, s, 4 * u, ink.night);
          g.restore();
        }
        g.save();
        g.translate(st.x, st.y - st.z + 2.5 * u);
        g.rotate(st.tilt);
        g.scale(1 + squash * 0.7, 1 - squash);
        put(g, art.stamp, 0, -7.5 * u);
        g.restore();
      },
    };
  },
};
