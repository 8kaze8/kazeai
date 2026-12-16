// @vitest-environment happy-dom
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { BLAST_FLY, BLAST_STAGGER, blastDelay, blastLog } from "./fusrodah";
import type { TermCtx } from "./types";

type Raf = (t: number) => void;
let queue = new Map<number, Raf>();
let id = 0;
let now = 1000;
const frame = () => {
  now += 16;
  const q = [...queue.values()];
  queue = new Map();
  q.forEach((f) => f(now));
};

beforeAll(() => {
  vi.stubGlobal("requestAnimationFrame", (f: Raf) => {
    queue.set(++id, f);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (n: number) => queue.delete(n));
});
afterAll(() => vi.unstubAllGlobals());

function ctx(lines: number, still: boolean) {
  const log = document.createElement("div");
  document.body.append(log);
  for (let i = 0; i < lines; i++) {
    const p = document.createElement("p");
    p.textContent = `line ${i}`;
    log.append(p);
  }
  return { log, deps: { still: () => still } } as unknown as TermCtx & {
    log: HTMLElement;
  };
}

describe("fusrodah blasts the log (P-DEC-11)", () => {
  it("sends the lowest line first", () => {
    expect(blastDelay(4, 5)).toBe(0);
    expect(blastDelay(0, 5)).toBe(4 * BLAST_STAGGER);
  });

  it("every line flies off to the right, then the log is empty", async () => {
    const c = ctx(5, false);
    const done = blastLog(c);
    for (let i = 0; i < 4; i++) frame();
    const last = c.log.lastElementChild as HTMLElement;
    const first = c.log.firstElementChild as HTMLElement;
    expect(c.log.classList.contains("blasting")).toBe(true);
    expect(last.style.transform).toMatch(/^translate\(\d/);
    expect(Number(last.style.opacity)).toBeLessThan(1);
    expect(first.style.transform).toBe(""); // still waiting its turn
    const frames = Math.ceil((4 * BLAST_STAGGER + BLAST_FLY) / 16) + 2;
    for (let i = 0; i < frames; i++) frame();
    await done;
    expect(c.log.childElementCount).toBe(0);
    expect(c.log.classList.contains("blasting")).toBe(false);
  });

  it("reduced motion: just clears", async () => {
    const c = ctx(3, true);
    await blastLog(c);
    expect(c.log.childElementCount).toBe(0);
  });
});
