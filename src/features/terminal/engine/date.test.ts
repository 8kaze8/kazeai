import { describe, expect, it } from "vitest";
import { dateLine } from "./terminal";

describe("date", () => {
  const d = new Date(2026, 11, 16, 14, 3, 5);
  it("English keeps the Unix order", () => {
    expect(dateLine("en", d)).toBe("Wed Dec 16 2026 14:03:05");
  });
  it("Turkish reads weekday, day, month", () => {
    expect(dateLine("tr", d)).toBe("Çar 16 Ara 2026 14:03:05");
  });
});
