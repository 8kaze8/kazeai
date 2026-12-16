import { describe, expect, it } from "vitest";
import {
  bodyAt,
  buildingHeight,
  captionAt,
  daylight,
  skyColour,
  windowLit,
} from "./model";

const CAPS = [
  { hour: 0, text: "Hour 0." },
  { hour: 6, text: "Six." },
  { hour: 28, text: "Pivot." },
  { hour: 48, text: "Hour 48." },
];

describe("Medi AI sky (P-QME-02/03)", () => {
  it("starts at nine in the morning, daylight from the same sine", () => {
    expect(daylight(0)).toBeCloseTo(Math.sin((3 / 12) * Math.PI));
    expect(daylight(3)).toBeCloseTo(1); // noon
    expect(daylight(15)).toBe(0); // midnight
  });
  it("mixes night into day like the prototype (truncated channels)", () => {
    expect(skyColour(3)).toBe("rgb(143,240,230)");
    expect(skyColour(15)).toBe("rgb(13,28,28)");
    const d = Math.sin((3 / 12) * Math.PI);
    expect(skyColour(0)).toBe(
      `rgb(${[13 + 130 * d, 28 + 212 * d, 28 + 202 * d].map((v) => v | 0).join(",")})`,
    );
  });
  it("puts the sun up by day and the moon up by night", () => {
    expect(bodyAt(3).sun).toBe(true);
    expect(bodyAt(3).x).toBeCloseTo(120);
    expect(bodyAt(3).y).toBeCloseTo(14);
    expect(bodyAt(15).sun).toBe(false);
  });
  it("lights windows only at night", () => {
    expect(windowLit(3, 1, 0)).toBe(false);
    expect(windowLit(15, 1, 0)).toBe((5 + 0 + (15 >> 2)) % 4 !== 0);
    expect(buildingHeight(1)).toBe(8 + 15);
  });
  it("captions the last milestone reached", () => {
    expect(captionAt(CAPS, 0)).toBe("Hour 0.");
    expect(captionAt(CAPS, 27)).toBe("Six.");
    expect(captionAt(CAPS, 28)).toBe("Pivot.");
    expect(captionAt(CAPS, 48)).toBe("Hour 48.");
  });
});
