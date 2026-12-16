/**
 * The Summoning Circle's geometry (quests2.js `V.mcp`): five servers on a
 * circle of radius 142 around the chat in a 400 × 400 view box.
 */

export const CENTER = 200;
export const RADIUS = 142;

/** Server i's position (`pt(i)`): the first one at the top, clockwise. */
export function serverPoint(i: number): [number, number] {
  const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
  return [CENTER + Math.cos(a) * RADIUS, CENTER + Math.sin(a) * RADIUS];
}

/** The pentagram through the five points, in star order 0, 2, 4, 1, 3. */
export function starPath(): string {
  return `M${[0, 2, 4, 1, 3].map((i) => serverPoint(i).join(" ")).join("L")}Z`;
}

/** The amber link from the chat to server i. */
export const linkPath = (i: number) =>
  `M${CENTER} ${CENTER}L${serverPoint(i).join(" ")}`;

/** Mordor progress before each call of "Make a whole ad" (k / 5). */
export const wholeSteps = (order: readonly number[]) =>
  order.map((server, k) => ({ server, progress: (k + 1) / order.length }));
