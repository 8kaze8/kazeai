/**
 * D20: a real icosahedron, projected by hand, no 3D library (os.js).
 * Pure math, ported as-is.
 */

export type Vec3 = readonly [number, number, number];
export type Mat3 = readonly [Vec3, Vec3, Vec3];

const P = (1 + Math.sqrt(5)) / 2;
const N = Math.hypot(1, P);

export const VERTICES: readonly Vec3[] = (
  [
    [-1, P, 0],
    [1, P, 0],
    [-1, -P, 0],
    [1, -P, 0],
    [0, -1, P],
    [0, 1, P],
    [0, -1, -P],
    [0, 1, -P],
    [P, 0, -1],
    [P, 0, 1],
    [-P, 0, -1],
    [-P, 0, 1],
  ] as const
).map((v) => [v[0] / N, v[1] / N, v[2] / N] as const);

export const FACES: ReadonlyArray<readonly [number, number, number]> = [
  [0, 11, 5],
  [0, 5, 1],
  [0, 1, 7],
  [0, 7, 10],
  [0, 10, 11],
  [1, 5, 9],
  [5, 11, 4],
  [11, 10, 2],
  [10, 7, 6],
  [7, 1, 8],
  [3, 9, 4],
  [3, 4, 2],
  [3, 2, 6],
  [3, 6, 8],
  [3, 8, 9],
  [4, 9, 5],
  [2, 4, 11],
  [6, 2, 10],
  [8, 6, 7],
  [9, 8, 1],
];

/** The number printed on each face (index-aligned with FACES). */
export const FACE_NUMBERS: readonly number[] = [
  20, 8, 14, 2, 16, 10, 3, 17, 12, 18, 1, 7, 13, 5, 19, 15, 9, 11, 4, 6,
];

const vert = (i: number): Vec3 => VERTICES[i] ?? [0, 0, 0];

export const sub = (a: Vec3, b: Vec3): Vec3 => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
export const dot = (a: Vec3, b: Vec3): number =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};

export interface FaceFrame {
  f: readonly [number, number, number];
  /** Centroid. */
  m: Vec3;
  /** Outward normal. */
  n: Vec3;
  /** Toward the first vertex: "up" for the printed number. */
  up: Vec3;
  right: Vec3;
}

export const FRAMES: readonly FaceFrame[] = FACES.map((f) => {
  const a = vert(f[0]);
  const b = vert(f[1]);
  const c = vert(f[2]);
  const m: Vec3 = [
    (a[0] + b[0] + c[0]) / 3,
    (a[1] + b[1] + c[1]) / 3,
    (a[2] + b[2] + c[2]) / 3,
  ];
  const n = unit(m);
  const up = unit(sub(a, m));
  return { f, m, n, up, right: cross(up, n) };
});

/** Matrix × vector (rows dotted with v). */
export const mul = (R: Mat3, v: Vec3): Vec3 => [
  dot(R[0], v),
  dot(R[1], v),
  dot(R[2], v),
];

/** Rotation matrix about a unit axis (Rodrigues). */
export function rot(ax: Vec3, t: number): Mat3 {
  const [x, y, z] = ax;
  const c = Math.cos(t);
  const s = Math.sin(t);
  const k = 1 - c;
  return [
    [c + x * x * k, x * y * k - z * s, x * z * k + y * s],
    [y * x * k + z * s, c + y * y * k, y * z * k - x * s],
    [z * x * k - y * s, z * y * k + x * s, c + z * z * k],
  ];
}

/** Matrix × matrix. */
export function mm(A: Mat3, B: Mat3): Mat3 {
  const T: Mat3 = [
    [B[0][0], B[1][0], B[2][0]],
    [B[0][1], B[1][1], B[2][1]],
    [B[0][2], B[1][2], B[2][2]],
  ];
  const row = (r: Vec3): Vec3 => [dot(r, T[0]), dot(r, T[1]), dot(r, T[2])];
  return [row(A[0]), row(A[1]), row(A[2])];
}

/** The rotation that shows face `i` square to the viewer, number upright. */
export function faceRotation(i: number): Mat3 {
  const q = FRAMES[i] ?? FRAMES[0];
  if (!q) throw new Error("no faces");
  return [q.right, q.up, q.n];
}

/** Face index carrying number `n` (1…20). */
export function faceOf(n: number): number {
  return FACE_NUMBERS.indexOf(n);
}

/** Resting orientation (a slight tilt of the "20" face). */
export const REST: Mat3 = mm(rot(unit([0.3, 0.9, 0.2]), 0.35), faceRotation(0));
