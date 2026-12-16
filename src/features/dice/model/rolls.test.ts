import { describe, expect, it } from "vitest";
import { loadedFace, noteFor, pityRoll, PROTOTYPE_NOTES } from "./rolls";

/** rnd that yields the given D20 faces (and then .25/.75 for the coin). */
const seq = (...v: number[]) => {
  let i = 0;
  return () => v[i++] ?? 0;
};
const face = (n: number) => (n - 1) / 20 + 0.001;

describe("pity rule (P-DICE-07/08)", () => {
  it("forces a 1 or a 20 on the 5th consecutive normal roll", () => {
    let dry = 0;
    const out: number[] = [];
    const rnd = seq(face(7), face(8), face(9), face(10), face(11), 0.25);
    for (let k = 0; k < 5; k++) {
      const r = pityRoll(dry, rnd);
      out.push(r.n);
      dry = r.dry;
    }
    expect(out.slice(0, 4)).toEqual([7, 8, 9, 10]);
    expect(out[4]).toBe(1);
    expect(dry).toBe(0);
  });
  it("the coin picks 20 on the high half", () => {
    expect(pityRoll(4, seq(face(12), 0.75)).n).toBe(20);
  });
  it("any natural 1 or 20 resets the counter", () => {
    expect(pityRoll(3, seq(face(20)))).toEqual({ n: 20, dry: 0 });
    expect(pityRoll(3, seq(face(1)))).toEqual({ n: 1, dry: 0 });
    expect(pityRoll(2, seq(face(5)))).toEqual({ n: 5, dry: 3 });
  });
  it("a loaded die bypasses randomness and the counter", () => {
    expect(pityRoll(4, () => 0.5, 12)).toEqual({ n: 12, dry: 4 });
  });
  it("validates loaded faces", () => {
    expect(loadedFace(7)).toBe(7);
    expect(loadedFace("20")).toBe(20);
    expect(loadedFace(0)).toBeUndefined();
    expect(loadedFace(21)).toBeUndefined();
    expect(loadedFace(2.5)).toBeUndefined();
  });
  it("is uniform-ish without pity over many rolls", () => {
    let dry = 0;
    const counts = new Array(21).fill(0);
    for (let i = 0; i < 20000; i++) {
      const r = pityRoll(dry);
      dry = r.dry;
      counts[r.n]++;
    }
    // 1 and 20 are boosted by the pity rule, the rest stay close to 1/20
    expect(counts[1] / 20000).toBeGreaterThan(0.08);
    expect(counts[10] / 20000).toBeGreaterThan(0.03);
  });
});

describe("notes", () => {
  it("picks the first threshold ≥ n", () => {
    expect(noteFor(1, PROTOTYPE_NOTES)).toMatch(/^Critical failure/);
    expect(noteFor(4, PROTOTYPE_NOTES)).toMatch(/^218/);
    expect(noteFor(5, PROTOTYPE_NOTES)).toMatch(/^More than 25/);
    expect(noteFor(19, PROTOTYPE_NOTES)).toMatch(/^134/);
    expect(noteFor(20, PROTOTYPE_NOTES)).toMatch(/^Natural 20/);
  });
});
