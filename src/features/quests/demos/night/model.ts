/**
 * The Night Watch: one night, 00:00 → 07:00, in minutes. Five of the
 * ninety scheduled jobs fire on their lanes at their real cadence; the
 * night's errors (illustrative) trickle in and the triage agent turns each
 * error signature into a fix PR before morning.
 */

/** Minutes from 00:00 to 07:00. */
export const NIGHT = 420;
/** Real-time length of a full night at play speed (ms). */
export const PLAY_MS = 14000;
/** Errors in the illustrative night. */
export const ERRORS = 22;

export type LaneKey = "autotag" | "ledger" | "alarm" | "alts" | "verdict";
export const LANES: readonly LaneKey[] = [
  "autotag",
  "ledger",
  "alarm",
  "alts",
  "verdict",
];

export interface Tick {
  t: number;
  /** A 15-minute alarm check (drawn taller). */
  major: boolean;
}

const every = (step: number, from = 0): Tick[] => {
  const out: Tick[] = [];
  for (let t = from; t <= NIGHT; t += step) out.push({ t, major: false });
  return out;
};

/** When each lane fires tonight. Only 00:10 is a real clock time; the
 *  others are real cadences placed on the hour. */
export function ticks(lane: LaneKey): Tick[] {
  switch (lane) {
    case "autotag":
      return [{ t: 10, major: false }];
    case "ledger":
      return every(60);
    case "alarm":
      return every(5).map((k) => ({ t: k.t, major: k.t % 15 === 0 }));
    case "alts":
      return every(120);
    case "verdict":
      return every(360);
  }
}

/** Runs of a lane by minute m. The alarm counts its 5- and 15-minute
 *  checks separately (two checks share every quarter hour). */
export function runs(lane: LaneKey, m: number): number {
  let n = 0;
  for (const k of ticks(lane)) if (k.t <= m) n += k.major ? 2 : 1;
  return n;
}

export interface NightError {
  t: number;
  /** Signature index. */
  sig: number;
  /** Vertical jitter on the errors lane, 0–1. */
  y: number;
}

export interface FixPr {
  sig: number;
  /** When the triage agent opens it. */
  t: number;
  errors: number;
}

export interface Night {
  errors: NightError[];
  prs: FixPr[];
}

const snap = (t: number) => Math.round(t / 5) * 5;

/**
 * An illustrative night: `count` errors between 00:20 and 05:30, spread
 * over `sigs` signatures (each gets at least one). Each signature's fix PR
 * opens 25 minutes after its last error, never after 06:50.
 */
export function makeNight(
  count: number,
  sigs: number,
  rnd: () => number = Math.random,
): Night {
  const errors: NightError[] = Array.from({ length: count }, (_, i) => ({
    t: snap(20 + rnd() * 310),
    sig: i < sigs ? i : Math.floor(rnd() * sigs),
    y: rnd(),
  })).sort((a, b) => a.t - b.t);
  const prs: FixPr[] = [];
  for (let sig = 0; sig < sigs; sig++) {
    const mine = errors.filter((e) => e.sig === sig);
    const last = Math.max(...mine.map((e) => e.t));
    prs.push({ sig, t: Math.min(last + 25, NIGHT - 10), errors: mine.length });
  }
  prs.sort((a, b) => a.t - b.t);
  return { errors, prs };
}

/** "HH:MM" for minute m (clamped to the night). */
export function clock(m: number): string {
  const c = Math.max(0, Math.min(NIGHT, Math.round(m)));
  const h = Math.floor(c / 60);
  return `${String(h).padStart(2, "0")}:${String(c % 60).padStart(2, "0")}`;
}

/** Left offset of minute m on a lane, in percent. */
export const pct = (m: number) =>
  (Math.max(0, Math.min(NIGHT, m)) / NIGHT) * 100;

/** The moon's place over the sky strip: x in %, height 0 (horizon) – 1. */
export function moonAt(m: number): { x: number; h: number } {
  const p = Math.max(0, Math.min(1, m / NIGHT));
  return { x: 2 + p * 86, h: 4 * p * (1 - p) };
}

export type NightEvent =
  | { kind: "dusk"; t: number }
  | { kind: "autotag"; t: number }
  | { kind: "alts"; t: number }
  | { kind: "verdict"; t: number }
  | { kind: "pr"; t: number; sig: number }
  | { kind: "morning"; t: number };

/** The events worth announcing, in order (ledger and alarm are too
 *  frequent to read out; their counters speak for them). */
export function events(night: Night): NightEvent[] {
  const out: NightEvent[] = [
    { kind: "autotag", t: 10 },
    ...ticks("alts")
      .filter((k) => k.t > 0)
      .map((k) => ({ kind: "alts" as const, t: k.t })),
    ...ticks("verdict")
      .filter((k) => k.t > 0)
      .map((k) => ({ kind: "verdict" as const, t: k.t })),
    ...night.prs.map((p) => ({ kind: "pr" as const, t: p.t, sig: p.sig })),
    { kind: "morning", t: NIGHT },
  ];
  return out.sort((a, b) => a.t - b.t);
}

/** The latest event at or before minute m (dusk before the first). */
export function latest(night: Night, m: number): NightEvent {
  let at: NightEvent = { kind: "dusk", t: 0 };
  for (const e of events(night)) if (e.t <= m) at = e;
  return at;
}

/** Minute reached at play progress p (0–1) when playback began at `from`. */
export const playMinute = (from: number, p: number) =>
  Math.round(from + (NIGHT - from) * p);
