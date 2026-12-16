/**
 * The terminal's shows (ascii.js `FX`): donut, fire, pipes, matrix, sl,
 * aquarium and nyan. Each is a frame generator over a `Cells` grid:
 * `make()` sets it up, `step(dt)` advances the simulation, `draw()` writes
 * characters. Numbers, glyphs and timings are the prototype's; randomness
 * comes from an injected `rnd` so tests can seed it.
 */
import type { Cells } from "./screen";

const TAU = Math.PI * 2;
const R = String.raw;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** Lines of a raw template, without the first and last newline. */
const L = (s: string) => s.replace(/^\n/, "").replace(/\n$/, "").split("\n");

export type ShowName =
  "donut" | "fire" | "pipes" | "matrix" | "sl" | "aquarium" | "nyan";

export const SHOW_NAMES: readonly ShowName[] = [
  "donut",
  "fire",
  "pipes",
  "matrix",
  "aquarium",
  "nyan",
  "sl",
];

export function isShow(n: string): n is ShowName {
  return (SHOW_NAMES as readonly string[]).includes(n);
}

/** Live input from the pointer (0…1 over the canvas) and the wide flag. */
export interface FxInput {
  mx: number;
  my: number;
  in: boolean;
  wide: boolean;
}

export interface TrainCar {
  top: string;
  bottom: string;
}

export interface FxEnv {
  /** Random [0, 1). */
  rnd: () => number;
  /** Words that fall in `matrix` (upper-case ASCII). */
  matrixWords: readonly string[];
  /** The `sl` train's cars. */
  trainCars: readonly TrainCar[];
  /** Nyan caption with `{s}` seconds. */
  nyanCaption: (secs: string) => string;
  /** The wide train reports where it is (screen px), for the shell. */
  onTrain?: (x: number, y: number) => void;
  /** Reduced motion: the train stands still at the left edge. */
  still?: boolean;
}

export interface FxRun {
  step(dt: number): void;
  draw(): void;
  /** The show ended by itself (the train left). */
  readonly over?: boolean;
}

export interface FxDef {
  /** Seconds simulated for the reduced-motion still frame. */
  still: number;
  make(s: Cells, o: FxInput, env: FxEnv): FxRun;
}

const helpers = (r: () => number) => ({
  rnd: (a: number, b: number) => a + r() * (b - a),
  pick: <T>(a: readonly T[]): T => a[(r() * a.length) | 0] as T,
});

/* ── donut: a lit torus, sampled point by point into a depth buffer ── */
const donut: FxDef = {
  still: 1.2,
  make(s, o) {
    let a = 1;
    let b = 0.4;
    const ramp = ".,-~:;=!*#$@";
    return {
      step(dt) {
        a += dt * (0.9 + (o.my - 0.5) * 2.4);
        b += dt * (0.5 + (o.mx - 0.5) * 2.4);
      },
      draw() {
        const W = s.cols;
        const H = s.rows;
        const z = new Float32Array(W * H);
        const l = new Int8Array(W * H).fill(-1);
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const cb = Math.cos(b);
        const sb = Math.sin(b);
        const size = Math.min(W * s.cw, H * s.ch) * 1.14;
        const kx = size / s.cw;
        const ky = size / s.ch;
        for (let t = 0; t < TAU; t += 0.055) {
          const ct = Math.cos(t);
          const st = Math.sin(t);
          const ring = 2 + ct;
          for (let p = 0; p < TAU; p += 0.018) {
            const cp = Math.cos(p);
            const sp = Math.sin(p);
            /* point on the ring, turned about x by a, then about z by b */
            const x0 = ring * cp;
            const y0 = ring * sp;
            const z0 = st;
            const y1 = y0 * ca - z0 * sa;
            const z1 = y0 * sa + z0 * ca;
            const x = x0 * cb - y1 * sb;
            const y = x0 * sb + y1 * cb;
            const q = 1 / (z1 + 8);
            const X = Math.round(W / 2 + kx * x * q);
            const Y = Math.round(H / 2 - ky * y * q);
            if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
            const i = Y * W + X;
            if (q <= (z[i] ?? 0)) continue;
            z[i] = q;
            const nx = ct * cp;
            const ny = ct * sp;
            const nz = st;
            const v1 = ny * ca - nz * sa;
            const v2 = ny * sa + nz * ca;
            const vy = nx * sb + v1 * cb;
            l[i] = clamp(((vy * 0.72 - v2 * 0.7 + 0.15) * 10.5) | 0, 0, 11);
          }
        }
        const tone = (v: number) =>
          v < 2
            ? "line"
            : v < 5
              ? "#1f9d9b"
              : v < 9
                ? "cyan"
                : v < 11
                  ? "ink"
                  : "amber";
        for (let y = 0; y < H; y++) {
          let x = 0;
          while (x < W) {
            const v = l[y * W + x] ?? -1;
            if (v < 0) {
              x++;
              continue;
            }
            const c = tone(v);
            let e = x;
            let str = "";
            while (e < W) {
              const w = l[y * W + e] ?? -1;
              if (w < 0 || tone(w) !== c) break;
              str += ramp[w];
              e++;
            }
            s.txt(x, y, str, c);
            x = e;
          }
        }
      },
    };
  },
};

/* ── fire: heat rises, cools and drifts; the pointer is a match ── */
const fire: FxDef = {
  still: 2.5,
  make(s, o, env) {
    const { rnd } = helpers(env.rnd);
    const W = s.cols;
    const H = s.rows + 2;
    const h = new Float32Array(W * H);
    const at = (i: number) => h[i] ?? 0;
    let acc = 0;
    let n = 0;
    const ramp = " .,:^~*xs%S#@";
    const cool = 0.95 / H;
    const tick = () => {
      n++;
      const wind = Math.sin(n * 0.021) * 0.7;
      for (let x = 0; x < W; x++) {
        const e = Math.min(1, Math.min(x, W - 1 - x) / (W * 0.16));
        const v =
          0.72 +
          0.28 * Math.sin(x * 0.23 + n * 0.07) * Math.sin(x * 0.09 - n * 0.04);
        h[(H - 1) * W + x] = env.rnd() < 0.9 ? e * v * rnd(0.75, 1.15) : 0.1;
      }
      if (o.in) {
        const X = (o.mx * W) | 0;
        const Y = (o.my * (H - 2)) | 0;
        for (let k = -2; k < 3; k++)
          if (X + k >= 0 && X + k < W)
            h[Y * W + X + k] = Math.max(at(Y * W + X + k), rnd(0.6, 1));
      }
      for (let y = 0; y < H - 1; y++)
        for (let x = 0; x < W; x++) {
          const d = Math.round(rnd(-1.1, 1.1) - wind * 0.5);
          const a = clamp(x + d, 0, W - 1);
          const b = (y + 1) * W;
          h[y * W + x] = Math.max(
            0,
            (at(b + a) * 2 +
              at(b + clamp(a - 1, 0, W - 1)) +
              at(b + clamp(a + 1, 0, W - 1))) /
              4 -
              rnd(0, cool * 1.5),
          );
        }
    };
    return {
      step(dt) {
        acc += dt;
        while (acc > 1 / 36) {
          acc -= 1 / 36;
          tick();
        }
      },
      draw() {
        const tone = (v: number) =>
          v < 0.1
            ? "#6b322c"
            : v < 0.2
              ? "#b04a3e"
              : v < 0.38
                ? "coral"
                : v < 0.66
                  ? "amber"
                  : "ink";
        for (let y = 0; y < s.rows; y++) {
          let x = 0;
          while (x < W) {
            const v = at(y * W + x);
            if (v < 0.05) {
              x++;
              continue;
            }
            const c = tone(v);
            let e = x;
            let str = "";
            while (e < W) {
              const w = at(y * W + e);
              if (w < 0.05 || tone(w) !== c) break;
              str += ramp[clamp((w * 16) | 0, 1, 12)];
              e++;
            }
            s.txt(x, y, str, c);
            x = e;
          }
        }
      },
    };
  },
};

/* ── pipes ── */
const pipes: FxDef = {
  still: 9,
  make(s, _o, env) {
    const { rnd } = helpers(env.rnd);
    /* bits: 1 left, 2 right, 4 up, 8 down */
    const G: Record<number, string> = {
      3: "━",
      12: "┃",
      9: "┓",
      5: "┛",
      10: "┏",
      6: "┗",
    };
    const D: ReadonlyArray<readonly [number, number, number, number]> = [
      [1, 0, 2, 1],
      [-1, 0, 1, 2],
      [0, -1, 4, 8],
      [0, 1, 8, 4],
    ];
    const cs = [
      "cyan",
      "amber",
      "lilac",
      "coral",
      "mint",
      "sky",
      "rose",
      "lime",
    ];
    interface Pipe {
      x: number;
      y: number;
      d: number;
      c: string;
      len: number;
    }
    let cells = new Map<number, [number, number, string, string]>();
    let ps: Pipe[] = [];
    let acc = 0;
    let fade = 0;
    const spawn = (i: number): Pipe => ({
      x: rnd(0, s.cols) | 0,
      y: rnd(0, s.rows) | 0,
      d: rnd(0, 4) | 0,
      c: cs[(i + (rnd(0, 8) | 0)) % 8] ?? "cyan",
      len: 0,
    });
    const reset = () => {
      cells = new Map();
      fade = 0;
      ps = Array.from({ length: s.cols < 60 ? 3 : 5 }, (_, i) => spawn(i));
    };
    reset();
    const dir = (d: number) => D[d] ?? [1, 0, 2, 1];
    const tick = () => {
      ps.forEach((p, i) => {
        const was = p.d;
        if (p.len > 1 && env.rnd() < 0.16)
          p.d = (p.d < 2 ? 2 : 0) + (env.rnd() < 0.5 ? 0 : 1);
        const ch =
          was === p.d ? G[was < 2 ? 3 : 12] : G[dir(was)[3] | dir(p.d)[2]];
        cells.set(p.y * 1000 + p.x, [p.x, p.y, ch || "╋", p.c]);
        p.len = was === p.d ? p.len + 1 : 0;
        p.x += dir(p.d)[0];
        p.y += dir(p.d)[1];
        if (
          p.x < 0 ||
          p.y < 0 ||
          p.x >= s.cols ||
          p.y >= s.rows ||
          env.rnd() < 0.004
        )
          ps[i] = spawn(i);
      });
    };
    return {
      step(dt) {
        if (fade) {
          fade += dt;
          if (fade > 1.4) reset();
          return;
        }
        acc += dt;
        while (acc > 1 / 34) {
          acc -= 1 / 34;
          tick();
        }
        if (cells.size > s.cols * s.rows * 0.62) fade = 0.001;
      },
      draw() {
        s.alpha(fade ? clamp(1.4 - fade, 0, 1) : 1);
        cells.forEach(([x, y, ch, c]) => s.txt(x, y, ch, c));
        ps.forEach((p) => !fade && s.txt(p.x, p.y, "●", "ink"));
      },
    };
  },
};

/* ── matrix: words fall too ── */
const MATRIX_GLYPHS = [
  ..."ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾅﾆﾇﾈﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾙﾚﾛﾜ0123456789<>=*+:",
];
const matrix: FxDef = {
  still: 3,
  make(s, _o, env) {
    const { rnd, pick } = helpers(env.rnd);
    const G = MATRIX_GLYPHS;
    const W = env.matrixWords.length ? env.matrixWords : ["ALBA"];
    interface Col {
      y: number;
      v: number;
      len: number;
      g: string[];
      word: string[] | null;
    }
    const mk = (first?: boolean): Col => {
      const len = rnd(8, s.rows * 0.8) | 0;
      const word = env.rnd() < 0.09 ? [...pick(W)] : null;
      return {
        y: first ? rnd(-s.rows, s.rows) : -rnd(0, s.rows * 0.4),
        v: rnd(9, 26),
        len,
        g: Array.from({ length: s.rows + 2 }, (_, i) =>
          word ? (word[i % (word.length + 3)] ?? " ") : pick(G),
        ),
        word,
      };
    };
    const cols = Array.from({ length: s.cols }, () => mk(true));
    let acc = 0;
    return {
      step(dt) {
        cols.forEach((c, i) => {
          c.y += c.v * dt;
          if (c.y - c.len > s.rows) cols[i] = mk();
        });
        acc += dt;
        if (acc > 0.05) {
          acc = 0;
          for (let k = 0; k < s.cols / 3; k++) {
            const c = pick(cols);
            if (!c.word) c.g[rnd(0, c.g.length) | 0] = pick(G);
          }
        }
      },
      draw() {
        const tone = [
          "ink",
          "cyan",
          "#1fc4c4",
          "#178f90",
          "#11605f",
          "#0e3f3f",
        ];
        cols.forEach((c, x) => {
          const y0 = Math.floor(c.y);
          for (let k = 0; k < c.len; k++) {
            const y = y0 - k;
            if (y < 0) break;
            if (y >= s.rows) continue;
            s.txt(
              x,
              y,
              c.g[y] ?? " ",
              k === 0
                ? "ink"
                : c.word
                  ? k < c.len * 0.7
                    ? "amber"
                    : "#7a6136"
                  : (tone[1 + (((k / c.len) * 5) | 0)] ?? "cyan"),
            );
          }
        });
      },
    };
  },
};

/* ── sl: the train you get for typing too fast ── */
const LOCO = L(R`
      ___                  _______________
     |___|       __       |  ___________  |
      | |    ___|  |___   | |  /\___/\  | |
   ___|_|___/          \__| | (  o.o  ) | |
  /                       | |  > ^ <    | |
 |  (O)      KazeOS       | |___________| |
 |________________________|_______________|
/|___________________________________ ____|
`);
const WHEEL = ["(|)", "(/)", "(-)", "(\\)"];
const LOCO_W = Math.max(...LOCO.map((l) => l.length));

export interface Train {
  rows: string[];
  /** Wheel columns. */
  wheels: number[];
  /** Where the train is solid: [column, row, width]. */
  solid: Array<[number, number, number]>;
}

/** The train with its cars (ascii.js `TRAIN`, `W_AT`, `SOLID`). */
export function buildTrain(cars: readonly TrainCar[]): Train {
  const center = (t: string) =>
    t.padStart(8 + Math.ceil(t.length / 2)).padEnd(17);
  const CARS = cars.map(({ top, bottom }) => [
    "",
    "",
    " _________________ ",
    "|                 |",
    `|${center(top)}|`,
    `|${center(bottom)}|`,
    "|_________________|",
    "|_________________|",
  ]);
  const rows: string[] = Array<string>(8).fill("");
  const add = (a: readonly string[], g: number) => {
    const w = Math.max(...a.map((l) => l.length));
    for (let j = 0; j < 8; j++)
      rows[j] += (a[j] ?? "").padEnd(w) + (j === 7 ? "=" : " ").repeat(g);
  };
  add(LOCO, 2);
  CARS.forEach((c, i) => add(c, i < CARS.length - 1 ? 2 : 0));
  const wheels = [4, 9, 14, 19, 29, 36];
  CARS.forEach((_, i) => {
    const b = LOCO_W + 2 + i * 21;
    wheels.push(b + 3, b + 13);
  });
  const first = rows[0] ?? "";
  const solid = rows
    .flatMap((r, j) => {
      if (!j) return [];
      const out: Array<[number, number, number]> = [];
      const re =
        j < 3
          ? /\S+(?: {1,4}\S+)*/g
          : /\|[^|].*?\|(?= {2,}\||$|==)|\S.*?\|(?= {2}\||$|==)/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(r))) {
        if (/^[_ ]+$/.test(m[0])) continue;
        const w = j < 3 ? Math.min(m[0].length, LOCO_W - m.index) : m[0].length;
        if (w > 0) out.push([m.index, j, w]);
      }
      return out;
    })
    .concat([[2, 8, first.length - 5]]);
  return { rows, wheels, solid };
}

const sl: FxDef = {
  still: 0,
  make(s, o, env) {
    const { rnd } = helpers(env.rnd);
    const { rows: TRAIN, wheels, solid } = buildTrain(env.trainCars);
    const len = (TRAIN[0] ?? "").length;
    let x = env.still ? 1 : s.cols + 1;
    let puff: Array<{ x: number; y: number; a: number; k: number }> = [];
    let acc = 0;
    let roll = 0;
    const y =
      s.rows -
      10 +
      (o.wide ? 0.6 : 0) -
      (o.wide ? 0 : Math.max(0, ((s.rows - 14) / 2) | 0));
    const col = (c: string, i: number, j: number) =>
      j > 1 && j < 5 && i > 27 && i < 41
        ? c === "o"
          ? "lilac"
          : "amber"
        : /[A-Za-z0-9+]/.test(c) && j > 3 && j < 6
          ? i < 42
            ? "cyan"
            : "amber"
          : null;
    return {
      get over() {
        return x < -len - 4;
      },
      step(dt) {
        const v = o.wide ? 52 : Math.max(26, s.cols * 0.46);
        x -= v * dt;
        roll += (v * dt) / 3;
        acc += dt;
        if (acc > 0.09 && x < s.cols) {
          acc = 0;
          puff.push({ x: x + 6, y: y - 1, a: 0, k: rnd(-0.5, 0.5) });
        }
        puff.forEach((p) => {
          p.a += dt;
          p.x += (6 + p.k * 4) * dt - v * 0.18 * dt;
          p.y -= (3.4 - p.a) * dt * 1.4;
        });
        puff = puff.filter((p) => p.a < 2.1);
        if (o.wide) env.onTrain?.((x + 3) * s.cw, y * s.ch);
      },
      draw() {
        puff.forEach((p) => {
          const a =
            ["@@", "(@@)", "(oOo)", "( oo )", "( . )"][
              Math.min(4, (p.a * 2.6) | 0)
            ] ?? "@@";
          s.txt(
            p.x - a.length / 2 + 1,
            p.y,
            a,
            p.a < 0.7 ? "ink" : p.a < 1.4 ? "dim" : "line",
          );
        });
        if (o.wide)
          solid.forEach(([i, j, w]) =>
            s.mask(x + i + 0.4, y + j + (j === 7 ? 0 : 0.1), w - 0.8, 1.06),
          );
        s.art(x, y, TRAIN, "ink", col);
        const w = WHEEL[(roll | 0) % 4] ?? "(|)";
        wheels.forEach((i) => s.txt(x + i, y + 8, w, "cyan"));
        const bob = Math.sin(roll * 1.57);
        s.txt(x + 6 + bob, y + 8, "------------", "coral");
        if (!o.wide)
          s.txt(0, y + 9, "-+".repeat(s.cols / 2 + 1).slice(0, s.cols), "line");
      },
    };
  },
};

/* ── aquarium: one of them is about to notice the cat ── */
const FISH: ReadonlyArray<readonly [string, string, string]> = [
  ["><>", "<><", "cyan"],
  ["><((°>", "<°))><", "amber"],
  [">=('>", "<')=<", "mint"],
  ["}><{{{°>", "<°}}}><{", "coral"],
  ["><)))*>", "<*(((><", "lilac"],
  [">-)))°>", "<°(((-<", "sky"],
  ['><">', '<"><', "rose"],
];
const PEEK = L(R`
   /\_______/\
  /           \
 | (@) (@) |
 |     =^=     |
  \___  w  ___/
 (,,)-------(,,)
`);
const aquarium: FxDef = {
  still: 3.2,
  make(s, o, env) {
    const { rnd, pick } = helpers(env.rnd);
    let t = 0;
    let bub: Array<{ x: number; y: number; v: number }> = [];
    const cat = { y: 0, on: false, next: 2.2, x: 0.78, look: 0, seen: false };
    let acc = 0;
    const top = 2;
    const sand = s.rows - 2;
    interface Fish {
      k: readonly [string, string, string];
      d: number;
      x: number;
      y: number;
      v: number;
      ph: number;
      run: number;
      bang: number;
      wait?: number;
      star?: boolean;
    }
    const mk = (any?: boolean): Fish => {
      const k = pick(FISH);
      const d = env.rnd() < 0.5 ? 1 : -1;
      return {
        k,
        d,
        x: any ? rnd(0, s.cols) : d > 0 ? -10 : s.cols + 2,
        y: rnd(top + 2, sand - 3),
        v: rnd(2.5, 7),
        ph: rnd(0, 6),
        run: 0,
        bang: 0,
      };
    };
    const fish = Array.from(
      { length: clamp(((s.cols * s.rows) / 190) | 0, 5, 16) },
      () => mk(true),
    );
    const weed = Array.from({ length: (s.cols / 9) | 0 }, (_, i) => ({
      x: (i * 9 + rnd(0, 6)) | 0,
      h: rnd(3, Math.min(9, s.rows * 0.4)) | 0,
      c: pick(["mint", "#2f9c73", "line"]),
    }));
    return {
      step(dt) {
        t += dt;
        cat.next -= dt;
        if (cat.next < 0) {
          cat.on = !cat.on;
          cat.next = cat.on ? rnd(3.6, 5) : rnd(3, 5.5);
          if (cat.on) {
            cat.x = rnd(0.12, 0.8);
            cat.seen = false;
          }
        }
        cat.y +=
          ((cat.on ? 1 : 0) - cat.y) * Math.min(1, dt * (cat.on ? 4 : 7));
        const cx = cat.x * s.cols;
        let near: Fish | null = null;
        let nd = 1e9;
        fish.forEach((f) => {
          const w = f.k[0].length;
          const dx = f.x + w / 2 - cx - 6;
          const dy = (f.y - sand + 4) * 2;
          const d = Math.hypot(dx, dy);
          if (d < nd) {
            nd = d;
            near = f;
          }
          if (o.in) {
            const mx = f.x + w / 2 - o.mx * s.cols;
            const my = (f.y - o.my * s.rows) * 2;
            if (Math.hypot(mx, my) < 8 && f.run <= 0) {
              f.d = Math.sign(mx) || 1;
              f.run = 1.1;
              f.bang = 0.5;
            }
          }
          f.run -= dt;
          f.bang -= dt;
          f.x += f.d * f.v * (f.run > 0 ? 7 : 1) * dt;
          f.y = clamp(
            f.y + Math.sin(t * 1.3 + f.ph) * dt * 0.7,
            top + 1,
            sand - 2,
          );
          if (f.run > 0 && env.rnd() < dt * 16)
            bub.push({ x: f.x + (f.d > 0 ? 0 : w), y: f.y, v: rnd(2, 5) });
        });
        const n = near as Fish | null;
        if (n && cat.y > 0.8 && !cat.seen) {
          cat.seen = true;
          n.d = n.x > cx + 6 ? 1 : -1;
          n.bang = 1.3;
          n.wait = 0.55;
          n.run = 0;
          n.star = true;
        }
        fish.forEach((f, i) => {
          if (f.wait !== undefined && f.wait > 0) {
            f.wait -= dt;
            f.x -= f.d * f.v * dt;
            if (f.wait <= 0) f.run = 2.4;
          }
          if (f.x < -12 || f.x > s.cols + 12) fish[i] = mk();
        });
        if (n) cat.look = clamp((n.x - cx) / 18, -1, 1);
        acc += dt;
        if (acc > 0.35) {
          acc = 0;
          if (bub.length < 40) {
            const f = pick(fish);
            bub.push({
              x: f.x + (f.d > 0 ? f.k[0].length : 0),
              y: f.y - 1,
              v: rnd(2, 4),
            });
          }
        }
        bub.forEach((b) => {
          b.y -= b.v * dt;
          b.x += Math.sin(t * 4 + b.y) * dt * 1.4;
        });
        bub = bub.filter((b) => b.y > top + 0.5);
      },
      draw() {
        let w = "";
        for (let i = 0; i < s.cols; i++)
          w +=
            Math.sin(i * 0.35 + t * 2) + Math.sin(i * 0.13 - t) > 0.5
              ? "^"
              : "~";
        s.txt(0, top - 1, w, "cyan");
        weed.forEach((p) => {
          for (let k = 0; k < p.h; k++)
            s.txt(
              p.x + Math.sin(t * 1.4 + k * 0.6 + p.x) * k * 0.16,
              sand - 1 - k,
              (k + ((t * 1.2) | 0)) % 2 ? "(" : ")",
              p.c,
            );
        });
        let sd = "";
        for (let i = 0; i < s.cols; i++)
          sd += ".:.,_.:,"[(i * 7 + ((i * i) >> 3)) % 8];
        s.txt(0, sand, sd, "#8a744c");
        s.txt(0, sand + 1, ":".repeat(s.cols), "#5f5238");
        bub.forEach((b) =>
          s.txt(b.x, b.y, b.v > 3.6 ? "O" : b.v > 2.8 ? "o" : "°", "dim"),
        );
        fish.forEach((f) => {
          s.txt(f.x, f.y, f.k[f.d > 0 ? 0 : 1], f.k[2]);
          if (f.bang > 0) s.txt(f.x + f.k[0].length / 2, f.y - 1, "!", "ink");
        });
        if (cat.y > 0.02) {
          const y = s.rows - PEEK.length * cat.y;
          const x = (cat.x * s.cols) | 0;
          const l = cat.look < -0.3 ? 0 : cat.look > 0.3 ? 2 : 1;
          s.mask(x + 1.5, y + 0.8, 13, PEEK.length);
          const E = ["(@  )", "( @ )", "(  @)"][l] ?? "( @ )";
          s.art(
            x,
            y,
            PEEK.map((r, j) => (j === 2 ? ` | ${E} ${E} |` : r)),
            "amber",
            (c, _i, j) =>
              c === "@" ? "lilac" : j === 3 && /[=^]/.test(c) ? "rose" : null,
          );
        }
      },
    };
  },
};

/* ── nyan, but the pastry is a cardboard box, because cat ── */
const NYAN = [0, 1].map((k) =>
  L(R`
 .------------.
 |  .  '  :   |/\_/\
 | :  ALBA  . ( ${k ? "^" : "o"}.${k ? "^" : "o"} )
 |   '  .  '  |> w <
 '------------'---'
${k ? "   U  U    U  U   " : "    U  U    U  U  "}
`),
);
const nyan: FxDef = {
  still: 2,
  make(s, _o, env) {
    const { rnd } = helpers(env.rnd);
    let t = 0;
    const st = Array.from({ length: ((s.cols * s.rows) / 55) | 0 }, () => ({
      x: rnd(0, s.cols),
      y: rnd(0, s.rows) | 0,
      v: rnd(8, 30),
      p: rnd(0, 4),
    }));
    const CS = ["coral", "amber", "lime", "cyan", "sky", "lilac"];
    return {
      step(dt) {
        t += dt;
        st.forEach((p) => {
          p.x -= p.v * dt;
          p.p += dt * 5;
          if (p.x < -3) {
            p.x = s.cols + 2;
            p.y = rnd(0, s.rows) | 0;
          }
        });
      },
      draw() {
        st.forEach((p) =>
          s.txt(
            p.x,
            p.y,
            [".", "+", "*", "+"][(p.p | 0) % 4] ?? ".",
            p.v > 22 ? "ink" : "dim",
          ),
        );
        const k = ((t * 5) | 0) % 2;
        const x = Math.max(8, (s.cols * 0.5 - 9) | 0);
        const y = s.rows / 2 - 3 + Math.sin(t * 6) * 0.35;
        for (let i = x + 1; i >= 0; i--) {
          const w = Math.round(Math.sin(i * 0.45 + t * 9) * 0.5);
          CS.forEach((c, j) =>
            s.txt(i, s.rows / 2 - 3 + j * 0.92 + w * 0.5, "=", c),
          );
        }
        s.mask(x + 0.6, y + 0.4, 14.4, 4.8);
        s.mask(x + 14, y + 1.5, 6, 3.4);
        s.art(x, y, NYAN[k] ?? [], "ink", (c, i, j) =>
          i > 13 && j > 0 && j < 5
            ? "amber"
            : j > 0 && j < 4 && /[.':]/.test(c)
              ? "rose"
              : /[ALB]/.test(c) && j === 2
                ? "cyan"
                : j === 5
                  ? "amber"
                  : null,
        );
        const m = env.nyanCaption(t.toFixed(1));
        s.txt(((s.cols - m.length) / 2) | 0, s.rows - 2, m, "dim");
      },
    };
  },
};

export const FX: Readonly<Record<ShowName, FxDef>> = {
  donut,
  fire,
  pipes,
  matrix,
  sl,
  aquarium,
  nyan,
};
