/**
 * Parity with the frozen prototype: runs `docs/v2/prototype/kazeos/ascii.js`
 * in a sandbox with a seeded `Math.random`, and checks that figlet, albasay
 * and every show's frames come out character for character the same as the
 * port's (fed the same random sequence).
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { createRng } from "@/engine/rng";
import { drawArt, type Cells } from "./screen";
import { FX, SHOW_NAMES, type ShowName } from "./shows";
import { albasay, figlet, wrapText } from "./text";

const src = readFileSync(
  fileURLToPath(
    new URL("../../../../docs/v2/prototype/kazeos/ascii.js", import.meta.url),
  ),
  "utf8",
);

interface ProtoScreen {
  cols: number;
  rows: number;
  cw: number;
  ch: number;
  t: number;
  x: { globalAlpha: number };
  txt(x: number, y: number, s: string, c: string): void;
  art(
    x: number,
    y: number,
    l: string[],
    c: string,
    p?: (ch: string, i: number, j: number) => string | null,
  ): void;
  mask(x: number, y: number, w: number, h: number, c?: string): void;
}
interface ProtoFx {
  still: number;
  make(
    s: ProtoScreen,
    o: object,
  ): { step(dt: number): void; draw(): void; over?: boolean };
}
interface Proto {
  figlet(t: string, cols: number): string;
  albasay(t: string, cols: number, face?: string, raw?: boolean): string;
  wrapText(t: string, w: number): string[];
  fx: Record<string, ProtoFx>;
  catLines: string[];
  fortunes: string[];
}

/** Loads ascii.js with `Math.random` drawn from `rnd`. */
function load(
  rnd: () => number,
  emit: (...a: unknown[]) => void = () => {},
): Proto {
  const KOS = { on: () => {}, emit, hooks: {}, still: false };
  const sandbox = {
    window: { KOS },
    Math: Object.assign(Object.create(Math) as Math, { random: rnd }),
    String,
    Array,
    Object,
    Float32Array,
    Int8Array,
    Map,
    Set,
    parseInt,
    performance,
  };
  vm.runInNewContext(src, sandbox);
  return KOS as unknown as Proto;
}

function recorder(cols: number, rows: number) {
  const ops: string[] = [];
  const push = (x: number, y: number, s: string, c: string) =>
    ops.push(`${x.toFixed(3)},${y.toFixed(3)},${c},${s}`);
  const mine: Cells = {
    cols,
    rows,
    cw: 9,
    ch: 18,
    t: 0,
    txt: push,
    art(x, y, l, c, p) {
      drawArt(this, x, y, l, c, p);
    },
    mask: (x, y, w, h, c = "night") =>
      ops.push(`mask ${x.toFixed(3)},${y.toFixed(3)},${w},${h},${c}`),
    alpha: (a) => ops.push(`alpha ${a.toFixed(3)}`),
  };
  let alpha = 1;
  const proto: ProtoScreen = {
    cols,
    rows,
    cw: 9,
    ch: 18,
    t: 0,
    x: {
      get globalAlpha() {
        return alpha;
      },
      set globalAlpha(a: number) {
        alpha = a;
        ops.push(`alpha ${a.toFixed(3)}`);
      },
    },
    txt: push,
    art(x, y, l, c, p) {
      drawArt({ txt: push }, x, y, l, c, p);
    },
    mask: (x, y, w, h, c = "night") =>
      ops.push(`mask ${x.toFixed(3)},${y.toFixed(3)},${w},${h},${c}`),
  };
  return { mine, proto, ops };
}

const CARS = [
  { top: "n8n", bottom: "25+ workflows" },
  { top: "MCP", bottom: "5 servers" },
  { top: "kitUP", bottom: "13 pipelines" },
  { top: "KIBBLE", bottom: "fragile" },
];
const WORDS = [
  "ALBA",
  "KAZE",
  "MEOW",
  "FEEDME",
  "N8N",
  "MCP",
  "PURR",
  "FOLLOWTHEWHITEPAW",
];

describe("prototype parity: text art", () => {
  const P = load(Math.random);
  it.each([
    ["hi", 80],
    ["hi", 40],
    ["kazeos", 120],
    ["kazeos", 30],
    ["access granted", 70],
    ["Hello, World! 2026", 100],
    ["ışık ♥ çay", 61],
    ["a b c d e f g h", 20],
  ])("figlet(%s, %i)", (t, cols) => {
    expect(figlet(t, cols)).toBe(P.figlet(t, cols));
  });
  it.each([
    ["Hi", 80],
    ["I reviewed the PR. I sat on it.", 30],
    ["word ".repeat(30), 90],
    ["averyveryveryverylongwordthatneverends", 20],
  ])("albasay(%s, %i)", (t, cols) => {
    expect(albasay(t, cols)).toBe(P.albasay(t, cols));
    expect(albasay(t, cols, "-.-")).toBe(P.albasay(t, cols, "-.-"));
    expect(wrapText(t, 12)).toEqual(P.wrapText(t, 12));
  });
  it("albasay keeps figlet's lines raw", () => {
    const big = figlet("hi", 80);
    expect(albasay(big, 80, "o.o", true)).toBe(P.albasay(big, 80, "o.o", true));
  });
  it("ships the same cat lines and fortunes as the seed", () => {
    expect(P.catLines).toHaveLength(10);
    expect(P.fortunes).toHaveLength(22);
  });
});

describe("prototype parity: show frames", () => {
  const run = (name: ShowName, seed: number, wide: boolean, cols = 80) => {
    const rows = 30;
    const input = { mx: 0.3, my: 0.7, in: true, wide };
    // prototype
    const a = recorder(cols, rows);
    const P = load(createRng(seed), (_n, t) => {
      const { x, y } = t as { x: number; y: number };
      a.ops.push(`train ${x.toFixed(3)},${y.toFixed(3)}`);
    });
    const pr = P.fx[name];
    if (!pr) throw new Error(`no prototype ${name}`);
    const p = pr.make(a.proto, { ...input });
    // port
    const b = recorder(cols, rows);
    const m = FX[name].make(
      b.mine,
      { ...input },
      {
        rnd: createRng(seed),
        matrixWords: WORDS,
        trainCars: CARS,
        nyanCaption: (s) => `Alba has nyaned for ${s.toFixed(1)} seconds`,
        onTrain: (x, y) => b.ops.push(`train ${x.toFixed(3)},${y.toFixed(3)}`),
      },
    );
    const frames: Array<[string[], string[]]> = [];
    for (let i = 0; i < 75; i++) {
      p.step(1 / 30);
      m.step(1 / 30);
      if (i % 15 === 14) {
        a.ops.length = 0;
        b.ops.length = 0;
        p.draw();
        m.draw();
        frames.push([[...a.ops], [...b.ops]]);
      }
    }
    return frames;
  };
  it.each(SHOW_NAMES.filter((n) => n !== "sl"))(
    "%s draws exactly what the prototype draws",
    (name) => {
      for (const seed of [1, 42]) {
        const frames = run(name, seed, false);
        for (const [proto, port] of frames) {
          expect(port.length).toBeGreaterThan(0);
          expect(port).toEqual(proto);
        }
      }
    },
  );
  it("sl draws exactly what the prototype draws (narrow and wide)", () => {
    for (const wide of [false, true]) {
      const frames = run("sl", 3, wide, 120);
      for (const [proto, port] of frames) {
        expect(port.length).toBeGreaterThan(0);
        expect(port).toEqual(proto);
      }
    }
  });
});
