/**
 * The terminal's character-cell screen (ascii.js `Screen`): a canvas that
 * thinks in characters. Shows draw text at (fractional) cell positions; the
 * canvas is never parsed as markup.
 */
import { cappedDpr } from "@/engine/canvas";

/** House colours the shows paint with (CSS custom properties). */
export const INK_KEYS = [
  "cyan",
  "ink",
  "dim",
  "line",
  "amber",
  "coral",
  "lilac",
  "mint",
  "rose",
  "sky",
  "lime",
  "night",
  "raised",
] as const;

export type Palette = Record<string, string>;

/** Reads the colour tokens once per show (ascii.js `ink()`). */
export function readInk(root: Element = document.documentElement): Palette {
  const s = getComputedStyle(root);
  const out: Palette = {};
  for (const k of INK_KEYS) out[k] = s.getPropertyValue(`--${k}`).trim();
  return out;
}

/** The rainbow is made of house colours (ascii.js `BOW`). */
const BOW = ["coral", "amber", "lime", "mint", "cyan", "sky", "lilac", "rose"];

const rgb = (h: string) =>
  [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) || 0);

/** 96 interpolated rainbow steps (ascii.js `bowLut`). */
export function rainbowLut(ink: Palette): string[] {
  const p = BOW.map((k) => rgb(ink[k] ?? "#000000"));
  return Array.from({ length: 96 }, (_, i) => {
    const f = i / 12;
    const a = p[f | 0] ?? [0, 0, 0];
    const b = p[((f | 0) + 1) & 7] ?? [0, 0, 0];
    const k = f % 1;
    return `rgb(${a.map((v, j) => Math.round(v + ((b[j] ?? 0) - v) * k))})`;
  });
}

/** What a show sees: a grid of cells it can write into. */
export interface Cells {
  readonly cols: number;
  readonly rows: number;
  /** Cell width and height in CSS px. */
  readonly cw: number;
  readonly ch: number;
  /** Seconds since the show started (drives the rainbow). */
  t: number;
  txt(x: number, y: number, s: string, c: string): void;
  art(
    x: number,
    y: number,
    lines: readonly string[],
    c: string,
    paint?: (ch: string, i: number, j: number) => string | null,
  ): void;
  /** A patch of background, so a sprite can pass in front of things. */
  mask(x: number, y: number, w: number, h: number, c?: string): void;
  /** Global alpha for what follows (pipes fade out). */
  alpha(a: number): void;
}

/**
 * Shared by the canvas screen and test recorders: `art` splits each line
 * into runs of one colour and writes them with `txt` (ascii.js `art`).
 */
export function drawArt(
  s: Pick<Cells, "txt">,
  x: number,
  y: number,
  lines: readonly string[],
  c: string,
  paint?: (ch: string, i: number, j: number) => string | null,
): void {
  lines.forEach((l, j) => {
    if (!paint) {
      s.txt(x, y + j, l, c);
      return;
    }
    let i = 0;
    while (i < l.length) {
      const k = paint(l.charAt(i), i, j) || c;
      let e = i + 1;
      while (e < l.length && (paint(l.charAt(e), e, j) || c) === k) e++;
      s.txt(x + i, y + j, l.slice(i, e), k);
      i = e;
    }
  });
}

export class Screen implements Cells {
  readonly el: HTMLElement;
  readonly cv: HTMLCanvasElement;
  private readonly g: CanvasRenderingContext2D;
  private readonly fs: number;
  private readonly rainbow: boolean;
  private readonly ink: Palette;
  private readonly lut: string[];
  t = 0;
  w = 0;
  h = 0;
  d = 1;
  cw = 0;
  ch = 0;
  cols = 0;
  rows = 0;
  ox = 0;
  oy = 0;

  constructor(el: HTMLElement, fs: number, rainbow: boolean, ink: Palette) {
    this.el = el;
    this.fs = fs;
    this.rainbow = rainbow;
    this.ink = ink;
    this.lut = rainbowLut(ink);
    this.cv = document.createElement("canvas");
    const g = this.cv.getContext("2d");
    if (!g) throw new Error("2D canvas context unavailable");
    this.g = g;
    el.prepend(this.cv);
    this.fit();
  }

  /** Size the canvas to its section (minus the footer) at DPR ≤ 2. */
  fit(): void {
    const r = this.el.getBoundingClientRect();
    const f = this.el.querySelector<HTMLElement>(".show-stop");
    const d = cappedDpr();
    this.w = r.width;
    this.h = r.height - (f ? f.offsetHeight : 0);
    this.cv.width = Math.round(this.w * d);
    this.cv.height = Math.round(this.h * d);
    this.cv.style.width = `${this.w}px`;
    this.cv.style.height = `${this.h}px`;
    this.d = d;
    this.cw = this.fs * 0.6;
    this.ch = this.fs * 1.2;
    this.cols = Math.floor(this.w / this.cw);
    this.rows = Math.floor(this.h / this.ch);
    this.ox = (this.w - this.cols * this.cw) / 2;
    this.oy = (this.h - this.rows * this.ch) / 2;
  }

  begin(): void {
    const x = this.g;
    x.setTransform(this.d, 0, 0, this.d, 0, 0);
    x.clearRect(0, 0, this.w, this.h);
    x.font = `500 ${this.fs}px "IBM Plex Mono",monospace`;
    x.textBaseline = "alphabetic";
    x.globalAlpha = 1;
  }

  private colour(c: string): string {
    return this.ink[c] || c;
  }

  private bow(t: number): string {
    return this.lut[((((t * 96) | 0) % 96) + 96) % 96] ?? "#ffffff";
  }

  /** Fractional positions are allowed, so a train can glide between
   *  columns. */
  txt(x: number, y: number, s: string, c: string): void {
    if (y < -1 || y > this.rows + 1) return;
    const px = this.ox + x * this.cw;
    const py = this.oy + y * this.ch + this.fs * 0.94;
    const g = this.g;
    if (this.rainbow) {
      for (let i = 0; i < s.length; i++)
        if (s[i] !== " ") {
          g.fillStyle = this.bow((x + i) / 60 + y / 22 - this.t * 0.35);
          g.fillText(s.charAt(i), px + i * this.cw, py);
        }
      return;
    }
    g.fillStyle = this.colour(c);
    g.fillText(s, px, py);
  }

  art(
    x: number,
    y: number,
    lines: readonly string[],
    c: string,
    paint?: (ch: string, i: number, j: number) => string | null,
  ): void {
    drawArt(this, x, y, lines, c, paint);
  }

  mask(x: number, y: number, w: number, h: number, c = "night"): void {
    this.g.fillStyle = this.colour(c);
    this.g.fillRect(
      this.ox + x * this.cw,
      this.oy + y * this.ch,
      w * this.cw,
      h * this.ch,
    );
  }

  alpha(a: number): void {
    this.g.globalAlpha = a;
  }
}
