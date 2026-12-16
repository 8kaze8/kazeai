import { describe, expect, it } from "vitest";
import { hms, initialTimers, timersAt } from "./model";

const T = {
  left: "{time} left",
  seconds: "{s} s",
  done: "answered",
  beforeSeconds: 43200,
  afterSeconds: 3,
};

describe("LeanBot timers (P-QL-02)", () => {
  it("formats HH:MM:SS", () => {
    expect(hms(43200)).toBe("12:00:00");
    expect(hms(43199)).toBe("11:59:59");
    expect(hms(61)).toBe("00:01:01");
    expect(hms(-5)).toBe("00:00:00");
  });
  it("starts at 12:00:00 and 3.0 s", () => {
    expect(initialTimers(T)).toEqual({
      left: "12:00:00",
      right: "3.0 s",
      answered: false,
    });
  });
  it("uses the page's decimal separator (A-10)", () => {
    expect(initialTimers({ ...T, seconds: "{s} sn" }, "tr").right).toBe(
      "3,0 sn",
    );
    expect(timersAt({ ...T, seconds: "{s} sn" }, 1.25, "tr").right).toBe(
      "1,8 sn",
    );
  });
  it("counts down both sides at true speed", () => {
    expect(timersAt(T, 0)).toEqual({
      left: "12:00:00 left",
      right: "3.0 s",
      answered: false,
    });
    expect(timersAt(T, 1.25)).toEqual({
      left: "11:59:59 left",
      right: "1.8 s",
      answered: false,
    });
  });
  it("answers at 3 s, the left keeps waiting", () => {
    expect(timersAt(T, 3)).toEqual({
      left: "11:59:57 left",
      right: "answered",
      answered: true,
    });
  });
});
