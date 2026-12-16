/**
 * The love drawing's counter (love.js `KOS.daysTogether`): whole days since
 * the wedding date, counted between local midnights, never negative.
 */

/** "2026-11-07" → local midnight of that day. */
export function localDate(iso: string): Date {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function daysTogether(since: string, now: Date = new Date()): number {
  const d0 = localDate(since);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // Rounded: a DST change makes one day 23 or 25 hours long.
  return Math.max(0, Math.round((today.getTime() - d0.getTime()) / 864e5));
}

/** "uptime: 1 day together" / "uptime: N days together". */
export function uptimeText(
  n: number,
  copy: { one: string; other: string },
): string {
  return (n === 1 ? copy.one : copy.other).replace(/\{n\}/g, String(n));
}
