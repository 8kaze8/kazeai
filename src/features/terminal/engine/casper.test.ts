// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { casperArt } from "../model/casper";
import { drawCasper } from "./casper";
import type { TermCtx } from "./types";

const copy = {
  label: "A cat among the stars",
  line: "Casper, my dear friend.",
  terminal: {
    description: "A dear friend",
    listening: "Casper is listening.",
    say: "Casper: {reply}",
    replies: ["Mrrp.", "Mm-hm.", "Mrrr?"],
    rest: "Casper curls up.",
    drawing: "A white cat",
  },
};

function ctx(still: boolean) {
  const log = document.createElement("div");
  document.body.append(log);
  const waits: number[] = [];
  const out = (kids: string, cls = "") => {
    const p = document.createElement("p");
    if (cls) p.className = cls;
    p.append(kids);
    log.append(p);
    return p;
  };
  const c = {
    log,
    out,
    wait: (ms: number) => {
      waits.push(ms);
      return Promise.resolve();
    },
    deps: { still: () => still, data: { casper: copy } },
  } as unknown as TermCtx;
  return { c, log, waits };
}

describe("casper draws him (P-DEC-14)", () => {
  it("line by line, eyes and nose in colour, then his line and the note", async () => {
    const { c, log, waits } = ctx(false);
    await drawCasper(c);
    const [art, line, note] = [...log.children] as HTMLElement[];
    expect(art?.getAttribute("role")).toBe("img");
    expect(art?.getAttribute("aria-label")).toBe("A white cat");
    expect(art?.textContent?.split("\n")).toHaveLength(casperArt().length);
    expect(
      [...(art?.querySelectorAll("span") ?? [])].map((s) => s.className),
    ).toEqual(["c-blue", "c-amber", "c-pink"]);
    expect(line?.textContent).toBe("Casper, my dear friend.");
    expect(line?.className).toBe("casper-line");
    expect(note?.textContent).toBe("Casper is listening.");
    expect(note?.className).toBe("dim");
    expect(waits.length).toBeGreaterThanOrEqual(casperArt().length);
  });

  it("reduced motion: all at once", async () => {
    const { c, log, waits } = ctx(true);
    await drawCasper(c);
    expect(waits).toEqual([]);
    expect(log.children).toHaveLength(3);
  });
});
