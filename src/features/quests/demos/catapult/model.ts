/**
 * The Catapult (pure logic): which steps a toy launch takes, where it stops,
 * what each stage shows, and where the ad tiles fly. No DOM, no timers.
 */
import type { Rng } from "@/engine/rng";

/** The "break it" switches. */
export interface Faults {
  /** The approval code has expired: the code gate stops the launch. */
  expired: boolean;
  /** One ad lacks its 9:16 size: Verify makes it and carries on. */
  missing: boolean;
  /** One creative cannot be verified: Link stops. */
  unverified: boolean;
}

export const NO_FAULTS: Faults = {
  expired: false,
  missing: false,
  unverified: false,
};

export type Step =
  | { kind: "gate"; n: number; ok: boolean }
  | { kind: "verify"; made: boolean }
  | { kind: "open" }
  | { kind: "link"; ok: boolean };

/** Which ad the "missing size" switch breaks (the second one). */
export const MISSING_AD = 1;
/** Which ad the "can't verify" switch breaks (the last one). */
export const unverifiedAd = (ads: number) => ads - 1;

/**
 * The launch after an approved plan: `total` gates in a row, then Verify,
 * Open and Link. A failed step is the last one; nothing after it runs.
 */
export function launchSteps(total: number, codeAt: number, f: Faults): Step[] {
  const out: Step[] = [];
  for (let n = 1; n <= total; n++) {
    const ok = !(f.expired && n === codeAt);
    out.push({ kind: "gate", n, ok });
    if (!ok) return out;
  }
  out.push({ kind: "verify", made: f.missing });
  out.push({ kind: "open" });
  out.push({ kind: "link", ok: !f.unverified });
  return out;
}

/** True when the launch got all the way through. */
export const launched = (steps: readonly Step[]) => {
  const last = steps.at(-1);
  return last?.kind === "link" && last.ok;
};

export type Mark = "idle" | "run" | "ok" | "stop" | "fixed";

export interface View {
  /** Plan, Gates, Verify, Open, Link. */
  stages: Mark[];
  /** One mark per gate. */
  gates: Mark[];
}

/**
 * What the board shows once `done` of `steps` have run. `running` marks the
 * next step as in progress; `approved` lights the Plan stage.
 */
export function view(
  steps: readonly Step[],
  done: number,
  total: number,
  approved: boolean,
  running: boolean,
): View {
  const gates: Mark[] = Array.from({ length: total }, () => "idle");
  const later: Mark[] = ["idle", "idle", "idle"];
  const mark = (s: Step, i: number): Mark => {
    if (i >= done) return running && i === done ? "run" : "idle";
    if (s.kind === "gate" || s.kind === "link") return s.ok ? "ok" : "stop";
    if (s.kind === "verify") return s.made ? "fixed" : "ok";
    return "ok";
  };
  steps.forEach((s, i) => {
    const m = mark(s, i);
    if (s.kind === "gate") gates[s.n - 1] = m;
    else if (s.kind === "verify") later[0] = m;
    else if (s.kind === "open") later[1] = m;
    else later[2] = m;
  });
  let row: Mark = "idle";
  if (gates.includes("stop")) row = "stop";
  else if (gates.every((g) => g === "ok")) row = "ok";
  else if (gates.some((g) => g !== "idle")) row = "run";
  return { stages: [approved ? "ok" : "idle", row, ...later], gates };
}

/* ── the one-time code ── */

/** No 0/O or 1/I: the code is read by a person. */
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** A toy approval code, `XXX-XXX`. */
export function makeCode(rng: Rng): string {
  let s = "";
  for (let i = 0; i < 6; i++) {
    if (i === 3) s += "-";
    s += CODE_CHARS[Math.floor(rng() * CODE_CHARS.length)] ?? "A";
  }
  return s;
}

/* ── the flight (canvas units) ── */

export const W = 640;
export const H = 220;
export const GROUND = 196;
/** Where the arm turns. */
export const PIVOT = { x: 104, y: 168 } as const;
export const ARM = 64;
/** Arm angle at rest (lying back) and at the top of the throw. */
export const COCKED = Math.PI * 0.9;
export const FIRED = Math.PI * 1.45;
/** The two platforms' landing pads (left x of each). */
export const PADS = [440, 548] as const;
export const PAD_W = 80;
export const TILE = 14;

const FLY = 0.4;
const SPAN = 0.6;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (t: number) => Math.max(0, Math.min(1, t));

/** Arm tip for angle `a`. */
export const tip = (a: number) => ({
  x: PIVOT.x + Math.cos(a) * ARM,
  y: PIVOT.y + Math.sin(a) * ARM,
});

/** Where landed tile `k` rests on pad `pad`. */
export function slot(pad: 0 | 1, k: number) {
  return {
    x: PADS[pad] + 8 + (k % 3) * (TILE + 6),
    y: GROUND - TILE - 4 - Math.floor(k / 3) * (TILE + 4),
  };
}

/** Throw `i` of `n` starts at this progress. */
const start = (i: number, n: number) => (i * SPAN) / Math.max(n, 1);

/** The arm's angle at overall progress `p` while `n` tiles are thrown. */
export function armAt(p: number, n: number): number {
  if (p <= 0 || p >= 1 || n < 1) return COCKED;
  const gap = SPAN / n;
  const k = Math.min(n - 1, Math.floor(p / gap));
  const s = (p - start(k, n)) / gap;
  if (s > 1) return COCKED;
  return s < 0.25
    ? lerp(COCKED, FIRED, s / 0.25)
    : lerp(FIRED, COCKED, (s - 0.25) / 0.75);
}

export type TileAt =
  { at: "wait" } | { at: "fly" | "land"; x: number; y: number };

/** Tile `i` of `n` at progress `p`, flying from the arm to pad `pad`. */
export function tileAt(i: number, n: number, p: number, pad: 0 | 1): TileAt {
  const t0 = start(i, n) + (SPAN / Math.max(n, 1)) * 0.25;
  if (p < t0) return { at: "wait" };
  const t = clamp((p - t0) / FLY);
  const a = tip(FIRED);
  const b = slot(pad, i);
  if (t >= 1) return { at: "land", ...b };
  const h = 120;
  return {
    at: "fly",
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t) - 4 * h * t * (1 - t),
  };
}
