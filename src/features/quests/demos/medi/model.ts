/**
 * Medi AI's 48-hour sky (quests2.js `V.medi`): the hour sets the daylight,
 * where the sun or moon is on its arc, and which windows are lit. The
 * weekend starts at 09:00.
 */
import type { DemoContent } from "@/content/demo";

export const SKY_W = 240;
export const SKY_H = 90;
const NIGHT = [13, 28, 28] as const;
const DAY = [143, 240, 230] as const;

/** Clock hour for weekend hour `h` (it starts at nine). */
export const clockHour = (h: number) => (h + 9) % 24;

/** Daylight 0…1 at hour `h`. */
export const daylight = (h: number) =>
  Math.max(0, Math.sin(((clockHour(h) - 6) / 12) * Math.PI));

/** Sky colour at hour `h`, as `rgb(r,g,b)` (the prototype's `mix`). */
export function skyColour(h: number): string {
  const d = daylight(h);
  const k = NIGHT.map((v, i) => (v + ((DAY[i] ?? v) - v) * d) | 0);
  return `rgb(${k.join(",")})`;
}

/** The sun (or the moon) on its arc: centre and which one it is. */
export function bodyAt(h: number): { x: number; y: number; sun: boolean } {
  const a = ((clockHour(h) + 18) % 24) / 12;
  const u = a % 1;
  return { x: 20 + u * 200, y: 60 - Math.sin(u * Math.PI) * 46, sun: a < 1 };
}

/** Height of skyline building `i` (of 14). */
export const buildingHeight = (i: number) => 8 + ((i * 37) % 22);

/** Window `j` (of 3) of building `i` is lit at hour `h` (only at night). */
export const windowLit = (h: number, i: number, j: number) =>
  daylight(h) < 0.35 && (i * 5 + j * 3 + (h >> 2)) % 4 !== 0;

/** The caption for hour `h`: the last one that has started. */
export function captionAt(
  captions: DemoContent<"medi">["captions"],
  h: number,
): string {
  let out = captions[0]?.text ?? "";
  for (const c of captions) if (c.hour <= h) out = c.text;
  return out;
}

/** Paints the sky for hour `h` of `hours` (`pt()`). */
export function paintSky(
  c: CanvasRenderingContext2D,
  h: number,
  hours: number,
): void {
  c.fillStyle = skyColour(h);
  c.fillRect(0, 0, SKY_W, SKY_H);
  const b = bodyAt(h);
  c.fillStyle = b.sun ? "#ffc061" : "#e8f6f3";
  c.fillRect((b.x - 7) | 0, (b.y - 5) | 0, 14, 10);
  c.fillRect((b.x - 5) | 0, (b.y - 7) | 0, 10, 14);
  c.fillStyle = "#0a1717";
  c.fillRect(0, 66, SKY_W, 24);
  for (let i = 0; i < 14; i++) {
    const bh = buildingHeight(i);
    c.fillRect(i * 18, 66 - bh, 15, bh);
    for (let j = 0; j < 3; j++)
      if (windowLit(h, i, j)) {
        c.fillStyle = "#ffc061";
        c.fillRect(i * 18 + 3 + j * 4, 66 - bh + 4, 2, 3);
        c.fillStyle = "#0a1717";
      }
  }
  c.fillStyle = "#2f5a57";
  c.fillRect(0, 82, SKY_W, 3);
  c.fillStyle = "#25f4f4";
  c.fillRect(0, 82, h * (SKY_W / hours), 3);
}
