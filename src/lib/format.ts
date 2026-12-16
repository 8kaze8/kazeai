/**
 * Numbers that code generates (timers, ratios, percentages) in the page's
 * language: "3.0" / "3,0", "50%" / "%50" (A-10). Copy written by hand in the
 * data layer is already localized; this is for the numbers made at runtime.
 */
const formats = new Map<string, Intl.NumberFormat>();

function format(locale: string, opts: Intl.NumberFormatOptions) {
  const key = `${locale}|${JSON.stringify(opts)}`;
  let f = formats.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, opts);
    formats.set(key, f);
  }
  return f;
}

/** A number with exactly `digits` decimals: `3.0` (en), `3,0` (tr). */
export function formatDecimal(n: number, locale: string, digits = 1): string {
  return format(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: false,
  }).format(n);
}

/** A whole percentage, `pct` in 0…100: `50%` (en), `%50` (tr). */
export function formatPercent(pct: number, locale: string): string {
  return format(locale, { style: "percent", maximumFractionDigits: 0 }).format(
    Math.round(pct) / 100,
  );
}
