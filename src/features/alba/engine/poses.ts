/** Poses, in cat units. Ground is y = 0, she faces +x (alba.js `POSE`). */

export interface PoseParams {
  hx: number;
  hy: number;
  hr: number;
  cx: number;
  cy: number;
  cr: number;
  nx: number;
  ny: number;
  hz: number;
  arch: number;
  ff: number;
  hf: number;
  hock: number;
  t0: number;
  t1: number;
  t2: number;
  tx: number;
  ty: number;
  tuck: number;
  ear: number;
  eye: number;
  pup: number;
  pitch: number;
  fluff: number;
}

export type PoseName =
  | "stand"
  | "run"
  | "sit"
  | "stalk"
  | "air"
  | "land"
  | "loaf"
  | "sleep"
  | "stretch"
  | "eat"
  | "angry";

export const BASE_POSE: Readonly<PoseParams> = {
  hx: -24,
  hy: -37,
  hr: 12.5,
  cx: 20,
  cy: -38,
  cr: 12.5,
  nx: 37,
  ny: -57,
  hz: 0,
  arch: 0,
  ff: 21,
  hf: -26,
  hock: 0,
  t0: 215,
  t1: 262,
  t2: 285,
  tx: -10,
  ty: -6,
  tuck: 0,
  ear: 0,
  eye: 1,
  pup: 0.45,
  pitch: 0,
  fluff: 0,
};

const DELTAS: Record<PoseName, Partial<PoseParams>> = {
  stand: {},
  run: {
    hx: -26,
    hy: -33,
    cx: 24,
    cy: -33,
    nx: 46,
    ny: -45,
    t0: 196,
    t1: 184,
    t2: 190,
    ear: 0.25,
    pup: 0.8,
  },
  sit: {
    hx: -12,
    hy: -17,
    hr: 17,
    cx: 8,
    cy: -42,
    cr: 12.5,
    nx: 15,
    ny: -66,
    ff: 14,
    hf: 3,
    hock: 1,
    t0: 150,
    t1: 4,
    t2: -6,
    tx: -13,
    ty: 8,
  },
  stalk: {
    hx: -23,
    hy: -30,
    hr: 13,
    cx: 22,
    cy: -21,
    cr: 12,
    nx: 42,
    ny: -28,
    ff: 28,
    hf: -20,
    t0: 190,
    t1: 178,
    t2: 200,
    ear: 0.15,
    pup: 1,
  },
  air: {
    hx: -27,
    hy: -32,
    hr: 12,
    cx: 26,
    cy: -40,
    cr: 12,
    nx: 47,
    ny: -53,
    t0: 190,
    t1: 180,
    t2: 172,
    ear: 0.35,
    pup: 1,
  },
  land: {
    hx: -21,
    hy: -27,
    hr: 13.5,
    cx: 21,
    cy: -21,
    cr: 13,
    nx: 37,
    ny: -37,
    t0: 210,
    t1: 235,
    t2: 255,
  },
  loaf: {
    hx: -16,
    hy: -15.5,
    hr: 16,
    cx: 15,
    cy: -17,
    cr: 14.5,
    nx: 28,
    ny: -36,
    tuck: 1,
    arch: 3,
    t0: 150,
    t1: 2,
    t2: -4,
    tx: -13,
    ty: 6,
    hock: 1,
    hf: -8,
    ff: 20,
    eye: 0.75,
  },
  sleep: {
    hx: -13,
    hy: -17.5,
    hr: 18,
    cx: 11,
    cy: -16,
    cr: 16.5,
    nx: 25,
    ny: -15,
    hz: 0.28,
    tuck: 1,
    arch: 6,
    t0: 150,
    t1: 4,
    t2: -8,
    tx: -14,
    ty: 9,
    hock: 1,
    hf: -6,
    ff: 16,
    eye: 0,
  },
  stretch: {
    hx: -24,
    hy: -39,
    cx: 18,
    cy: -17,
    nx: 34,
    ny: -27,
    hz: -0.12,
    ff: 42,
    hf: -24,
    arch: -5,
    t0: 235,
    t1: 275,
    t2: 300,
    eye: 0.1,
  },
  eat: {
    hx: -24,
    hy: -36,
    cx: 19,
    cy: -27,
    nx: 40,
    ny: -17,
    hz: 0.16,
    ff: 24,
    hf: -24,
    t0: 205,
    t1: 240,
    t2: 280,
    eye: 0.3,
    pup: 0.3,
  },
  angry: {
    arch: 15,
    hx: -18,
    hy: -38,
    cx: 15,
    cy: -38,
    nx: 31,
    ny: -49,
    ff: 17,
    hf: -17,
    t0: 250,
    t1: 268,
    t2: 272,
    ear: 1,
    eye: 0.8,
    pup: 0.1,
    fluff: 1,
  },
};

export const POSES: Readonly<Record<PoseName, Readonly<PoseParams>>> =
  Object.fromEntries(
    (Object.keys(DELTAS) as PoseName[]).map((k) => [
      k,
      { ...BASE_POSE, ...DELTAS[k] },
    ]),
  ) as Record<PoseName, PoseParams>;

export const POSE_KEYS = Object.keys(BASE_POSE) as Array<keyof PoseParams>;
