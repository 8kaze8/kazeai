/**
 * The Babel Gate's pure logic: which languages go through (the source
 * always does), what the status line says, and the scaled median clock.
 */
import { fill } from "@/content/fill";
import type { DemoContent } from "@/content/demo";

type Content = DemoContent<"babel">;
export type Language = Content["languages"][number];
export type Phase = "idle" | "running" | "out";

/** The toy ad's art: a cat over an open book (`#` solid, `+` 45 %). */
export const AD_ART = [
  "..#......#..",
  "..##....##..",
  "..########..",
  ".##########.",
  ".##.####.##.",
  ".##########.",
  ".####..####.",
  "..########..",
  "############",
  "#++++##++++#",
  "#++++##++++#",
  "############",
] as const;

/** Every language starts picked. */
export function allCodes(languages: readonly Language[]): string[] {
  return languages.map((l) => l.code);
}

/**
 * Flips one language in or out, keeping content order. The first language
 * is the source ad's and never leaves.
 */
export function toggle(
  languages: readonly Language[],
  picked: readonly string[],
  code: string,
): string[] {
  if (languages[0]?.code === code) return [...picked];
  const on = picked.includes(code);
  return languages
    .map((l) => l.code)
    .filter((c) => (c === code ? !on : picked.includes(c)));
}

/** The versions a run produces, source first, in content order. */
export function runOrder(
  languages: readonly Language[],
  picked: readonly string[],
): Language[] {
  return languages.filter((l, i) => i === 0 || picked.includes(l.code));
}

/** The status line for the gate. */
export function statusLine(
  s: Content["status"],
  phase: Phase,
  total: number,
  approved: number,
): string {
  const n = String(total);
  if (phase === "idle") return s.idle;
  if (phase === "running") return fill(s.running, { n });
  if (approved >= total) return fill(s.done, { n });
  return fill(s.review, { a: String(approved), n });
}

export interface ClockRow {
  /** Whole median minutes shown so far. */
  m: number;
  /** Bar fill, 0…1, on the video's scale. */
  p: number;
}

/** Both rows `elapsed` median minutes into the clock. */
export function clockAt(
  t: Content["timing"],
  elapsed: number,
): { image: ClockRow; video: ClockRow } {
  const row = (target: number): ClockRow => {
    const m = Math.max(0, Math.min(elapsed, target));
    return {
      m: m >= target ? target : Math.floor(m),
      p: m / t.videoMinutes,
    };
  };
  return { image: row(t.imageMinutes), video: row(t.videoMinutes) };
}

/** Real milliseconds the scaled clock takes to reach the video median. */
export function clockMs(t: Content["timing"]): number {
  return t.videoMinutes * t.secondsPerMinute * 1000;
}
