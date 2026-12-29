/**
 * Beside the ad localization post: one button, made of rubber. Pull an edge
 * and the next longer translation pops in as soon as it fits; push it in
 * and the words get squeezed until a shorter one takes over. Let go and it
 * springs to the size of the word it holds.
 */
import { clamp } from "@/engine/math";
import { block, nook } from "./pen";
import type { Box, Point, ToyModule } from "./types";

/** "Buy" as five shops say it, shortest first. */
const WORDS = ["Buy", "Satın al", "Jetzt kaufen", "Comprar ahora"] as const;
/** The width each word needs, padding included. */
const NEED = [76, 104, 136, 156] as const;
const FONT = '400 24px "Jersey 10", monospace';
const TALL = 40;
/** On a narrow desk the words break in two lines, so all of them fit. */
const NARROW = [72, 84, 98, 110] as const;
/** A word is squeezed to this share of its width before it gives up. */
const GIVE = 0.74;

/** The rubber between the edges, and each edge's hold on its place. */
const PULL = 90;
const HOME = 420;
const DRAG = 11;

interface Edge extends Point {
  vx: number;
  vy: number;
}
type Side = "left" | "right";

export const toy: ToyModule = {
  handles: [
    { id: "right", label: "right" },
    { id: "left", label: "left" },
  ],
  make({ ink }) {
    let box: Box = {
      side: false,
      low: false,
      left: 0,
      right: 200,
      top: 0,
      bottom: 66,
    };
    let word = 0;
    /** How far the button is pressed in, 0 to 1, and the word's little jump. */
    let down = 0;
    let press = 0;
    let hop = 0;
    let held: Side | null = null;
    let grip = { x: 0, y: 0 };
    const edge: Record<Side, Edge> = {
      left: { x: 0, y: 0, vx: 0, vy: 0 },
      right: { x: 0, y: 0, vx: 0, vy: 0 },
    };
    const cx = () => (box.left + box.right) / 2;
    const cy = () => (box.side ? box.bottom - 86 : (box.top + box.bottom) / 2);
    const narrow = () => box.side && box.right - box.left < 200;
    const tall = () => (box.side ? 56 : box.low ? 30 : TALL);
    const needs = () => (narrow() ? NARROW : NEED);
    const need = () => needs()[word] ?? NEED[0];
    const width = () => edge.right.x - edge.left.x;
    /** How far an edge may go up or down. */
    const sway = () => (box.side ? 48 : Math.max(0, cy() - box.top - 18));
    const keep = (e: Edge) => {
      e.x = clamp(e.x, box.left + 2, box.right - 2);
      e.y = clamp(e.y, cy() - sway(), cy() + sway());
    };
    const settle = () => {
      for (const s of ["left", "right"] as const)
        Object.assign(edge[s], {
          x: cx() + ((s === "left" ? -1 : 1) * need()) / 2,
          y: cy(),
          vx: 0,
          vy: 0,
        });
    };
    const say = (n: number) => {
      const next = clamp(n, 0, WORDS.length - 1);
      if (next === word) return false;
      word = next;
      hop = 1;
      return true;
    };
    /** An edge with nobody's hand on it. */
    const free = (e: Edge, other: Edge, dir: number, h: number) => {
      const home = cx() + (dir * need()) / 2;
      const taut = other.x + dir * need();
      e.vx += ((taut - e.x) * PULL + (home - e.x) * HOME - e.vx * DRAG) * h;
      e.vy += ((other.y - e.y) * PULL + (cy() - e.y) * HOME - e.vy * DRAG) * h;
      e.x += e.vx * h;
      e.y += e.vy * h;
      keep(e);
    };
    return {
      resize(b) {
        box = b;
        settle();
      },
      step(h) {
        const { left, right } = edge;
        if (held !== "left") free(left, right, -1, h);
        if (held !== "right") free(right, left, 1, h);
        if (held) {
          const longer = needs()[word + 1];
          if (longer && width() >= longer) say(word + 1);
          else if (width() < need() * GIVE) say(word - 1);
        }
        const near = (v: number, to: number, k: number) =>
          Math.abs(to - v) < 0.01 ? to : v + (to - v) * Math.min(1, k * h);
        press = near(press, down, 40);
        hop = near(hop, 0, 9);
      },
      busy: () =>
        press !== down ||
        hop > 0 ||
        Object.values(edge).some((e) => Math.hypot(e.vx, e.vy) > 2) ||
        Math.abs(width() - need()) > 0.6 ||
        Math.abs(edge.left.y - cy()) + Math.abs(edge.right.y - cy()) > 0.6,
      dirty: () => word > 0,
      reset() {
        say(0);
      },
      spot(id) {
        const e = edge[id as Side];
        // The two never overlap, however narrow the button is squeezed.
        const mid = (edge.left.x + edge.right.x) / 2;
        return id === "left"
          ? { x: Math.min(e.x + 12, mid - 22), y: e.y, h: 48 }
          : { x: Math.max(e.x - 12, mid + 22), y: e.y, h: 48 };
      },
      press(_, on) {
        down = on ? 1 : 0;
      },
      grab(id, at) {
        held = id as Side;
        const e = edge[held];
        grip = { x: at.x - e.x, y: at.y - e.y };
      },
      move(at) {
        if (!held) return;
        const e = edge[held];
        e.x = at.x - grip.x;
        e.y = at.y - grip.y;
        keep(e);
        // It can be pushed flat, not inside out.
        if (held === "right") e.x = Math.max(e.x, edge.left.x + 34);
        else e.x = Math.min(e.x, edge.right.x - 34);
      },
      drop({ vx, vy }) {
        if (!held) return;
        edge[held].vx = clamp(vx, -900, 900);
        edge[held].vy = clamp(vy, -500, 500);
        held = null;
      },
      tap(id) {
        // A tap plucks the edge; the button takes the next word, or the first.
        const dir = id === "left" ? -1 : 1;
        if (!say(word + 1)) say(0);
        edge[id as Side].vx += dir * 260;
      },
      arrow: (id, dx) => dx !== 0 && say(word + (id === "left" ? -dx : dx)),
      draw(g) {
        const { left, right } = edge;
        if (box.side) nook(g, box, 176, ink);
        const w = width();
        const h = tall() * clamp((need() / w) ** 0.45, 0.72, 1.3);
        const sink = press * 3;
        // Slices, so that a pulled edge bends the whole button.
        const n = Math.max(1, Math.round(w / 4));
        const at = (i: number) => {
          const t = i / n;
          const s = t * t * (3 - 2 * t);
          return left.y + (right.y - left.y) * s;
        };
        const slices = (
          x0: number,
          x1: number,
          up: number,
          low: number,
          fill: string,
        ) => {
          for (let i = x0; i < x1; i++)
            block(
              g,
              left.x + (w * i) / n,
              Math.round(at(i + 0.5) + up),
              w / n + 0.5,
              low - up,
              fill,
            );
        };
        slices(1, n - 1, -h / 2 + 4, h / 2 + 4, ink.night);
        slices(0, n, -h / 2 + 4 + sink, h / 2 - 2 + sink, ink.night);
        slices(1, n - 1, -h / 2 + sink, h / 2 - 2 + sink, ink.night);
        slices(1, n - 1, -h / 2 + 2 + sink, h / 2 - 4 + sink, ink.amber);
        slices(1, n - 1, h / 2 - 8 + sink, h / 2 - 4 + sink, ink.coral);
        if (box.side)
          slices(1, n - 1, -h / 2 + 2 + sink, -h / 2 + 5 + sink, ink.ink);
        // the grips
        for (const x of [left.x + 8, right.x - 10])
          for (const dy of [-6, 0, 6])
            block(
              g,
              x,
              Math.round((x < cx() ? left.y : right.y) + dy - 2 + sink),
              2,
              3,
              ink.night,
            );
        const text = WORDS[word] ?? WORDS[0];
        const lines = narrow() ? text.split(" ") : [text];
        g.font = FONT;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillStyle = ink.night;
        g.translate(
          (left.x + right.x) / 2,
          at(n / 2) - 2 + sink - Math.sin(hop * Math.PI) * 5,
        );
        g.rotate(Math.atan2(right.y - left.y, w) * 1.2);
        const wide = Math.max(...lines.map((s) => g.measureText(s).width));
        g.scale(Math.min(1.15, (w - 34) / wide), clamp(h / tall(), 0.8, 1.2));
        lines.forEach((s, i) =>
          g.fillText(s, 0, (i - (lines.length - 1) / 2) * 20),
        );
      },
    };
  },
};
