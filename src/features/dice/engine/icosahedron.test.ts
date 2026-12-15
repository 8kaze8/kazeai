import { describe, expect, it } from "vitest";
import {
  FACE_NUMBERS,
  FACES,
  faceOf,
  faceRotation,
  FRAMES,
  mm,
  mul,
  REST,
  rot,
  VERTICES,
} from "./icosahedron";

describe("icosahedron", () => {
  it("has 12 unit vertices and 20 faces numbered 1…20 once each", () => {
    expect(VERTICES).toHaveLength(12);
    VERTICES.forEach((v) => expect(Math.hypot(...v)).toBeCloseTo(1, 12));
    expect(FACES).toHaveLength(20);
    expect([...FACE_NUMBERS].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 20 }, (_, i) => i + 1),
    );
  });
  it("the landing rotation for n shows face n square to the viewer, upright", () => {
    for (let n = 1; n <= 20; n++) {
      const i = faceOf(n);
      const f = FRAMES[i];
      expect(f).toBeDefined();
      if (!f) continue;
      const R = faceRotation(i);
      const nz = mul(R, f.n);
      expect(nz[0]).toBeCloseTo(0, 9);
      expect(nz[1]).toBeCloseTo(0, 9);
      expect(nz[2]).toBeCloseTo(1, 9);
      const up = mul(R, f.up);
      expect(up[1]).toBeCloseTo(1, 9);
      // and it is the frontmost face
      const z = FRAMES.map((q) => mul(R, q.n)[2]);
      expect(Math.max(...z)).toBeCloseTo(nz[2], 9);
    }
  });
  it("rotations are orthonormal", () => {
    const R = mm(rot([0, 1, 0], 0.7), REST);
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 3; b++) {
        const ra = R[a] ?? [0, 0, 0];
        const rb = R[b] ?? [0, 0, 0];
        const d = ra[0] * rb[0] + ra[1] * rb[1] + ra[2] * rb[2];
        expect(d).toBeCloseTo(a === b ? 1 : 0, 9);
      }
  });
});
