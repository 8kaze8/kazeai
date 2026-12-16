/**
 * The Creative Factory's toys, as pure logic (quests2.js `V.forge`): the
 * twelve toy ads of the library, its filters, the fatigue curve and the
 * before/after dot grids. Drawing and timing live in the components.
 */
import {
  adSpec,
  type AdPose,
  type AdSpec,
  type BackdropKey,
  type HookKey,
  type LayoutKey,
  type ProductKey,
} from "@/features/ad-forge/engine/ad";

/** The pipeline has six steps (`ST`). */
export const STEPS = 6;
/** One step runs for 1.3 s; "Run the rest" waits 350 ms between steps. */
export const STEP_MS = 1300;
export const AUTO_GAP_MS = 350;
/** Pull the plug: awake after 1.1 s, the killed step re-runs 1.3 s later. */
export const KILL_WAKE_MS = 1100;
export const KILL_RERUN_MS = 1300;

type LibRow = readonly [
  ProductKey,
  HookKey,
  number,
  LayoutKey,
  BackdropKey,
  AdPose,
];

const LIB_ROWS: readonly LibRow[] = [
  ["laser", "question", 1, "loud", "rays", "stalk"],
  ["yarn", "proof", 4, "star", "dots", "loaf"],
  ["bowl", "offer", 3, "still", "checks", "sit"],
  ["box", "secret", 0, "loud", "moon", "stand"],
  ["laser", "proof", 2, "star", "stripes", "air"],
  ["yarn", "question", 5, "loud", "checks", "sit"],
  ["bowl", "secret", 1, "star", "moon", "loaf"],
  ["box", "offer", 4, "still", "rays", "angry"],
  ["laser", "offer", 0, "still", "dots", "sit"],
  ["yarn", "secret", 2, "loud", "moon", "stalk"],
  ["bowl", "question", 5, "star", "rays", "stand"],
  ["box", "proof", 3, "loud", "stripes", "air"],
];

/** The library's twelve toy ads (`LIB`), fixed specs. */
export const LIB: readonly AdSpec[] = LIB_ROWS.map(
  ([product, hook, pal, layout, bg, pose], i) =>
    adSpec({ seed: i * 77 + 5, product, hook, pal, layout, bg, pose }),
);

/** The ad the platforms section shows in three shapes (`LIB[10]`). */
export const HOMES_AD = 10;

export type FilterKey = "hook" | "layout" | "pose" | "product";
export type Filters = Partial<Record<FilterKey, string>>;

/** The nine chips, in prototype order (`opts`). */
export const FILTER_OPTS: ReadonlyArray<readonly [FilterKey, string]> = [
  ["hook", "question"],
  ["hook", "proof"],
  ["hook", "offer"],
  ["layout", "star"],
  ["layout", "loud"],
  ["pose", "loaf"],
  ["pose", "air"],
  ["product", "laser"],
  ["product", "box"],
];

/** One value per dimension; clicking the same chip again clears it. */
export function toggleFilter(fs: Filters, k: FilterKey, v: string): Filters {
  const next = { ...fs };
  if (next[k] === v) delete next[k];
  else next[k] = v;
  return next;
}

/** Which ads match every active filter (`apply`). */
export function matches(lib: readonly AdSpec[], fs: Filters): boolean[] {
  const active = Object.entries(fs) as Array<[FilterKey, string]>;
  return lib.map((s) => active.every(([k, v]) => s[k] === v));
}

/**
 * Clicking an ad: clear the filters and apply the first filterable
 * attribute of that ad ("more like this").
 */
export function moreLike(s: AdSpec): Filters {
  const k = (["hook", "layout", "pose", "product"] as const).find((key) =>
    FILTER_OPTS.some(([ok, ov]) => ok === key && ov === s[key]),
  );
  return k ? { [k]: s[k] } : {};
}

/** Attention left on day `d` of a fresh creative (`val0`). */
export function fatigue0(d: number): number {
  return Math.min(1, 0.35 + d * 0.16) * Math.exp(-Math.max(0, d - 7) * 0.085);
}

/** Attention on day `d` when a new creative was swapped in on `reset`. */
export function fatigue(d: number, reset: number): number {
  const k = d - reset;
  return k < 0 ? fatigue0(d) : fatigue0(k + 1);
}

/** The agent's verdict on day `d` (`[data-fat]`). */
export function fatigueState(
  d: number,
  reset: number,
): "fresh" | "past" | "tired" {
  const v = d < reset ? fatigue0(d) : fatigue(d, reset);
  const old = d - reset > 7;
  return v < 0.45 && old ? "tired" : old ? "past" : "fresh";
}

/** Bar colour for day `i` of the curve, `d` being the slider's day. */
export function fatigueBar(
  i: number,
  d: number,
  reset: number,
): { v: number; color: string } {
  const v = i < reset ? fatigue0(i) : fatigue(i, reset);
  const on = i <= d;
  const color = !on
    ? "#173232"
    : v < 0.45 && i - reset > 7
      ? "#ff7566"
      : i >= reset && reset
        ? "#25f4f4"
        : "#ffc061";
  return { v, color };
}

/** A before/after dot grid (`pSw`), as rectangles on a 200×80 canvas. */
export function dotGrid(
  total: number,
  before: number,
  after: number,
  on: boolean,
): Array<{ x: number; y: number; w: number; h: number; color: string }> {
  const big = total > 500;
  const cols = big ? 50 : 20;
  const s = big ? 4 : 10;
  const hot = on ? after : before;
  const out = [];
  for (let i = 0; i < (big ? total : hot); i++) {
    const color = big
      ? (i * 379) % total < hot
        ? on
          ? "#ffc061"
          : "#ff7566"
        : "#2f5a57"
      : on
        ? "#25f4f4"
        : "#ff7566";
    out.push({
      x: (i % cols) * s,
      y: ((i / cols) | 0) * (big ? 4 : 7),
      w: s - 1,
      h: big ? 3 : 5,
      color,
    });
  }
  return out;
}
