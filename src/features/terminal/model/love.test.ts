import { describe, expect, it } from "vitest";
import { daysTogether, localDate, uptimeText } from "./love";

const D = "2026-11-07";

describe("daysTogether (P-LOVE-07, P-DEC-08)", () => {
  it("is 0 on the day and before it, never negative", () => {
    expect(daysTogether(D, new Date(2026, 10, 7, 0, 0))).toBe(0);
    expect(daysTogether(D, new Date(2026, 10, 7, 23, 59))).toBe(0);
    expect(daysTogether(D, new Date(2026, 9, 1))).toBe(0);
  });
  it("counts whole days between local midnights", () => {
    expect(daysTogether(D, new Date(2026, 10, 8, 0, 0, 1))).toBe(1);
    expect(daysTogether(D, new Date(2026, 11, 16, 12))).toBe(39);
    expect(daysTogether(D, new Date(2027, 10, 7))).toBe(365);
    expect(daysTogether(D, new Date(2028, 10, 7))).toBe(731); // 2028 is leap
  });
  it("ticks over at midnight, not 24 h after the wedding time", () => {
    const before = new Date(2026, 10, 9, 23, 59, 59);
    const after = new Date(2026, 10, 10, 0, 0, 0);
    expect(daysTogether(D, after) - daysTogether(D, before)).toBe(1);
  });
  it("parses the date as local time", () => {
    const d = localDate(D);
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([
      2026, 10, 7, 0,
    ]);
  });
});

describe("uptimeText", () => {
  const copy = {
    one: "uptime: {n} day together",
    other: "uptime: {n} days together",
  };
  it("uses the singular for exactly one day", () => {
    expect(uptimeText(0, copy)).toBe("uptime: 0 days together");
    expect(uptimeText(1, copy)).toBe("uptime: 1 day together");
    expect(uptimeText(39, copy)).toBe("uptime: 39 days together");
  });
});
