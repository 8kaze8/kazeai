/**
 * Beside the hybrid search post: a horseshoe magnet with two faces, for the
 * two searches. One pulls the bubbles (meaning), the other the code tokens
 * (the exact word); a tap turns it over. What it doesn't look for only
 * shivers. A shake drops the catch.
 */
import { clamp } from "@/engine/math";
import { createRng } from "@/engine/rng";
import { magnetArt, type MagnetArt, type Note } from "./magnetArt";
import { block, nook, stamp } from "./pen";
import type { Box, Point, ToyModule } from "./types";

const GRAVITY = 950;
const FASTEST = 1300;
/** The pull at the tips, and how far it takes to fade to a third. */
const PULL = 5600;
const FADE = 44;
/** Nothing is felt further off than this. */
const REACH = 150;
/** However it lies by then, it stays so. */
const LONGEST = 3.6;

export const toy: ToyModule = {
  handles: [{ id: "magnet", label: "magnet" }],
  make({ ink }) {
    const rnd = createRng(31);
    let art: MagnetArt | null = null;
    let box: Box = {
      side: false,
      low: false,
      left: 92,
      right: 386,
      top: 2,
      bottom: 66,
    };
    const all = ([0, 1, 0, 1, 0, 1, 0, 1] as const).map((kind, i): Note => ({
      kind,
      face: i >> 1,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      turn: 0,
      spin: 0,
      flat: 0,
      clings: false,
      loose: 0,
      seen: { x: 0, y: 0 },
    }));
    let notes: Note[] = [];
    const shoe = { x: 0, y: 0, vx: 0, vy: 0, tilt: 0 };
    let shoeSeen = { x: 0, y: 0 };
    let pole: 0 | 1 = 0;
    /** Turning over, 1 to 0; the face changes half way. */
    let flip = 0;
    /** After a tap it calls its own from everywhere for a moment, s. */
    let surge = 0;
    let held = false;
    let grip = { x: 0, y: 0 };
    let hand = { x: 0, y: 0 };
    let live = false;
    let homing = false;
    let touched = false;
    let placed = false;
    let age = 0;
    let look = 0;
    let clock = 0;
    /** The strokes of a shake: the last direction and the turns so far. */
    let way = 0;
    let turns = 0;
    let sinceTurn = 0;

    const cell = () => (box.side ? 4 : 2);
    const r = () => cell() * 4.25;
    const hw = () => (box.low ? 15 : 17) * 0.5 * cell();
    const hh = () => (box.low ? 12 : 15) * 0.5 * cell();
    const floor = () => box.bottom - (box.low ? 3 : 4);
    const fit = (v: number, a: number, b: number) =>
      clamp(v, a, Math.max(a, b));
    const home = (i: number): Point => {
      const x0 = box.left + (box.side ? 0 : hw() * 2 + 14);
      const n = notes.length;
      const room = box.right - x0;
      const each = Math.max(r() * 2 + 1, room / n);
      const perRow = Math.max(1, Math.floor((room + 1) / each));
      const row = Math.floor(i / perRow);
      return {
        x: fit(
          x0 + each * ((i % perRow) + 0.5) + row * r(),
          box.left + r(),
          box.right - r(),
        ),
        y: floor() - r() - row * r() * 1.75,
      };
    };
    /** On the desk it hangs from a peg, over the notes. */
    const shoeHome = () =>
      box.side
        ? { x: (box.left + box.right) / 2, y: floor() - hh() - 66 }
        : { x: box.left + hw() + 4, y: floor() - hh() };
    const wake = () => {
      live = true;
      homing = false;
      touched = true;
      age = look = 0;
    };
    const shakeOff = () => {
      for (const n of notes) {
        if (!n.clings) continue;
        n.clings = false;
        n.loose = 1.1;
        n.vx = shoe.vx * 0.25 + (n.x < shoe.x ? -1 : 1) * (90 + rnd() * 160);
        n.vy = -40 - rnd() * 90;
        n.spin = (rnd() - 0.5) * 22;
      }
    };
    const turnOver = () => {
      wake();
      pole = pole ? 0 : 1;
      flip = 1;
      surge = 1.1;
      for (const n of notes) {
        n.loose = 0;
        if (n.clings) n.vx += (n.x < shoe.x ? -1 : 1) * 130;
        n.clings = false;
      }
    };
    /** A stroke back within a third of a second counts as shaking. */
    const feelShake = (h: number) => {
      sinceTurn += h;
      if (sinceTurn > 0.34) turns = 0;
      const v = Math.abs(shoe.vx) > Math.abs(shoe.vy) ? shoe.vx : shoe.vy;
      if (Math.abs(v) < 170 || Math.sign(v) === way) return;
      way = Math.sign(v);
      turns++;
      sinceTurn = 0;
      if (turns < 4) return;
      turns = 0;
      shakeOff();
    };

    const moveShoe = (h: number) => {
      if (held) {
        shoe.vx += ((hand.x - shoe.x) * 1500 - shoe.vx * 62) * h;
        shoe.vy += ((hand.y - shoe.y) * 1500 - shoe.vy * 62) * h;
        feelShake(h);
      } else shoe.vy += GRAVITY * h;
      shoe.vx = clamp(shoe.vx, -FASTEST, FASTEST);
      shoe.vy = clamp(shoe.vy, -FASTEST, FASTEST);
      shoe.x += shoe.vx * h;
      shoe.y += shoe.vy * h;
      const a = box.left + hw();
      const b = box.right - hw();
      if (shoe.x < a || shoe.x > b) {
        shoe.x = fit(shoe.x, a, b);
        shoe.vx *= -0.3;
      }
      if (shoe.y < box.top + hh()) {
        shoe.y = box.top + hh();
        shoe.vy = Math.max(0, shoe.vy);
      }
      const low = floor() - hh();
      if (shoe.y >= low) {
        shoe.y = low;
        // Heavy: one short bounce, then it slides to a stop.
        shoe.vy = shoe.vy > 160 ? shoe.vy * -0.22 : Math.min(0, shoe.vy);
        if (!held) {
          const slow = 1100 * h;
          const v = Math.abs(shoe.vx);
          shoe.vx = v < slow ? 0 : shoe.vx - Math.sign(shoe.vx) * slow;
        }
      }
      const lean = clamp(shoe.vx / 1100, -0.4, 0.4);
      shoe.tilt += (lean - shoe.tilt) * Math.min(1, 14 * h);
    };
    const pull = (n: Note, h: number) => {
      const tip = shoe.x + (n.x < shoe.x ? -1 : 1) * (hw() - cell() * 2.5);
      const dx = tip - n.x;
      const dy = shoe.y + hh() - n.y;
      const far = Math.hypot(dx, dy) || 1;
      if (n.loose > 0) {
        if (held) n.loose -= h;
        if (far > 95) n.loose = 0;
        return;
      }
      let force = far < REACH ? PULL * Math.exp(-far / FADE) : 0;
      if (surge > 0) force = Math.max(force, 1500);
      n.vx += (dx / far) * force * h;
      n.vy += (dy / far) * force * h;
      const near = far < r() * 2.3;
      if (near) {
        // It hangs on: its speed becomes the magnet's.
        const k = Math.min(1, 20 * h);
        if (!n.clings) {
          n.flat = clamp(Math.hypot(n.vx - shoe.vx, n.vy) / 420, 0.2, 1);
          n.spin += (rnd() - 0.5) * 16;
        }
        n.vx += (shoe.vx - n.vx) * k;
        n.vy += (shoe.vy - n.vy) * k;
        n.spin -= n.spin * k * 0.4;
      }
      n.clings = near || (n.clings && far < r() * 4);
    };
    /** The magnet is solid; what it comes down on slips out sideways. */
    const offShoe = (n: Note, h: number) => {
      if (held && n.kind !== pole) return;
      const px = clamp(n.x, shoe.x - hw(), shoe.x + hw());
      const py = clamp(n.y, shoe.y - hh(), shoe.y + hh());
      const dx = n.x - px;
      const dy = n.y - py;
      const far = Math.hypot(dx, dy);
      if (far >= r()) return;
      const pinned = dy > 0 && n.y > floor() - r() - 2;
      if (far < 0.01 || pinned || n.kind !== pole) {
        const room = hw() + r() * 2;
        let dir = n.x < shoe.x ? -1 : 1;
        if (shoe.x - room < box.left) dir = 1;
        else if (shoe.x + room > box.right) dir = -1;
        n.x += dir * 260 * h;
        return;
      }
      const nx = dx / far;
      const ny = dy / far;
      n.x += nx * (r() - far);
      n.y += ny * (r() - far);
      const into = (n.vx - shoe.vx) * nx + (n.vy - shoe.vy) * ny;
      if (into < 0) {
        n.vx -= into * nx;
        n.vy -= into * ny;
      }
    };
    const apart = () => {
      const d = r() * 2;
      for (let i = 0; i < notes.length; i++)
        for (let j = i + 1; j < notes.length; j++) {
          const a = notes[i];
          const b = notes[j];
          if (!a || !b) continue;
          // The catch slips past the others; they part once it is let go.
          const strange = a.kind !== b.kind;
          if (strange && (held || surge > 0)) continue;
          const dx = b.x - a.x || 0.01;
          const dy = b.y - a.y;
          const far = Math.hypot(dx, dy);
          if (far >= d) continue;
          const nx = dx / far;
          const ny = dy / far;
          const gap = Math.min(
            (d - far) * 0.4,
            strange ? (box.side ? 2 : 0.4) : d,
          );
          a.x -= nx * gap;
          a.y -= ny * gap;
          b.x += nx * gap;
          b.y += ny * gap;
          const into = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (into >= 0) continue;
          a.vx += into * nx * 0.55;
          a.vy += into * ny * 0.55;
          b.vx -= into * nx * 0.55;
          b.vy -= into * ny * 0.55;
        }
    };
    const keep = (n: Note, h: number) => {
      if (n.x < box.left + r() || n.x > box.right - r()) {
        n.x = fit(n.x, box.left + r(), box.right - r());
        n.vx *= -0.35;
      }
      if (n.y < box.top + r()) {
        n.y = box.top + r();
        n.vy = Math.max(0, n.vy);
      }
      if (n.y < floor() - r()) return;
      n.y = floor() - r();
      n.vy = n.vy > 110 ? n.vy * -0.35 : Math.min(0, n.vy);
      const slow = 330 * h;
      n.vx = Math.abs(n.vx) < slow ? 0 : n.vx - Math.sign(n.vx) * slow;
      if (Math.abs(n.vx) > 45) n.spin = n.vx / r();
      else {
        // It rocks and comes to lie on a side.
        const q = Math.PI / 2;
        const flat = Math.round(n.turn / q) * q;
        n.spin += ((flat - n.turn) * 380 - n.spin * 20) * h;
      }
    };
    const goHome = (h: number) => {
      const k = Math.min(1, 11 * h);
      let far = 0;
      const near = (p: Point, to: Point) => {
        p.x += (to.x - p.x) * k;
        p.y += (to.y - p.y) * k;
        far = Math.max(far, Math.hypot(to.x - p.x, to.y - p.y));
      };
      near(shoe, shoeHome());
      shoe.tilt -= shoe.tilt * k;
      notes.forEach((n, i) => {
        near(n, home(i));
        n.turn -= n.turn * k;
      });
      if (far < 0.4) lay();
    };
    const lay = () => {
      Object.assign(shoe, shoeHome(), { vx: 0, vy: 0, tilt: 0 });
      notes.forEach((n, i) =>
        Object.assign(n, home(i), {
          vx: 0,
          vy: 0,
          turn: 0,
          spin: 0,
          flat: 0,
          loose: 0,
          clings: false,
        }),
      );
      live = homing = false;
      flip = surge = 0;
    };
    /** Asleep once a look finds everything where it was. */
    const rest = (h: number) => {
      age += h;
      look += h;
      if (look < 0.16) return;
      look = 0;
      let moved = Math.hypot(shoe.x - shoeSeen.x, shoe.y - shoeSeen.y);
      shoeSeen = { x: shoe.x, y: shoe.y };
      for (const n of notes) {
        moved = Math.max(moved, Math.hypot(n.x - n.seen.x, n.y - n.seen.y));
        n.seen.x = n.x;
        n.seen.y = n.y;
      }
      if (age < 0.3 || flip > 0 || surge > 0) return;
      if (moved > 0.7 && age < LONGEST) return;
      live = false;
      shoe.vx = shoe.vy = shoe.tilt = 0;
      for (const n of notes) n.vx = n.vy = n.spin = n.flat = 0;
    };

    return {
      resize(b) {
        const old = box;
        const was = floor();
        const had = notes.length;
        box = b;
        art = null;
        const wide = b.right - b.left;
        const many = wide > 290 ? 8 : wide > 220 ? 6 : 4;
        notes = all.slice(0, b.side ? many : b.low ? 5 : 6);
        held = false;
        if (!placed || !touched || old.side !== b.side) lay();
        else {
          const k = (b.right - b.left) / Math.max(1, old.right - old.left);
          const put = (p: Point, mx: number, my: number) => {
            const x = b.left + (p.x - old.left) * k;
            p.x = fit(x, b.left + mx, b.right - mx);
            p.y = fit(floor() - (was - p.y), b.top + my, floor() - my);
          };
          put(shoe, hw(), hh());
          notes.forEach((n, i) => {
            if (i >= had) Object.assign(n, home(i));
            else put(n, r(), r());
          });
          live = true;
          age = look = 0;
        }
        placed = true;
      },
      step(h) {
        if (homing) return goHome(h);
        if (!live && !held) return;
        clock += h;
        flip = Math.max(0, flip - h * 3.4);
        surge = Math.max(0, surge - h);
        moveShoe(h);
        // Towards the end everything gets thick and slow.
        const thick = held ? 0.6 : 0.6 + Math.max(0, age - 1.6) * 9;
        for (const n of notes) {
          n.vy += GRAVITY * h;
          if (n.kind === pole) pull(n, h);
          else n.clings = false;
          n.vx = clamp(n.vx * (1 - thick * h), -FASTEST, FASTEST);
          n.vy = clamp(n.vy * (1 - thick * h), -FASTEST, FASTEST);
          n.x += n.vx * h;
          n.y += n.vy * h;
          n.spin = clamp(n.spin * (1 - 1.5 * h), -26, 26);
          n.turn += n.spin * h;
          n.flat = Math.max(0, n.flat - h * 6);
        }
        apart();
        for (const n of notes) {
          offShoe(n, h);
          keep(n, h);
        }
        if (!held) rest(h);
      },
      busy: () => live || homing,
      dirty: () => touched,
      reset() {
        held = false;
        touched = false;
        homing = true;
        live = false;
        pole = 0;
        flip = surge = 0;
        for (const n of notes) n.clings = false;
      },
      spot: () => ({ x: shoe.x, y: shoe.y, w: hw() * 2 + 6, h: hh() * 2 + 6 }),
      grab(_, at) {
        wake();
        held = true;
        way = turns = 0;
        grip = { x: at.x - shoe.x, y: at.y - shoe.y };
        hand = { x: shoe.x, y: shoe.y };
        for (const n of notes) n.loose = 0;
      },
      move(at) {
        const { x, y } = grip;
        hand.x = fit(at.x - x, box.left + hw(), box.right - hw());
        hand.y = fit(at.y - y, box.top + hh(), floor() - hh());
      },
      drop({ vx, vy }) {
        if (!held) return;
        held = false;
        wake();
        shoe.vx = clamp(vx, -700, 700);
        shoe.vy = clamp(vy, -500, 500);
      },
      tap() {
        turnOver();
        shoe.vy = box.side ? -330 : -230;
      },
      arrow(_, dx) {
        wake();
        if (dx) {
          for (const n of notes) n.loose = 0;
          shoe.vx = dx * 380;
          shoe.vy = -120;
        } else {
          // Up or down: a hop that shakes the catch off.
          shakeOff();
          shoe.vy = box.side ? -330 : -200;
        }
        return true;
      },
      draw(g) {
        art ??= magnetArt(ink, cell(), box.low);
        const pics = art;
        if (box.side) {
          nook(g, box, 176, ink);
          const peg = shoeHome();
          const y = peg.y - hh() + 5 * cell();
          block(g, peg.x - 6, y - 2, 12, 12, ink.night);
          block(g, peg.x - 4, y, 8, 8, ink["tile-c"]);
          block(g, peg.x - 4, y, 8, 2, ink.amber);
        }
        block(g, box.left, floor(), box.right - box.left, 2, ink.line);
        for (const n of notes) {
          const set = pics.notes[n.kind];
          const pic = set[n.face % set.length];
          if (!pic) continue;
          let dx = 0;
          if (live && n.kind !== pole) {
            const far = Math.hypot(n.x - shoe.x, n.y - shoe.y);
            const fear = clamp(1.5 - far / 75, 0, 1);
            dx = Math.sin(clock * 75 + n.face * 2) * fear * 1.8;
          }
          stamp(g, pic, n.x + dx, n.y, {
            turn: n.turn + dx * 0.06,
            sx: 1 + n.flat * 0.22,
            sy: 1 - n.flat * 0.28,
          });
        }
        const shown = flip > 0.5 ? 1 - pole : pole;
        stamp(g, pics.shoe[shown ? 1 : 0], shoe.x, shoe.y, {
          turn: shoe.tilt,
          sx: flip > 0 ? Math.max(0.08, Math.abs(1 - 2 * flip)) : 1,
        });
      },
    };
  },
};
