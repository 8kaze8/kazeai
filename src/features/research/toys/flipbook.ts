/**
 * Beside the storyboard-to-video post: a flipbook. The edges of the pages
 * lie fanned under the finger; pull them over and the little ad on them
 * moves, forward and back, and a flick lets the pages run on.
 */
import { clamp } from "@/engine/math";
import { COLS, pages, PAGES, ROWS } from "./flipbookArt";
import { block } from "./pen";
import type { Box, ToyModule } from "./types";

/** How far the hand pulls for one page, px. */
const PULL = 11;
/** Pages per second at most, or the eye sees no picture. */
const FASTEST = 34;
/** The part of a page's way in which it goes over; before, it lies still. */
const LIES = 0.45;
/** Edges seen on each side. */
const FAN = 8;

export const toy: ToyModule = {
  handles: [{ id: "book", label: "book" }],
  make({ ink }) {
    let art: HTMLCanvasElement[] | null = null;
    let box: Box = {
      side: false,
      low: false,
      left: 92,
      right: 386,
      top: 2,
      bottom: 66,
    };
    /** The page on top, with the part of the next turn; it never wraps. */
    let at = 0;
    let v = 0;
    let to: number | null = null;
    let held = false;
    let from = { x: 0, at: 0 };
    let want = 0;
    /** The thumb presses the pages together, 0 to 1. */
    let down = 0;
    let press = 0;

    const cell = () => {
      if (box.low) return 2;
      if (!box.side) return 3;
      return clamp(Math.floor((box.right - box.left - 40) / COLS), 3, 6);
    };
    const wide = () => COLS * cell();
    const high = () => ROWS * cell();
    const mid = () => (box.left + box.right) / 2;
    const cy = () =>
      box.side ? box.bottom - 26 - high() / 2 : (box.top + box.bottom) / 2 - 1;
    /** The room for the fan on one side. */
    const room = () =>
      Math.min(PULL * 7, (box.right - box.left - wide()) / 2 - 3);
    const lie = () => {
      at = Math.round(at);
      v = 0;
      to = null;
    };
    const nth = (n: number) => ((n % PAGES) + PAGES) % PAGES;
    const run = (speed: number) => {
      to = null;
      v = clamp(speed, -FASTEST, FASTEST);
    };

    return {
      resize(b) {
        box = b;
        held = false;
        lie();
      },
      step(h) {
        press += clamp(down - press, -12 * h, 12 * h);
        if (held) {
          const was = at;
          at += (want - at) * Math.min(1, 45 * h);
          v = (at - was) / h;
          return;
        }
        if (to !== null) {
          v += ((to - at) * 60 - v * 15) * h;
          v = clamp(v, -FASTEST, FASTEST);
          at += v * h;
          if (Math.abs(to - at) < 0.02 && Math.abs(v) < 0.3) {
            at = to;
            lie();
          }
          return;
        }
        if (!v) return;
        const slow = (Math.abs(v) * 0.9 + 5) * h;
        v = Math.abs(v) < slow ? 0 : v - Math.sign(v) * slow;
        at += v * h;
        // The last page falls over by its own weight.
        if (Math.abs(v) < 4)
          to = v > 0 ? Math.ceil(at) : v < 0 ? Math.floor(at) : Math.round(at);
      },
      busy: () => v !== 0 || to !== null || press !== down,
      dirty: () => nth(Math.round(to ?? at)) !== 0,
      reset() {
        held = false;
        to = Math.round(at / PAGES) * PAGES;
      },
      spot: () => ({
        x: mid(),
        y: cy(),
        w: wide() + room() * 2,
        h: high() + 4,
      }),
      press(_, on) {
        down = on ? 1 : 0;
      },
      grab(_, p) {
        held = true;
        to = null;
        v = 0;
        from = { x: p.x, at };
        want = at;
      },
      move(p) {
        want = from.at + (from.x - p.x) / PULL;
      },
      drop({ vx }) {
        if (!held) return;
        held = false;
        run(-vx / PULL);
        if (Math.abs(v) < 4) to = Math.round(want);
      },
      tap() {
        // Enough to run through the whole book once.
        run(24);
      },
      arrow(_, dx, dy) {
        const d = dx || dy;
        to = Math.round(to ?? at) + d;
        return true;
      },
      draw(g) {
        art ??= pages(ink);
        const book = art;
        const c = cell();
        const w = wide();
        const h = high();
        const x0 = Math.round(mid() - w / 2);
        const y0 = Math.round(cy() - h / 2);
        const top = Math.floor(at + 1e-6);
        const part = at - top;
        const turn = clamp((part - LIES) / (1 - LIES), 0, 1);
        const reach = room();
        /** Where the k-th edge from the picture lies: closer and closer. */
        const fan = (k: number) =>
          reach * (1 - Math.exp((-k * PULL) / Math.max(20, reach * 0.8)));
        const squeeze = 1 - press * 0.12;

        // the table under it
        block(
          g,
          x0 - reach,
          y0 + h + (box.side ? 4 : 1),
          w + reach * 2,
          box.side ? 4 : 2,
          ink.night,
        );

        // the edges: a sliver of each page still to come, or already seen
        const sliver = (k: number, right: boolean) => {
          const a = fan(Math.max(0, k - 1)) * squeeze;
          const b = fan(k) * squeeze;
          if (b - a < 0.8) return;
          const small = Math.min(k, 9) * (box.low ? 0.7 : 1);
          const x = right ? x0 + w + a : x0 - b;
          const y = y0 + small;
          const tall = h - small * 2;
          block(g, x, y, b - a, tall, ink.night);
          const inner = Math.max(1, b - a - 2);
          const ix = right ? x : x + 2;
          const pic = book[nth(right ? top + Math.ceil(k) : top)];
          if (right && pic) {
            const s = Math.min(3, Math.max(1, inner / c));
            g.drawImage(pic, COLS - s, 0, s, ROWS, ix, y + 2, inner, tall - 4);
            // the cut edge of the paper
            block(g, ix + inner - 2, y + 2, 2, tall - 4, ink.ink);
          } else {
            block(g, ix, y + 2, inner, tall - 4, ink.dim);
            block(g, ix, y + 2, Math.min(2, inner), tall - 4, ink.ink);
          }
        };
        for (let k = FAN; k >= 1; k--) {
          sliver(k - part, true);
          sliver(k - 1 + part, false);
        }

        // the page that lies on top, under the one going over
        const flat = book[nth(turn > 0 ? top + 1 : top)];
        block(g, x0 - 2, y0 - 2, w + 4, h + 4, ink.night);
        if (flat) g.drawImage(flat, x0, y0, w, h);
        block(g, x0 + w - 2, y0, 2, h, ink.ink);
        if (turn <= 0) {
          // a corner that asks for a thumb
          for (let i = 0; i < 4; i++) {
            block(g, x0 + w - (4 - i) * c, y0 + h - (i + 1) * c, c, c, ink.ink);
            const n = (3 - i) * c;
            if (i) block(g, x0 + w - n - c, y0 + h - c * i, c, c * i, ink.dim);
          }
          return;
        }
        const pic = book[nth(top)];
        const bend = Math.cos(turn * Math.PI);
        const lift = Math.sin(turn * Math.PI) * (box.side ? c * 4 : c * 1.4);
        // Column by column, so that the paper curls up as it goes over.
        const n = 16;
        const span = bend > 0 ? w : Math.min(w, reach + 4);
        for (let i = 0; i < n; i++) {
          const a = x0 + (span * bend * i) / n;
          const b = x0 + (span * bend * (i + 1)) / n;
          const y = y0 - lift * ((i + 1) / n) ** 2;
          const x = Math.min(a, b);
          const cw = Math.max(1, Math.abs(b - a) + 0.5);
          block(g, x, y - 2, cw, h + 4, ink.night);
          if (bend > 0 && pic)
            g.drawImage(pic, (COLS * i) / n, 0, COLS / n, ROWS, x, y, cw, h);
          else block(g, x, y, cw, h, i % 4 === 3 ? ink.dim : ink.ink);
        }
        const ex = x0 + span * bend;
        block(g, ex - 1, y0 - lift - 2, 3, h + 4, ink.night);
        block(g, ex - 1, y0 - lift, 2, h, ink.ink);
      },
    };
  },
};
