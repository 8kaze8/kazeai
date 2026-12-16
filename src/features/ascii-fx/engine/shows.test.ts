import { describe, expect, it } from "vitest";
import { createRng } from "@/engine/rng";
import { drawArt, type Cells } from "./screen";
import { buildTrain, FX, SHOW_NAMES, type FxEnv, type ShowName } from "./shows";

/** A screen that records what is drawn instead of painting it. */
function recorder(cols: number, rows: number) {
  const ops: string[] = [];
  const s: Cells = {
    cols,
    rows,
    cw: 9,
    ch: 18,
    t: 0,
    txt: (x, y, str, c) => {
      ops.push(`${x.toFixed(2)},${y.toFixed(2)},${c},${str}`);
    },
    art(x, y, lines, c, paint) {
      drawArt(this, x, y, lines, c, paint);
    },
    mask: (x, y, w, h, c = "night") => {
      ops.push(`mask ${x.toFixed(2)},${y.toFixed(2)},${w},${h},${c}`);
    },
    alpha: (a) => {
      ops.push(`alpha ${a.toFixed(2)}`);
    },
  };
  return { s, ops };
}

const CARS = [
  { top: "n8n", bottom: "25+ workflows" },
  { top: "MCP", bottom: "5 servers" },
  { top: "kitUP", bottom: "13 pipelines" },
  { top: "KIBBLE", bottom: "fragile" },
];

const env = (seed: number, over: Partial<FxEnv> = {}): FxEnv => ({
  rnd: createRng(seed),
  matrixWords: ["ALBA", "KAZE", "FOLLOWTHEWHITEPAW"],
  trainCars: CARS,
  nyanCaption: (s) => `Alba has nyaned for ${s.toFixed(1)} seconds`,
  ...over,
});

/** Runs a show for `secs` at 30 fps and returns one frame's drawing. */
function frame(name: ShowName, seed: number, secs = 2, wide = false) {
  const { s, ops } = recorder(80, 30);
  const run = FX[name].make(
    s,
    { mx: 0.5, my: 0.5, in: false, wide },
    env(seed),
  );
  for (let t = 0; t < secs; t += 1 / 30) run.step(1 / 30);
  ops.length = 0;
  run.draw();
  return ops;
}

describe("show frame generators", () => {
  it.each(SHOW_NAMES)("%s is deterministic for a seed", (name) => {
    const a = frame(name, 7);
    expect(a.length).toBeGreaterThan(0);
    expect(frame(name, 7)).toEqual(a);
  });
  it.each(["fire", "pipes", "matrix", "aquarium", "nyan"] as const)(
    "%s depends on the seed",
    (name) => {
      expect(frame(name, 1)).not.toEqual(frame(name, 2));
    },
  );
  it("donut draws the torus with the lit ramp", () => {
    const ops = frame("donut", 1, 0);
    const text = ops.map((o) => o.split(",").slice(3).join(",")).join("");
    expect(text).toMatch(/[@$#]/);
    expect(new Set(ops.map((o) => o.split(",")[2]))).toContain("cyan");
  });
  it("matrix lets the white paw's words fall in amber", () => {
    const words = frame("matrix", 3, 3).filter((o) => o.includes(",amber,"));
    expect(words.length).toBeGreaterThan(0);
  });
  it("nyan counts the seconds in its caption", () => {
    expect(
      frame("nyan", 1, 1).some((o) =>
        o.endsWith("Alba has nyaned for 1.0 seconds"),
      ),
    ).toBe(true);
  });
  it("pipes fade out and restart once 62% of the screen is full", () => {
    const { s, ops } = recorder(20, 10);
    const run = FX.pipes.make(
      s,
      { mx: 0, my: 0, in: false, wide: false },
      env(5),
    );
    let faded = false;
    for (let i = 0; i < 2000 && !faded; i++) {
      run.step(1 / 30);
      ops.length = 0;
      run.draw();
      faded = ops.some((o) => o.startsWith("alpha") && o !== "alpha 1.00");
    }
    expect(faded).toBe(true);
  });
  it("aquarium: Alba's face rises and the nearest fish panics", () => {
    const ops = frame("aquarium", 4, 3.4);
    expect(ops.some((o) => o.includes("=^=") || o.includes("(@"))).toBe(true);
  });
  it("the train crosses right to left and leaves (P-TERM-27)", () => {
    const { s } = recorder(80, 30);
    const trains: Array<[number, number]> = [];
    const run = FX.sl.make(
      s,
      { mx: 0, my: 0, in: false, wide: true },
      env(1, { onTrain: (x, y) => trains.push([x, y]) }),
    );
    let t = 0;
    while (!run.over && t < 30) {
      run.step(1 / 30);
      t += 1 / 30;
    }
    expect(run.over).toBe(true);
    const xs = trains.map(([x]) => x);
    expect(xs[0]).toBeGreaterThan(xs[xs.length - 1] ?? 0);
    // 52 columns a second at full width
    expect(t).toBeGreaterThan(3);
  });
  it("under reduced motion the train stands at the left edge", () => {
    const { s, ops } = recorder(80, 30);
    const run = FX.sl.make(
      s,
      { mx: 0, my: 0, in: false, wide: false },
      env(1, { still: true }),
    );
    run.draw();
    expect(
      ops.some((o) => o.startsWith("1.00,") && o.includes("KazeOS") === false),
    ).toBe(true);
    expect(run.over).toBe(false);
  });
});

describe("the sl train", () => {
  it("has the locomotive and four labelled cars", () => {
    const t = buildTrain(CARS);
    expect(t.rows).toHaveLength(8);
    const all = t.rows.join("\n");
    for (const w of [
      "KazeOS",
      "o.o",
      "n8n",
      "25+ workflows",
      "KIBBLE",
      "fragile",
    ])
      expect(all).toContain(w);
    expect(t.wheels).toHaveLength(6 + 2 * CARS.length);
    expect(t.solid.length).toBeGreaterThan(10);
    // every row is as long as the first (cars are padded)
    expect(new Set(t.rows.map((r) => r.length)).size).toBe(1);
  });
  it("centres each car's label in 17 columns", () => {
    const row = buildTrain([{ top: "MCP", bottom: "5 servers" }]).rows[4] ?? "";
    expect(row).toContain("|       MCP       |");
  });
});
