// @vitest-environment happy-dom
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { BLOWN, blastText } from "./blast";

type Raf = (t: number) => void;
let queue = new Map<number, Raf>();
let id = 0;
let now = 1000;
const run = (ms: number) => {
  for (let t = 0; t < ms; t += 16) {
    now += 16;
    const q = [...queue.values()];
    queue = new Map();
    q.forEach((f) => f(now));
  }
};

const box = (x: number, y: number, w: number, h: number) =>
  ({
    x,
    y,
    left: x,
    top: y,
    width: w,
    height: h,
    right: x + w,
    bottom: y + h,
    toJSON: () => ({}),
  }) as DOMRect;

beforeAll(() => {
  vi.stubGlobal("requestAnimationFrame", (f: Raf) => {
    queue.set(++id, f);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (n: number) => queue.delete(n));
  // no layout in happy-dom: every letter/word is 10 px per character
  vi.spyOn(Range.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Range) {
      const n = this.endOffset - this.startOffset;
      return box(40 + this.startOffset * 10, 120, n * 10, 20);
    },
  );
});
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
afterEach(() => document.body.replaceChildren());

function sign() {
  const floor = document.createElement("section");
  floor.innerHTML = `<div class="sign"><h2>The moon is a D20.</h2>
    <p class="lead">Throw it and see.</p>
    <div class="row"><button class="btn main">Throw</button></div></div>`;
  document.body.append(floor);
  floor.getBoundingClientRect = () => box(0, 0, 1440, 900);
  const h = floor.querySelector("h2") as HTMLElement;
  const p = floor.querySelector("p") as HTMLElement;
  const b = floor.querySelector("button") as HTMLElement;
  b.getBoundingClientRect = () => box(40, 300, 120, 44);
  return { floor, targets: [h, p, b], h, p, b };
}

const start = (s: ReturnType<typeof sign>) =>
  blastText({
    targets: s.targets,
    stage: s.floor,
    origin: { x: 900, y: 700 },
    wave: { reach: 1600, ms: 1100 },
    rnd: () => 0.5,
  });

describe("the sign, blown away (P-DEC-11)", () => {
  it("an aria-hidden copy flies: letters, words, the button whole", () => {
    const s = sign();
    start(s);
    const layer = s.floor.querySelector(".shout-blast");
    expect(layer?.getAttribute("aria-hidden")).toBe("true");
    const pieces = [...(layer?.children ?? [])].map((e) => e.textContent);
    expect(pieces.slice(0, 4)).toEqual(["T", "h", "e", "m"]);
    expect(pieces).toContain("D");
    expect(pieces).toContain("it");
    expect(pieces).toContain("see.");
    expect(pieces.at(-1)).toBe("Throw");
    // nothing to press or tab to in the copy
    expect(layer?.querySelector("button, a, [tabindex]")).toBeNull();
    // the real ones keep their text, hidden in place
    expect(s.h.textContent).toBe("The moon is a D20.");
    for (const t of s.targets) expect(t.classList.contains(BLOWN)).toBe(true);
  });

  it("they fly, come home exactly, and everything is put back", async () => {
    const s = sign();
    const b = start(s);
    const first = s.floor.querySelector<HTMLElement>(".shout-piece");
    run(1200);
    expect(first?.style.transform).toMatch(/translate\(-?\d/);
    run(3600 - 1200);
    expect(s.floor.querySelector(".shout-blast")).toBeNull();
    for (const t of s.targets) expect(t.classList.contains(BLOWN)).toBe(false);
    await expect(b.done).resolves.toBeUndefined();
    expect(queue.size).toBe(0);
  });

  it("is over when the last piece is home", () => {
    const s = sign();
    start(s);
    const pieces = [...s.floor.querySelectorAll<HTMLElement>(".shout-piece")];
    // ~3 s in: the first ones hit are home, the copy is still up
    run(3050);
    expect(s.floor.querySelector(".shout-blast")).not.toBeNull();
    expect(pieces.some((e) => e.style.transform === "")).toBe(true);
    expect(pieces.some((e) => e.style.transform !== "")).toBe(true);
    run(400);
    expect(s.floor.querySelector(".shout-blast")).toBeNull();
  });

  it("cut short or a hidden tab: back at once", () => {
    const s = sign();
    const b = start(s);
    run(500);
    b.destroy();
    expect(s.floor.querySelector(".shout-blast")).toBeNull();
    expect(s.h.classList.contains(BLOWN)).toBe(false);

    const s2 = sign();
    start(s2);
    run(500);
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(s2.floor.querySelector(".shout-blast")).toBeNull();
    expect(s2.p.classList.contains(BLOWN)).toBe(false);
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => false,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });

  it("a focused button keeps its focus", () => {
    const s = sign();
    s.b.focus();
    const b = start(s);
    // a browser may drop focus from a hidden element
    s.b.blur();
    b.destroy();
    expect(document.activeElement).toBe(s.b);
  });

  it("nothing to blow away: done at once", async () => {
    const floor = document.createElement("div");
    document.body.append(floor);
    const b = blastText({
      targets: [],
      stage: floor,
      origin: { x: 0, y: 0 },
      wave: { reach: 100, ms: 100 },
    });
    await expect(b.done).resolves.toBeUndefined();
    expect(floor.childElementCount).toBe(0);
  });
});
