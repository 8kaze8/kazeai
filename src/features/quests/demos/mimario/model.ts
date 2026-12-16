/**
 * Mimario's shelf (quests2.js `V.mimario`): pages drawn as thumbnails in
 * rows of ten, scanned one by one; matching pages turn amber and the one
 * that applies turns green.
 */

export const COLS = 10;
export const PAGE_W = 34;
export const PAGE_H = 36;
export const PITCH = 41;
/** Canvas width (the prototype's 420 × 170 for forty pages). */
export const BOOK_W = 420;
export const bookHeight = (pages: number) =>
  6 + Math.ceil(pages / COLS) * PITCH;

/** Top-left of page `i` (0-based). */
export function pageAt(i: number): { x: number; y: number } {
  return { x: 6 + (i % COLS) * PITCH, y: 5 + ((i / COLS) | 0) * PITCH };
}

/** Width of text line `l` on page `i` (the fake writing). */
export const lineWidth = (i: number, l: number) => 12 + ((i * 13 + l * 7) % 15);

export type PageLook = "plain" | "scan" | "hit" | "pick";

/** How page `i` looks while page `scan` is read, with `hits` found so far
 *  and `pick` the page that applies (all 0-based, −1 = none). */
export function pageLook(
  i: number,
  scan: number,
  hits: readonly number[],
  pick: number,
): PageLook {
  if (i === pick) return "pick";
  if (hits.includes(i)) return "hit";
  if (i === scan) return "scan";
  return "plain";
}

export const PAGE_FILL: Record<PageLook, string> = {
  pick: "#7ee6a1",
  hit: "#ffc061",
  scan: "#e8f6f3",
  plain: "#1c3838",
};
export const INK: Record<PageLook, string> = {
  pick: "#0a1717",
  hit: "#0a1717",
  scan: "#0a1717",
  plain: "#3c6b66",
};

/** One frame of the search: scanning page `scan`, these hits found. */
export interface ScanFrame {
  scan: number;
  found: number[];
}

/** Every frame of a search through `pages` pages for 0-based `hits`. */
export function scanFrames(pages: number, hits: readonly number[]) {
  const out: ScanFrame[] = [];
  const found: number[] = [];
  for (let i = 0; i < pages; i++) {
    if (hits.includes(i)) found.push(i);
    out.push({ scan: i, found: [...found] });
  }
  return out;
}
