// @vitest-environment happy-dom
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MordorBar } from "./MordorBar";

type Raf = (t: number) => void;
let queue: Raf[] = [];
let now = 0;
const run = (frames: number, ms = 16) => {
  for (let i = 0; i < frames; i++) {
    now += ms;
    vi.setSystemTime(now);
    const q = queue;
    queue = [];
    q.forEach((f) => f(now));
  }
};

let rm = false;
beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "performance", "Date"],
  });
  queue = [];
  now = 1000;
  vi.setSystemTime(now);
  vi.stubGlobal("requestAnimationFrame", (f: Raf) => queue.push(f));
  vi.stubGlobal("cancelAnimationFrame", () => (queue = []));
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: rm && q.includes("reduce"),
    addEventListener() {},
    removeEventListener() {},
  }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  rm = false;
});

const mount = async (props: Record<string, unknown> = {}) => {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(createElement(MordorBar, props));
  document.body.append(host);
  const root = host.firstElementChild as HTMLElement;
  const { createMordor } = await import("../engine/walker");
  return { root, create: createMordor };
};

describe("Mordor walker", () => {
  it("renders N−1 camps, the text row and aria", async () => {
    const { root } = await mount({
      camps: 5,
      name: "Walking to Mordor",
      label: "Hi",
    });
    expect(root.querySelectorAll(".md-camp")).toHaveLength(4);
    expect(root.getAttribute("role")).toBe("progressbar");
    expect(root.getAttribute("aria-valuetext")).toBe("0%. Hi");
    expect(root.querySelector(".md-t b")?.textContent).toBe("0%");
  });

  it("walks to the target, lights fires, and arrives once (ring at 100%)", async () => {
    const onArrive = vi.fn();
    const { root, create } = await mount({ camps: 5 });
    const m = create(root, { onArrive });
    m.set(1, "Go");
    expect(root.getAttribute("aria-valuenow")).toBe("100");
    run(200);
    expect(m.progress).toBe(1);
    expect(root.classList.contains("md-fin")).toBe(true);
    expect(root.querySelector(".md-t b")?.textContent).toBe("100%");
    expect([...root.querySelectorAll(".md-camp.on")]).toHaveLength(4);
    vi.advanceTimersByTime(619);
    expect(onArrive).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onArrive).toHaveBeenCalledTimes(1);
    m.set(1);
    run(5);
    vi.advanceTimersByTime(1000);
    expect(onArrive).toHaveBeenCalledTimes(1);
    // going below 100 re-arms it
    m.set(0.5);
    expect(root.classList.contains("md-fin")).toBe(false);
    m.destroy();
  });

  it("faces backwards when walking back", async () => {
    const { root, create } = await mount();
    const m = create(root, { progress: 0.8 });
    m.set(0.2);
    run(3);
    expect(root.querySelector(".md-me")?.classList.contains("md-back")).toBe(
      true,
    );
    run(200);
    expect(root.querySelector(".md-me")?.classList.contains("md-back")).toBe(
      false,
    );
    m.destroy();
  });

  it("arriving by eagle does not count unless eaglesCount", async () => {
    const a = vi.fn();
    const { root, create } = await mount();
    const m = create(root, { onArrive: a });
    m.fly(1);
    expect(root.classList.contains("md-air")).toBe(true);
    run(200);
    vi.advanceTimersByTime(1000);
    expect(a).not.toHaveBeenCalled();
    expect(root.classList.contains("md-air")).toBe(false);
    const b = vi.fn();
    const { root: r2, create: c2 } = await mount();
    const m2 = c2(r2, { onArrive: b, eaglesCount: true });
    m2.fly(1);
    run(200);
    vi.advanceTimersByTime(1000);
    expect(b).toHaveBeenCalledTimes(1);
    m.destroy();
    m2.destroy();
  });

  it("down/reset", async () => {
    const { root, create } = await mount();
    const m = create(root, { progress: 1 });
    expect(m.arrived).toBe(true);
    m.down(true);
    expect(root.classList.contains("md-down")).toBe(true);
    m.reset("");
    expect(root.className).not.toMatch(/md-(fin|down|air)/);
    expect(m.progress).toBe(0);
    m.destroy();
  });

  it("reduced motion: jumps straight to the value, still picture", async () => {
    rm = true;
    const a = vi.fn();
    const { root, create } = await mount();
    const m = create(root, { onArrive: a });
    expect(root.classList.contains("md-still")).toBe(true);
    m.set(1);
    expect(queue).toHaveLength(0);
    expect((root.querySelector(".md-car") as HTMLElement).style.transform).toBe(
      "translateX(100.000%)",
    );
    vi.advanceTimersByTime(0);
    expect(a).toHaveBeenCalledTimes(1);
    m.destroy();
  });
});
