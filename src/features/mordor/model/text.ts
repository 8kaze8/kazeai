/**
 * The Mordor road for places that only have letters (mordor.js
 * `KOS.mordor.quip/text/plain/html`).
 */

import { formatPercent } from "@/lib/format";

export type Quips = ReadonlyArray<readonly [number, string]>;

/** Prototype quips (P-MDR-14). Real copy comes from the data layer. */
export const PROTOTYPE_QUIPS: Quips = [
  [0, "Leaving the Shire. Forgot nothing, probably."],
  [0.16, "Second breakfast. Build cache is warm."],
  [0.36, "Avoiding the mines. Entering the mines."],
  [0.56, "One does not simply ship to prod."],
  [0.82, "99%. It has been 99% for a while."],
  [1, "Delivered. The ring is in, the build is green."],
];

/** The last quip whose threshold is <= p. */
export function mordorQuip(p: number, quips: Quips = PROTOTYPE_QUIPS): string {
  let out = quips[0]?.[1] ?? "";
  for (const [at, q] of quips) if (p >= at) out = q;
  return out;
}

export interface MordorText {
  on: string;
  off: string;
  pct: string;
}

/** `‣` done, `·` to go, n cells. */
export function mordorText(p: number, n = 18, locale = "en"): MordorText {
  const k = Math.round(Math.max(0, Math.min(1, p)) * n);
  return {
    on: "‣".repeat(k),
    off: "·".repeat(n - k),
    pct: formatPercent(p * 100, locale),
  };
}

/** `[🧙‣‣‣···🌋] NN%` */
export function mordorPlain(p: number, n?: number, locale?: string): string {
  const t = mordorText(p, n, locale);
  return `[🧙${t.on}${t.off}🌋] ${t.pct}`;
}

/** Parts for the coloured terminal variant (`KOS.mordor.html`): render
 *  `on` cyan, `off` dim, the volcano `hot` (coral glow) at 100%, and the
 *  percentage padded to 4 characters. */
export function mordorParts(p: number, n?: number, locale?: string) {
  const t = mordorText(p, n, locale);
  return { ...t, hot: p >= 1, pctPadded: t.pct.padStart(4) };
}
