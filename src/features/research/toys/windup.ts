/**
 * Beside the post about agents and their brakes: a tin robot. Wind its key,
 * let go, and it waddles up and down until the spring has run out. Lift it
 * and its legs go on kicking; the floor lever is its brake.
 */
import { clamp } from "@/engine/math";
import { createRng } from "@/engine/rng";
import { block, nook, rope, stamp } from "./pen";
import type { Box, Point, ToyModule } from "./types";
import { drawParts } from "./windupArt";

/** A full spring, in seconds of walking, and in clicks of the ratchet. */
const RUN = 7.5;
const CLICKS = 12;
/** The hand's way from one click to the next, with a slack spring. */
const NOTCH = 9;
const FALL = 1700;
/** The lever's lean to each side. */
const LEAN = 0.55;
const ARM = 30;

type Hold = "robot" | "key" | "brake";
interface Dust extends Point {
  vx: number;
  vy: number;
  /** Seconds left. */
  t: number;
  hot: boolean;
}

export const toy: ToyModule = {
  nudge: "key",
  handles: [
    { id: "robot", label: "robot" },
    { id: "key", label: "key" },
    { id: "brake", label: "brake" },
  ],
  air: 90,
  make({ ink }) {
    const rng = createRng(11);
    let box: Box = {
      side: false,
      low: false,
      left: 0,
      right: 300,
      top: 0,
      bottom: 66,
    };
    /** One art pixel in css px. */
    let u = 3;
    let art: ReturnType<typeof drawParts> | null = null;
    let sized = false;
    let touched = false;
    let held: Hold | null = null;
    let grip = { x: 0, y: 0 };
    let last = { x: 0, y: 0 };
    let goal = { x: 0, y: 0 };

    /** Where the feet are; `up` is their height above the floor. */
    let x = 0;
    let up = 0;
    let vx = 0;
    let vy = 0;
    /** Lean, squash and the antenna are springs. */
    let lean = 0;
    let leanV = 0;
    let squash = 0;
    let squashV = 0;
    let wire = 0;
    let wireV = 0;
    /** `face` runs to `dir` while it turns round. */
    let dir: 1 | -1 = 1;
    let face = 1;
    let speed = 0;
    let phase = 0;
    /** The spring, 0 to 1. */
    let wind = 0;
    let turn = 0;
    let turnV = 0;
    let turnTo = 0;
    let slack = 0;
    let tug = 0;
    let braked = false;
    let lever = 0;
    let leverV = 0;
    let leverTo = 0;
    let dust: Dust[] = [];

    const floor = () => box.bottom - 5;
    /** Too narrow for a lever on the floor: it stands on a pole. */
    const pole = () => box.right - box.left < 200;
    /** Half its length, key and all; in the nook it may touch the wall. */
    const half = () => (box.side ? 11.5 : 14) * u;
    const lo = () => box.left + half();
    const hi = () => box.right - half() - (pole() ? 0 : 34);
    const home = () => lo() + (hi() - lo()) * (box.side ? 0.3 : 0.12);
    const root = () => ({
      x: box.right - 18,
      y: floor() - (pole() ? 112 : 6),
    });
    const highest = () =>
      box.side ? floor() - box.top - 19 * u : box.low ? 26 : 34;
    const puff = (n: number, way: number, hot = false) => {
      for (let i = 0; i < n && dust.length < 26; i++)
        dust.push({
          x: x + (rng() - 0.5) * 6 * u,
          y: floor() - 1,
          vx: way * (30 + rng() * 70) + (rng() - 0.5) * 40,
          vy: -20 - rng() * 70,
          t: 0.2 + rng() * 0.3,
          hot,
        });
    };
    const click = () => {
      if (wind >= 1) {
        // The spring is full: the key only shudders against it.
        turnV += 9;
        leanV -= dir * 0.7;
        return;
      }
      wind = Math.min(1, wind + 1 / CLICKS);
      turnTo -= Math.PI / 4;
      squashV += 1.6;
      leanV -= dir * 0.9;
    };
    const setBrake = (on: boolean) => {
      if (on === braked) return;
      braked = on;
      touched = true;
      if (on && speed > 8) {
        // The legs lock and the rest of it wants to go on.
        vx = dir * (speed * 1.5 + 60);
        speed = 0;
        leanV += dir * 4.5;
        puff(9, dir, true);
      } else if (!on && wind > 0) leanV -= dir * 1.6;
    };
    const free = () => up <= 0 && vy === 0;
    const walks = () =>
      wind > 0 && !braked && held !== "key" && held !== "robot" && free();
    const still = (...v: number[]) => v.every((n) => Math.abs(n) < 0.02);

    const inAir = (h: number) => {
      vy -= FALL * h;
      up += vy * h;
      x += vx * h;
      if (x < lo() || x > hi()) {
        x = clamp(x, lo(), hi());
        leanV += vx * 0.01;
        vx *= -0.45;
      }
      if (up > 0) return;
      up = 0;
      squashV += Math.min(9, -vy * 0.016);
      if (vy < -130) puff(5, 0);
      vy = vy < -190 ? -vy * 0.28 : 0;
      // Its weight is in its feet, so it always comes down on them.
      lean -= Math.PI * 2 * Math.round(lean / (Math.PI * 2));
      lean = clamp(lean, -0.9, 0.9);
      leanV = clamp(leanV, -6, 6);
    };
    const onFloor = (h: number) => {
      const slow = 330 * h;
      if (Math.abs(vx) > 14 && rng() < h * 26)
        puff(1, -Math.sign(vx) * 0.4, braked);
      vx = Math.abs(vx) <= slow ? 0 : vx - Math.sign(vx) * slow;
      x = clamp(x + vx * h, lo(), hi());
      if (!walks()) {
        speed = Math.max(0, speed - 420 * h);
        // Both feet back on the floor.
        const rest = Math.round(phase / Math.PI) * Math.PI;
        phase += (rest - phase) * Math.min(1, 14 * h);
        if (Math.abs(rest - phase) < 0.01) phase = rest;
        return;
      }
      if (Math.abs(face - dir) > 0.02) {
        speed = 0;
        return;
      }
      const full = (box.side ? 62 : 74) * (0.6 + u * 0.133);
      const want = full * (0.3 + 0.7 * Math.min(1, wind * 5));
      speed += (want - speed) * Math.min(1, 7 * h);
      wind = Math.max(0, wind - h / RUN);
      phase += (speed * h * Math.PI) / (4.4 * u);
      // It goes in shoves, one for each foot.
      x += dir * speed * (0.35 + Math.abs(Math.sin(phase))) * h;
      if ((x - lo()) * dir > 0 && (dir > 0 ? x >= hi() : x <= lo())) {
        x = clamp(x, lo(), hi());
        leanV -= dir * 3;
        puff(3, -dir);
        dir = dir > 0 ? -1 : 1;
      }
      if (dir < 0 && x <= lo()) {
        x = lo();
        leanV += 3;
        puff(3, 1);
        dir = 1;
      }
    };

    return {
      resize(b) {
        const share = sized ? (x - lo()) / Math.max(1, hi() - lo()) : 0;
        box = b;
        const next = b.side ? 4 : b.low ? 2 : 3;
        if (next !== u) art = null;
        u = next;
        x = sized ? lo() + clamp(share, 0, 1) * (hi() - lo()) : home();
        up = Math.min(up, highest());
        dust = [];
        held = null;
        sized = true;
      },
      step(h) {
        const wasV = leanV;
        if (held === "robot") {
          const nx = clamp(goal.x, lo() - 8, hi() + 8);
          const ny = clamp(goal.y, 0, highest());
          const dx = (nx - x) * Math.min(1, 26 * h);
          leanV -= clamp(dx / h - vx, -400, 400) * 0.011;
          vx = dx / h;
          x += dx;
          up += (ny - up) * Math.min(1, 26 * h);
          if (wind > 0) {
            wind = Math.max(0, wind - h / (RUN * 1.4));
            phase += (8 + 12 * Math.min(1, wind * 3)) * h;
            leanV += Math.cos(phase) * 12 * h;
          }
        } else if (!free()) {
          inAir(h);
          if (wind > 0) phase += 18 * h;
        } else onFloor(h);

        const flying = !free() || held === "robot";
        const sway = walks() && !flying ? Math.sin(phase) * 0.1 : 0;
        const hold = flying ? (held ? 90 : 25) : 240;
        leanV += ((sway - lean) * hold - leanV * (flying ? 5 : 13)) * h;
        leanV = clamp(leanV, -14, 14);
        lean += leanV * h;
        if (held === "robot") lean = clamp(lean, -0.9, 0.9);
        squashV += (-squash * 520 - squashV * 20) * h;
        squash = clamp(squash + squashV * h, -0.25, 0.32);
        wireV += (-wire * 330 - wireV * 7) * h - (leanV - wasV) * 2.2;
        wire = clamp(wire + wireV * h, -1, 1);
        const gap = dir - face;
        face += Math.sign(gap) * Math.min(Math.abs(gap), 7 * h);

        if (walks() && speed > 1) {
          turn += speed * 0.13 * h;
          turnTo = turn;
          turnV = 0;
        } else {
          const to = turnTo - (slack / NOTCH) * 0.45;
          turnV += ((to - turn) * 900 - turnV * 32) * h;
          turn += turnV * h;
        }
        if (held !== "key") tug -= tug * Math.min(1, 22 * h);
        const at = held === "brake" ? leverTo : braked ? 1 : 0;
        leverV += ((at - lever) * 620 - leverV * 26) * h;
        lever = clamp(lever + leverV * h, -0.15, 1.15);
        if (!dust.length) return;
        for (const d of dust) {
          d.vy += 260 * h;
          d.x += d.vx * h;
          d.y = Math.min(floor() - 1, d.y + d.vy * h);
          d.t -= h;
        }
        if (dust.some((d) => d.t <= 0)) dust = dust.filter((d) => d.t > 0);
      },
      busy: () =>
        walks() ||
        !free() ||
        dust.length > 0 ||
        face !== dir ||
        !still(
          vx,
          speed,
          lean,
          leanV / 4,
          squash,
          squashV / 4,
          wire,
          wireV / 4,
        ) ||
        !still(
          Math.sin(phase),
          tug / 9,
          leverV / 4,
          lever - (braked ? 1 : 0),
        ) ||
        !still(turnV / 9),
      dirty: () => touched,
      reset() {
        x = home();
        up = 10;
        vx = vy = speed = wind = slack = tug = 0;
        lean = leanV = phase = 0;
        dir = 1;
        braked = touched = false;
        held = null;
        dust = [];
      },
      spot(id) {
        if (id === "brake") {
          const r = root();
          return { x: r.x, y: r.y - (box.low ? 14 : 20) };
        }
        const y = floor() - up - (id === "key" ? 7 : 9) * u;
        // The small robot's two handles are pushed apart, or one hides the other.
        const apart = u < 3 ? 3 : 0;
        if (id === "key") return { x: x - dir * (10 + apart) * u, y };
        return { x: x + dir * (3 + apart) * u, y, h: 17 * u };
      },
      press(id, down) {
        if (id === "robot" && down) squashV += 2.4;
        if (id === "key" && down) turnV -= 5;
      },
      grab(id, at) {
        held = id as Hold;
        touched = true;
        last = at;
        if (held === "robot") {
          grip = { x: at.x - x, y: at.y + up };
          speed = vy = 0;
        } else if (held === "brake")
          grip = { x: at.x - (braked ? 1 : 0) * 30, y: 0 };
        else speed = 0;
      },
      move(at) {
        if (held === "robot") goal = { x: at.x - grip.x, y: grip.y - at.y };
        if (held === "brake") {
          leverTo = clamp((at.x - grip.x) / 30, -0.1, 1.1);
          setBrake(leverTo > 0.5);
        }
        if (held === "key") {
          // Round and round or straight back: any way of the hand winds it,
          // but the fuller the spring, the longer the way.
          slack += Math.hypot(at.x - last.x, at.y - last.y) * (1 - wind * 0.5);
          for (; slack >= NOTCH; slack -= NOTCH) click();
          tug = clamp((at.x - (x - dir * 10 * u)) * 0.2, -2 * u, 2 * u);
        }
        last = at;
      },
      drop(d) {
        if (held === "robot") {
          vx = clamp(d.vx, -420, 420);
          vy = clamp(-d.vy, -500, 340);
          up = Math.max(up, 0.5);
          leanV += vx * 0.008;
          if (Math.abs(vx) > 60) dir = vx > 0 ? 1 : -1;
        }
        if (held === "key") {
          slack = 0;
          leanV += dir * 1.5;
        }
        held = null;
      },
      tap(id) {
        touched = true;
        if (id === "brake") return setBrake(!braked);
        if (id === "key") {
          for (let i = 0; i < 4; i++) click();
          return;
        }
        vy = box.side ? 380 : 270;
        up = Math.max(up, 0.5);
        leanV += (rng() < 0.5 ? -1 : 1) * 3;
      },
      arrow(id, dx, dy) {
        touched = true;
        if (id === "brake") setBrake(dx > 0 || dy > 0);
        else if (id === "key") click();
        else if (dy < 0) this.tap("robot");
        else if (dx) dir = dx > 0 ? 1 : -1;
        else return false;
        return true;
      },
      draw(g) {
        art ??= drawParts(ink, u);
        const ground = floor();
        if (box.side) nook(g, box, 176, ink);
        // the floor: a rail with sleepers
        block(g, box.left, ground, box.right - box.left, 2, ink.line);
        for (let i = box.left + 4; i < box.right - 6; i += 16)
          block(g, i, ground + 2, 6, 2, ink.raised);

        const r = root();
        if (pole()) {
          block(g, r.x - 4, r.y, 8, ground - r.y, ink.night);
          block(g, r.x - 2, r.y, 2, ground - r.y, ink.line);
        }
        const tilt = (lever * 2 - 1) * LEAN;
        const arm = box.low ? 24 : ARM;
        const knob = {
          x: r.x + Math.sin(tilt) * arm,
          y: r.y - Math.cos(tilt) * arm,
        };
        rope(g, [r, knob], ink.night, 8);
        rope(g, [r, knob], ink.dim, 4);
        block(g, r.x - 14, r.y - 4, 28, 10, ink.night);
        block(g, r.x - 12, r.y - 2, 24, 6, ink.line);
        block(g, r.x - 12, r.y - 2, 24, 2, ink["tile-c"]);
        block(g, r.x - 6, r.y - 2, 12, 2, ink.night);
        const kx = knob.x;
        const ky = knob.y;
        block(g, kx - 6, ky - 8, 12, 16, ink.night);
        block(g, kx - 8, ky - 6, 16, 12, ink.night);
        block(g, kx - 6, ky - 6, 12, 12, ink.coral);
        block(g, kx - 4, ky - 4, 4, 4, ink.ink);

        // its shadow shrinks as it goes up
        const wide = 11 * u * (1 - Math.min(0.6, up / 160));
        block(g, x - wide / 2, ground, wide, 2, ink.night);

        g.save();
        g.translate(x, ground - up);
        g.rotate(lean);
        const thin = Math.max(0.14, Math.abs(face)) * (face < 0 ? -1 : 1);
        g.scale(thin * (1 + squash * 0.7), 1 - squash);
        const kick = up > 2 && wind > 0 ? 1.7 : 1;
        const skid = braked && Math.abs(vx) > 6 ? 1.5 * u : 0;
        const foot = (s: 1 | -1) => {
          const p = s * Math.cos(phase) * 1.5 * u * kick;
          const lift = Math.max(0, s * Math.sin(phase)) * 1.8 * u * kick;
          const f = art?.foot;
          if (f) stamp(g, f, u + p + skid, -2 * u - lift);
        };
        foot(-1);
        // the key, behind its back
        const back = -7 * u + tug * dir;
        block(g, back, -8 * u, 3 * u, 2 * u, ink.night);
        block(g, back, -7.5 * u, 3 * u, u, ink.dim);
        const wing = Math.cos(turn);
        stamp(g, art.key, back - 1.5 * u, -7 * u, {
          sy: Math.max(0.24, Math.abs(wing)) * (wing < 0 ? -1 : 1),
        });
        foot(1);
        // the antenna
        const tip = { x: 1.5 * u + Math.sin(wire) * 3 * u, y: -18.3 * u };
        rope(g, [{ x: u, y: -16 * u }, tip], ink.dim, u);
        block(g, tip.x - u, tip.y - u, 2 * u, 2 * u, ink.coral);
        stamp(g, wind > 0 ? art.awake : art.asleep, 0, -9.5 * u);
        g.translate(-1.5 * u, -8.5 * u);
        g.rotate(
          up > 2 && held === "robot"
            ? -2.3 + Math.sin(phase) * 0.5
            : Math.cos(phase) * 0.45 * Math.min(1, speed / 30) - lean,
        );
        stamp(g, art.arm, 0, 1.5 * u);
        g.restore();

        for (const d of dust) {
          const s = d.t > 0.22 ? 4 : 2;
          block(g, d.x, d.y - s, s, s, d.hot ? ink.amber : ink.dim);
        }
      },
    };
  },
};
