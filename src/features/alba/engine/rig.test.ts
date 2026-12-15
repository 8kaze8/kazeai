import { describe, expect, it } from "vitest";
import { POSES, POSE_KEYS, type PoseParams } from "./poses";
import { ik, restTail, springFor, stepPose, stepSquash, stepTail } from "./rig";

const dist = (a: readonly number[], b: readonly number[]) =>
  Math.hypot((a[0] ?? 0) - (b[0] ?? 0), (a[1] ?? 0) - (b[1] ?? 0));

describe("two-bone IK", () => {
  it("keeps both bone lengths when the target is reachable", () => {
    const a = [0, 0] as const;
    const b = [20, 10] as const;
    const j = ik(a, b, 17.5, 18, 1);
    expect(dist(a, j)).toBeCloseTo(17.5, 6);
    expect(dist(j, b)).toBeCloseTo(18, 6);
  });
  it("bends to the requested side", () => {
    const a = [0, 0] as const;
    const b = [20, 0] as const;
    expect(ik(a, b, 16, 16, 1)[1]).toBeGreaterThan(0);
    expect(ik(a, b, 16, 16, -1)[1]).toBeLessThan(0);
  });
  it("returns the point on the straight line when out of reach", () => {
    const j = ik([0, 0], [100, 0], 16, 16, 1);
    expect(j[0]).toBeCloseTo(50);
    expect(j[1]).toBeCloseTo(0);
  });
});

describe("pose springs", () => {
  it("uses the prototype constants", () => {
    expect(springFor("eye", false)).toEqual({ K: 900, C: 60 });
    expect(springFor("ear", true)).toEqual({ K: 260, C: 15 });
    expect(springFor("hx", true)).toEqual({ K: 90, C: 15 });
    expect(springFor("hx", false)).toEqual({ K: 230, C: 22 });
  });
  it("settles on the target pose (stand → sit) without blowing up", () => {
    const p: PoseParams = { ...POSES.stand };
    const v = Object.fromEntries(
      POSE_KEYS.map((k) => [k, 0]),
    ) as unknown as PoseParams;
    const h = 1 / 120;
    for (let i = 0; i < 120 * 3; i++) stepPose(p, v, POSES.sit, h, false);
    for (const k of POSE_KEYS) expect(p[k]).toBeCloseTo(POSES.sit[k], 2);
  });
  it("is critically softer when sleeping", () => {
    const run = (soft: boolean) => {
      const p: PoseParams = { ...POSES.stand };
      const v = Object.fromEntries(
        POSE_KEYS.map((k) => [k, 0]),
      ) as unknown as PoseParams;
      for (let i = 0; i < 12; i++) stepPose(p, v, POSES.sleep, 1 / 120, soft);
      return Math.abs(p.hx - POSES.stand.hx);
    };
    expect(run(true)).toBeLessThan(run(false));
  });
});

describe("tail chain and squash", () => {
  it("relaxes to the pose curve when still", () => {
    const p = POSES.sit;
    const tail = Array<number>(10).fill(150 * (Math.PI / 180));
    const tv = Array<number>(10).fill(0);
    // time chosen so the travelling wave term is ~0 at the first segment
    for (let i = 0; i < 120 * 6; i++)
      stepTail(tail, tv, p, 0, false, 0, 1 / 120);
    const rest = restTail(p);
    rest.forEach((a, i) =>
      expect(tail[i] ?? 0).toBeCloseTo(
        a + Math.sin(-(i / 9) * 2.4) * 0.1 * (i / 9),
        2,
      ),
    );
  });
  it("squash decays back to zero", () => {
    const s = { sq: 0, sqv: 5 };
    for (let i = 0; i < 240; i++) stepSquash(s, 1 / 120);
    expect(Math.abs(s.sq)).toBeLessThan(1e-3);
  });
});
