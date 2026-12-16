/**
 * The Guild Hall's logic: the leave request's state machine and the wires
 * its token rides, and the stream of toy applications split by rule at the
 * toy filtered share. Pure; the component only draws it.
 */

/* ── leave request ───────────────────────────────────────────────────── */

export type Phase =
  | "idle"
  | "toManager"
  | "manager"
  | "toHr"
  | "hr"
  | "toOut"
  | "approved"
  | "declined";

export interface Leave {
  phase: Phase;
  declinedBy: "manager" | "hr" | null;
}

export type LeaveEvent = "send" | "arrive" | "approve" | "decline" | "reset";

export const LEAVE0: Leave = { phase: "idle", declinedBy: null };

const NEXT: Partial<Record<Phase, Partial<Record<LeaveEvent, Phase>>>> = {
  idle: { send: "toManager" },
  toManager: { arrive: "manager" },
  manager: { approve: "toHr", decline: "declined" },
  toHr: { arrive: "hr" },
  hr: { approve: "toOut", decline: "declined" },
  toOut: { arrive: "approved" },
};

/** One step of the flow; events that do not apply leave it as it is. */
export function step(l: Leave, e: LeaveEvent): Leave {
  if (e === "reset") return LEAVE0;
  const phase = NEXT[l.phase]?.[e];
  if (!phase) return l;
  if (phase === "declined")
    return { phase, declinedBy: l.phase === "hr" ? "hr" : "manager" };
  return { phase, declinedBy: null };
}

/** The token is on a wire (no button should act). */
export const moving = (p: Phase) =>
  p === "toManager" || p === "toHr" || p === "toOut";

/** The request has its answer (the clock stops). */
export const settled = (p: Phase) => p === "approved" || p === "declined";

export type NodeKey =
  "slack" | "manager" | "hr" | "airtable" | "calendar" | "report";
export type NodeState = "idle" | "wait" | "ok" | "no";

const ORDER: Phase[] = [
  "idle",
  "toManager",
  "manager",
  "toHr",
  "hr",
  "toOut",
  "approved",
];

/** How a node looks at this point of the flow. */
export function nodeState(l: Leave, k: NodeKey): NodeState {
  if (k === "slack") return l.phase === "idle" ? "idle" : "ok";
  if (k === "manager" || k === "hr") {
    if (l.phase === "declined")
      return l.declinedBy === k ? "no" : k === "manager" ? "ok" : "idle";
    if (l.phase === k) return "wait";
    return ORDER.indexOf(l.phase) > ORDER.indexOf(k) ? "ok" : "idle";
  }
  return l.phase === "approved" ? "ok" : "idle";
}

/* ── graph geometry (SVG user units) ─────────────────────────────────── */

export const VIEW_W = 320;
export const VIEW_H = 176;
export const NODE_W = 80;
export const NODE_H = 32;

type Pt = readonly [number, number];

const COL = [4, 120, 236] as const;
const TOP = 12;
const BOTTOM = 132;
const BUS = 90;

export const NODES: ReadonlyArray<{ key: NodeKey; x: number; y: number }> = [
  { key: "slack", x: COL[0], y: TOP },
  { key: "manager", x: COL[1], y: TOP },
  { key: "hr", x: COL[2], y: TOP },
  { key: "airtable", x: COL[0], y: BOTTOM },
  { key: "calendar", x: COL[1], y: BOTTOM },
  { key: "report", x: COL[2], y: BOTTOM },
];

const MID = TOP + NODE_H / 2;
const cx = (i: 0 | 1 | 2) => COL[i] + NODE_W / 2;
const out = (i: 0 | 1 | 2): Pt[] => [
  [cx(2), TOP + NODE_H],
  [cx(2), BUS],
  [cx(i), BUS],
  [cx(i), BOTTOM],
];

/** The wires: Slack → Manager → HR, then HR fans out to the three. */
export const WIRES: ReadonlyArray<ReadonlyArray<Pt>> = [
  [
    [COL[0] + NODE_W, MID],
    [COL[1], MID],
  ],
  [
    [COL[1] + NODE_W, MID],
    [COL[2], MID],
  ],
  out(0),
  out(1),
  out(2),
];

/** The wires a token rides in each moving phase (one token per wire). */
export function legs(p: Phase): ReadonlyArray<ReadonlyArray<Pt>> {
  if (p === "toManager") return WIRES.slice(0, 1);
  if (p === "toHr") return WIRES.slice(1, 2);
  if (p === "toOut") return WIRES.slice(2);
  return [];
}

/** SVG `d` for a polyline. */
export const wirePath = (w: ReadonlyArray<Pt>) =>
  w.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");

/** The point a fraction `p` (0…1) of the way along a polyline. */
export function pointAt(w: ReadonlyArray<Pt>, p: number): [number, number] {
  const first = w[0];
  if (!first) return [0, 0];
  let total = 0;
  for (let i = 1; i < w.length; i++) total += seg(w, i);
  let d = Math.max(0, Math.min(1, p)) * total;
  for (let i = 1; i < w.length; i++) {
    const len = seg(w, i);
    const a = w[i - 1] ?? first;
    const b = w[i] ?? a;
    if (d <= len || i === w.length - 1) {
      const t = len ? Math.min(1, d / len) : 1;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    d -= len;
  }
  return [first[0], first[1]];
}

function seg(w: ReadonlyArray<Pt>, i: number): number {
  const a = w[i - 1];
  const b = w[i];
  return a && b ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 0;
}

/** Seconds → `HH:MM:SS` (never negative). */
export function hms(total: number): string {
  const r = Math.max(0, Math.floor(total));
  return [(r / 3600) | 0, ((r % 3600) / 60) | 0, r % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}

/* ── applications ────────────────────────────────────────────────────── */

/** The most toy applications one run shows, and one batch's size. */
export const MAX_APPS = 60;
export const BATCH = 20;

export interface Stream {
  /** Applications drawn so far. */
  n: number;
  /** How many of them were filtered. */
  filtered: number;
  seed: number;
}

export const stream0 = (seed = 0x9e3779b9): Stream => ({
  n: 0,
  filtered: 0,
  seed: seed >>> 0,
});

export interface Applicant {
  /** 1-based, as on the card. */
  n: number;
  filtered: boolean;
  /** Per rule: passed? */
  checks: boolean[];
  /** Per rule: which pass/fail value the card shows. */
  picks: number[];
  /** The first rule it failed (-1 if none). */
  failed: number;
}

/** mulberry32: the next state and a float in [0, 1). */
function rand(seed: number): [number, number] {
  const s = (seed + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [s, ((t ^ (t >>> 14)) >>> 0) / 4294967296];
}

/**
 * The next toy application. Whether it is filtered is a coin with the toy
 * odds (`share`), held within 1.5 of the expected count at every point so a
 * short run still shows the intended split.
 */
export function draw(
  s: Stream,
  share: number,
  rules: ReadonlyArray<{ pass: number; fail: number }>,
): { app: Applicant; next: Stream } {
  let seed = s.seed;
  const r = () => {
    const [n, v] = rand(seed);
    seed = n;
    return v;
  };
  const target = (s.n + 1) * share;
  const gap = target - s.filtered;
  const filtered = gap > 1.5 ? true : gap < -0.5 ? false : r() < share;
  const first = filtered ? Math.floor(r() * rules.length) : -1;
  const checks = rules.map((_, i) =>
    filtered ? i !== first && r() >= 0.25 : true,
  );
  const picks = rules.map((rule, i) =>
    Math.floor(r() * (checks[i] ? rule.pass : rule.fail)),
  );
  const app: Applicant = {
    n: s.n + 1,
    filtered,
    checks,
    picks,
    failed: checks.indexOf(false),
  };
  return {
    app,
    next: { n: s.n + 1, filtered: s.filtered + (filtered ? 1 : 0), seed },
  };
}

/** A count in the page's language: 2,219 / 2.219. */
export const num = (n: number, locale: string) =>
  new Intl.NumberFormat(locale).format(n);
