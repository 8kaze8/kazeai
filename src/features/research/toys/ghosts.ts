/**
 * Beside the post about phantom costs: a ledger in which some rows are
 * ghosts. Shake it and they peel off the page and drift about, soft and
 * stretchy. A caught one squirms; squeezed or flung it bursts into pixels.
 * One that nobody catches goes back to its line. The real rows stay put.
 */
import { clamp } from "@/engine/math";
import { createRng } from "@/engine/rng";
import {
  drawBook,
  drawGhost,
  FIRST,
  LOW,
  makePuffs,
  newGhost,
  NODES,
  SIDE,
  STRIP,
  tallOf,
  tether,
  trail,
  type Ghost,
  type Mode,
  type Node,
} from "./ghostsArt";
import { stamp } from "./pen";
import type { Box, Point, ToyModule } from "./types";

const SLOTS = 4;
/** Seconds a ghost drifts before it goes home, and may take to get there. */
const LIFE = 4.8;
const HOMING = 1.7;
/** Each part of it leaves the page this much later than the one before. */
const PEEL = 0.11;
/** Held this long without moving, it is squeezed until it bursts. */
const SQUEEZE = 0.5;
const FLING = 380;
/** The hand's way with the ledger that shakes out one more. */
const SHAKE = 55;

export const toy: ToyModule = {
  handles: [
    { id: "ledger", label: "ledger" },
    ...Array.from({ length: SLOTS }, (_, i) => ({
      id: `ghost${i + 1}`,
      label: "ghost",
      n: i + 1,
    })),
  ],
  make({ ink, calm }) {
    const rng = createRng(13);
    let box: Box = {
      side: false,
      low: false,
      left: 0,
      right: 294,
      top: 0,
      bottom: 66,
    };
    let u = 2;
    let plan = STRIP;
    let art: ReturnType<typeof drawBook> | null = null;
    /** The ledger's way from its place, and its tilt. */
    const book = { x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0 };
    let bookHeld = false;
    let caught: Ghost | null = null;
    let grip = { x: 0, y: 0 };
    let goal = { x: 0, y: 0 };
    let last = { x: 0, y: 0 };
    let shaken = 0;
    /** Ghosts still to come out, one by one. */
    let due = 0;
    let wait = 0;
    const puffs = makePuffs(rng);
    const ghosts: Ghost[] = Array.from({ length: SLOTS }, (_, n) =>
      newGhost(n),
    );

    const slots = () => (box.side ? SLOTS : 3);
    const wide = () => plan.wide * u;
    const tall = () => tallOf(plan) * u;
    const place = () => ({
      x: box.side ? (box.left + box.right) / 2 : box.left + 4 + wide() / 2,
      y: box.side ? box.bottom - 6 - tall() / 2 : (box.top + box.bottom) / 2,
    });
    const reach = () =>
      box.side ? { x: 14, y: 12 } : { x: 9, y: box.low ? 1 : 3 };
    /** The spare ghosts have no line of their own: they hide in the book. */
    const lined = (s: Ghost) => s.n < plan.pale.length;
    const len = () => (box.low ? 13 : 18) * u;
    const home = (s: Ghost, i: number) => {
      const p = place();
      const row = plan.pale[s.n % plan.pale.length] ?? 0;
      return {
        x:
          p.x +
          book.x +
          wide() / 2 -
          (6 + ((plan.wide - 17) * i) / (NODES - 1)) * u,
        y: p.y + book.y - tall() / 2 + (FIRST + row * plan.pitch + 2) * u,
      };
    };
    /** Each ghost has its own part of the room, so none hides another. */
    const lane = (s: Ghost) => {
      if (!box.side) {
        const from = place().x + wide() / 2 + 6;
        const w = (box.right - from) / 3;
        return {
          x: from + w * (s.n + 0.62),
          y: (box.top + box.bottom) / 2 - u,
        };
      }
      const w = (box.right - box.left) / 2;
      const h = (place().y - tall() / 2 - box.top) / 2;
      return {
        x: box.left + w * ((s.n % 2) + 0.62),
        y: box.top + h * ((s.n >> 1) + 0.5),
      };
    };
    const keep = (p: Node) => {
      const x = clamp(p.x, box.left + 5 * u, box.right - 5 * u);
      const y = clamp(p.y, box.top + 5 * u, box.bottom - 7 * u);
      const hit = x !== p.x || y !== p.y;
      if (x !== p.x) p.vx *= -0.3;
      if (y !== p.y) p.vy *= -0.3;
      p.x = x;
      p.y = y;
      return hit;
    };
    const turnTo = (s: Ghost, mode: Mode) => {
      s.mode = mode;
      s.t = 0;
    };
    const isOut = (s: Ghost) => s.mode !== "line" && s.mode !== "gone";

    const release = () => {
      const free = ghosts.filter((s) => s.n < slots() && !isOut(s));
      const s = free.find((q) => q.mode === "line") ?? free[0];
      if (!s) {
        // All are out already: the shake gives them a fright.
        for (const q of ghosts)
          for (const p of q.mode === "out" ? q.spine : []) {
            p.vx += (rng() - 0.3) * 120;
            p.vy += (rng() - 0.5) * 160;
          }
        return;
      }
      s.size = s.mode === "line" && lined(s) ? 0.6 : 0.1;
      turnTo(s, "out");
      s.peel = 0;
      s.ink = 0;
      s.dir = 1;
      s.squeeze = -1;
      s.spine.forEach((p, i) => Object.assign(p, home(s, i), { vx: 0, vy: 0 }));
    };
    const ask = (n: number) => {
      due = Math.min(slots(), due + n);
    };
    const puff = (s: Ghost) => {
      puffs.add(s.spine, u);
      turnTo(s, lined(s) ? "gone" : "line");
      s.size = 0;
      s.ink = lined(s) ? 0 : 1;
      s.squeeze = -1;
      if (caught === s) caught = null;
    };

    const moveHead = (s: Ghost, p: Node, h: number) => {
      let to: Point = lane(s);
      let k = 9;
      let c = 3.4;
      if (s.mode === "held") {
        to = goal;
        k = 900;
        c = 48;
      } else if (s.squeeze >= 0) {
        to = p;
        c = 30;
      } else if (s.mode === "back" || s.mode === "sink") {
        to = home(s, 0);
        k = 26;
        c = 9;
      } else if (s.mode === "flung") {
        k = 0;
        c = 1.5;
      } else if (!calm()) {
        const sway = box.side ? 16 : box.low ? 5 : 9;
        to = {
          x: to.x + Math.sin(s.t * 1.3 + s.n * 2) * (box.low ? 3 : 8),
          y: to.y + Math.sin(s.t * 2.1 + s.n * 1.7) * sway,
        };
      }
      p.vx += ((to.x - p.x) * k - p.vx * c) * h;
      p.vy += ((to.y - p.y) * k - p.vy * c) * h;
    };
    const moveGhost = (s: Ghost, h: number) => {
      if (s.mode === "hang" && !calm()) turnTo(s, "out");
      if (s.mode === "line" || s.mode === "gone" || s.mode === "hang") {
        if (s.mode === "line") s.ink = Math.min(1, s.ink + h * 3);
        return;
      }
      s.t += h;
      s.peel += h;
      s.beat += h * (s.mode === "held" || s.squeeze >= 0 ? 16 : 5);
      s.face += (s.dir - s.face) * Math.min(1, 6 * h);
      if (s.squeeze >= 0 && s.mode !== "held") {
        s.squeeze += h;
        if (s.squeeze > SQUEEZE) return puff(s);
      }
      const to = s.mode === "sink" ? 0 : s.squeeze >= 0 ? 1.25 : 1;
      s.size += clamp(to - s.size, -4 * h, 4 * h);

      const gap = len() / (NODES - 1);
      let hit = false;
      s.spine.forEach((p, i) => {
        if (s.peel < i * PEEL + 0.05) {
          // Still stuck to the page.
          Object.assign(p, home(s, i), { vx: 0, vy: 0 });
          return;
        }
        const q = s.spine[i - 1];
        if (!q) moveHead(s, p, h);
        else trail(s, i, gap, h, calm());
        p.vx = clamp(p.vx, -1100, 1100);
        p.vy = clamp(p.vy, -1100, 1100);
        p.x += p.vx * h;
        p.y += p.vy * h;
        hit = keep(p) || hit;
        if (q) tether(p, q, gap * 2.6);
      });

      const head = s.spine[0];
      if (!head) return;
      if (s.mode === "flung" && (s.t > 0.24 || (hit && s.t > 0.04)))
        return puff(s);
      if (s.mode === "out" && calm()) {
        if (s.t > 4) turnTo(s, "hang");
      } else if (s.mode === "out" && s.t > LIFE && s.squeeze < 0) {
        turnTo(s, "back");
        s.dir = home(s, 0).x < head.x ? -1 : 1;
      } else if (s.mode === "back") {
        const to0 = home(s, 0);
        const near = Math.hypot(head.x - to0.x, head.y - to0.y) < 3 * u;
        if (near || s.t > HOMING) turnTo(s, "sink");
      } else if (s.mode === "sink" && s.size <= 0) turnTo(s, "line");
    };
    const moveBook = (h: number) => {
      const most = reach();
      const to = bookHeld
        ? {
            x: most.x * Math.tanh(goal.x / 26),
            y: most.y * Math.tanh(goal.y / 26),
          }
        : { x: 0, y: 0 };
      const k = bookHeld ? 1100 : 420;
      const c = bookHeld ? 40 : 15;
      const was = book.vx;
      book.vx += ((to.x - book.x) * k - book.vx * c) * h;
      book.vy += ((to.y - book.y) * k - book.vy * c) * h;
      book.x = clamp(book.x + book.vx * h, -most.x, most.x);
      book.y = clamp(book.y + book.vy * h, -most.y, most.y);
      book.va += (-book.a * 380 - book.va * 14) * h;
      book.va -= clamp(book.vx - was, -30, 30) * 0.006;
      const lean = box.side ? 0.12 : box.low ? 0.02 : 0.05;
      book.a = clamp(book.a + book.va * h, -lean, lean);
    };
    const small = (...v: number[]) => v.every((n) => Math.abs(n) < 0.05);
    const bookRests = () =>
      small(book.x, book.y, book.vx / 9, book.vy / 9, book.a * 9, book.va);
    const find = (id: string) => ghosts.find((s) => s.id === id);

    return {
      resize(b) {
        box = b;
        plan = b.side ? SIDE : b.low ? LOW : STRIP;
        u = b.side && b.right - b.left >= 220 ? 3 : 2;
        art = null;
        bookHeld = false;
        caught = null;
        puffs.clear();
        due = 0;
        for (const s of ghosts) {
          s.squeeze = -1;
          if (s.mode === "gone" && !lined(s)) turnTo(s, "line");
          if (!isOut(s)) continue;
          if (s.n >= slots()) {
            turnTo(s, "line");
            s.size = 0;
            continue;
          }
          // Those outside are put in the new room, each in its own part.
          const at = lane(s);
          s.peel = 9;
          s.size = 1;
          turnTo(s, calm() ? "hang" : "out");
          s.spine.forEach((p, i) => {
            p.x = at.x - (s.dir * len() * i) / (NODES - 1);
            p.y = at.y;
            p.vx = p.vy = 0;
            keep(p);
          });
        }
      },
      step(h) {
        moveBook(h);
        wait = Math.max(0, wait - h);
        if (due > 0 && wait === 0) {
          due -= 1;
          wait = 0.17;
          release();
        }
        for (const s of ghosts) moveGhost(s, h);
        puffs.step(h);
      },
      busy: () =>
        due > 0 ||
        puffs.any() ||
        !bookRests() ||
        ghosts.some(
          (s) =>
            (isOut(s) && s.mode !== "hang") || (s.mode === "line" && s.ink < 1),
        ),
      dirty: () =>
        ghosts.some(
          (s) => s.mode !== "line" && s.mode !== "back" && s.mode !== "sink",
        ),
      reset() {
        bookHeld = false;
        caught = null;
        due = 0;
        for (const s of ghosts) {
          s.squeeze = -1;
          if (s.mode === "gone") turnTo(s, "line");
          else if (isOut(s)) {
            turnTo(s, "back");
            s.dir = -1;
          }
        }
      },
      spot(id) {
        if (id === "ledger") {
          const p = place();
          return { x: p.x + book.x, y: p.y + book.y, w: wide(), h: tall() };
        }
        const s = find(id);
        const a = s?.spine[1];
        if (!s || !a || !isOut(s) || s.mode === "flung" || s.mode === "sink")
          return null;
        return { x: a.x, y: a.y, w: box.low ? 44 : 20 * u, h: 11 * u };
      },
      press(id, down) {
        if (id === "ledger") {
          if (down) book.va += 1.2;
          return;
        }
        const s = find(id);
        if (s && isOut(s)) s.squeeze = down ? 0 : -1;
      },
      grab(id, at) {
        last = at;
        if (id === "ledger") {
          bookHeld = true;
          grip = at;
          goal = { x: 0, y: 0 };
          shaken = SHAKE * 0.6;
          return;
        }
        const s = find(id);
        const head = s?.spine[0];
        if (!s || !head || !isOut(s)) return;
        caught = s;
        s.squeeze = -1;
        s.peel = 9;
        turnTo(s, "held");
        // Taken by the head, wherever the hand got it.
        grip = { x: 0, y: 0 };
        goal = at;
      },
      move(at) {
        goal = { x: at.x - grip.x, y: at.y - grip.y };
        if (bookHeld) {
          shaken += Math.hypot(at.x - last.x, at.y - last.y);
          for (; shaken >= SHAKE; shaken -= SHAKE) ask(1);
        }
        last = at;
      },
      drop(d) {
        bookHeld = false;
        const s = caught;
        caught = null;
        if (!s) return;
        const head = s.spine[0];
        if (head && Math.hypot(d.vx, d.vy) > FLING) {
          head.vx = clamp(d.vx, -1000, 1000);
          head.vy = clamp(d.vy, -1000, 1000);
          return turnTo(s, "flung");
        }
        turnTo(s, "out");
        s.t = 1.2;
        s.dir = 1;
      },
      tap(id) {
        if (id === "ledger") {
          book.vx += (rng() < 0.5 ? -1 : 1) * 260;
          book.vy -= 90;
          return ask(2);
        }
        const s = find(id);
        if (s && isOut(s) && s.mode !== "flung") puff(s);
      },
      arrow(id, dx, dy) {
        if (id === "ledger") {
          book.vx += dx * 260;
          book.vy += dy * 200;
          ask(1);
          return true;
        }
        const s = find(id);
        const head = s?.spine[0];
        if (!s || !head || !isOut(s)) return false;
        turnTo(s, "out");
        s.t = 1.2;
        if (dx) s.dir = dx;
        head.vx += dx * 260;
        head.vy += dy * 200;
        return true;
      },
      draw(g) {
        art ??= drawBook(ink, u, plan);
        const p = place();
        g.save();
        g.translate(p.x + book.x, p.y + book.y);
        if (Math.abs(book.a) > 0.002) g.rotate(book.a);
        stamp(g, art.book, 0, 0);
        for (const s of ghosts) {
          const row = plan.pale[s.n];
          if (row === undefined || s.ink <= 0) continue;
          stamp(
            g,
            art.row,
            wide() / 2 - 2 * u - art.row.w / 2,
            -tall() / 2 + (FIRST + row * plan.pitch + 1.5) * u,
            { alpha: s.ink * 0.6 },
          );
        }
        g.restore();
        for (const s of ghosts) {
          if (!isOut(s)) continue;
          const pressed = s.mode === "held" || s.squeeze >= 0;
          const tired = s.mode === "back" || s.mode === "sink";
          drawGhost(g, ink, u, {
            spine: s.spine,
            rest: len(),
            size: s.size,
            beat: s.beat,
            face: s.face,
            mood: pressed ? "caught" : tired ? "sleepy" : "calm",
          });
        }
        puffs.draw(g, ink, u);
      },
    };
  },
};
