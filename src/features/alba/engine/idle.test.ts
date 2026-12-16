// @vitest-environment happy-dom
/**
 * Alba's idle loop, low ceilings, bonks and reduced motion (alba.js
 * `think`, `move`, `animate`; P-ALBA-10/11/16/37), driven through the
 * engine's own environment interface with scripted dice.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { installCanvasStub } from "@/test/dom";
import type { CatEventName } from "@/features/os/model/bus";
import { Cat, STILL_ENV } from "./cat";
import { POSES } from "./poses";
import type { CatEnv, Surface } from "./types";

beforeAll(installCanvasStub);

const U = 2;
const FLOOR: Surface = { key: "floor", x1: 0, x2: 1440, y: 840 };

interface Rig {
  cat: Cat;
  events: CatEventName[];
  shaken: Surface[];
  /** Pushes dice values (env.rnd); 0.5 once the script runs out. */
  dice(...v: number[]): void;
}

function rig(over: Partial<CatEnv> = {}, surfaces = [FLOOR]): Rig {
  const q: number[] = [];
  const events: CatEventName[] = [];
  const shaken: Surface[] = [];
  const env: CatEnv = {
    ...STILL_ENV,
    still: () => false,
    vw: () => 1440,
    vh: () => 900,
    surfaces: () => surfaces,
    event: (n) => events.push(n),
    shake: (s) => shaken.push(s),
    rnd: () => q.shift() ?? 0.5,
    ...over,
  };
  const cat = new Cat({ layer: null, unit: U, start: "sit", env });
  cat.place(FLOOR, 700);
  return { cat, events, shaken, dice: (...v) => q.push(...v) };
}

/** Ends the current state's time so the next think picks what follows. */
const expire = (c: Cat) => {
  c.t = c.dur + 0.01;
};

describe("idle loop (P-ALBA-10)", () => {
  it("from a loaf: 60 % sleep, otherwise sit for 2–4 s", () => {
    const a = rig();
    a.cat.go("loaf", 5);
    expire(a.cat);
    a.dice(0.59);
    a.cat.think(0.016);
    expect(a.cat.state).toBe("sleep");

    const b = rig();
    b.cat.go("loaf", 5);
    expire(b.cat);
    b.dice(0.6, 0.5);
    b.cat.think(0.016);
    expect(b.cat.state).toBe("sit");
    expect(b.cat.dur).toBeCloseTo(3, 5);
  });

  it("from sitting: 34 % walk ±200 units, 28 % groom 1.6–3 s, else loaf 4–8 s", () => {
    const walk = rig();
    expire(walk.cat);
    walk.dice(0.2, 1); // walk; the farthest spot to the right
    walk.cat.think(0.016);
    expect(walk.cat.state).toBe("walk");
    const target = (walk.cat as unknown as { walkX: number }).walkX;
    expect(target).toBeCloseTo(700 + 200 * U, 5);

    const groom = rig();
    expire(groom.cat);
    groom.dice(0.5, 1);
    groom.cat.think(0.016);
    expect(groom.cat.state).toBe("groom");
    expect(groom.cat.dur).toBeCloseTo(3, 5);

    const loaf = rig();
    expire(loaf.cat);
    loaf.dice(0.9, 0);
    loaf.cat.think(0.016);
    expect(loaf.cat.state).toBe("loaf");
    expect(loaf.cat.dur).toBeCloseTo(4, 5);
  });

  it("the walk stays on the surface it started on", () => {
    const r = rig();
    r.cat.place(FLOOR, 1400);
    expire(r.cat);
    r.dice(0.1, 1);
    r.cat.think(0.016);
    const target = (r.cat as unknown as { walkX: number }).walkX;
    expect(target).toBe(FLOOR.x2 - 34 * U);
  });

  it("no walking while a window is there to perch on", () => {
    // already on the window: the perch rule is done, but she stays put
    const win: Surface = { key: "frame", x1: 300, x2: 1200, y: 200, win: true };
    const r = rig({ perch: () => win }, [FLOOR, win]);
    r.cat.place(win, 800);
    expire(r.cat);
    r.dice(0.2, 0.5);
    r.cat.think(0.016);
    expect(r.cat.state).toBe("groom");
  });

  it("reduced motion: no random idle changes (P-ALBA-37)", () => {
    const r = rig({ still: () => true });
    r.cat.go("loaf", 5);
    expire(r.cat);
    r.dice(0.1);
    r.cat.think(0.016);
    expect(r.cat.state).toBe("loaf");
  });
});

describe("low ceilings (P-ALBA-11)", { timeout: 30_000 }, () => {
  /** Runs the animation long enough for the pose springs to settle. */
  const settle = (c: Cat) => {
    for (let i = 0; i < 150; i++) c.animate(1 / 60);
  };
  it("sitting becomes loafing on the Dungeon floor", () => {
    const r = rig({ low: () => true });
    r.cat.go("sit", 99);
    settle(r.cat);
    expect(Math.abs(r.cat.p.cy - POSES.loaf.cy)).toBeLessThan(4);
    const up = rig();
    up.cat.go("sit", 99);
    settle(up.cat);
    expect(Math.abs(up.cat.p.cy - POSES.sit.cy)).toBeLessThan(4);
  });
  it("on a window top with no room above she loafs instead of sitting", () => {
    const win: Surface = { key: "frame", x1: 300, x2: 1200, y: 120, win: true };
    const r = rig({}, [FLOOR, win]);
    r.cat.place(win, 800);
    r.cat.go("sit", 99);
    settle(r.cat);
    expect(Math.abs(r.cat.p.cy - POSES.loaf.cy)).toBeLessThan(4);
  });
});

describe("bonks (P-ALBA-16)", () => {
  it("mid-air into the screen edge: bonk", () => {
    const r = rig();
    r.cat.surf = null;
    r.cat.y = 500;
    r.cat.x = 30;
    r.cat.vx = -400;
    r.cat.go("air", 9);
    r.cat.move(0.016);
    expect(r.events).toContain("bonk");
  });
  it("running into a window's side fast: bonk, the window shakes, dizzy", () => {
    const win: Surface = {
      key: "frame",
      x1: 760,
      x2: 1300,
      y: 600,
      y2: 880,
      win: true,
    };
    const r = rig({}, [FLOOR, win]);
    r.cat.place(FLOOR, 700);
    r.cat.go("chase", 9);
    r.cat.vx = 600;
    r.cat.move(0.016);
    expect(r.events).toContain("bonk");
    expect(r.shaken).toEqual([win]);
    expect(r.cat.state).toBe("dizzy");
  });
  it("slower than 250 px/s she just walks into it", () => {
    const win: Surface = {
      key: "frame",
      x1: 705,
      x2: 1300,
      y: 600,
      y2: 880,
      win: true,
    };
    const r = rig({}, [FLOOR, win]);
    r.cat.place(FLOOR, 650);
    r.cat.go("walk", 9);
    r.cat.vx = 200;
    r.cat.move(0.016);
    expect(r.events).not.toContain("bonk");
  });
});
