import { describe, expect, it } from "vitest";
import { formatDecimal, formatPercent } from "./format";

describe("locale number formats (A-10)", () => {
  it("decimals use the locale's separator", () => {
    expect(formatDecimal(3, "en")).toBe("3.0");
    expect(formatDecimal(3, "tr")).toBe("3,0");
    expect(formatDecimal(11.64, "tr")).toBe("11,6");
    expect(formatDecimal(1234.5, "tr")).toBe("1234,5");
  });
  it("percent signs go where the locale puts them", () => {
    expect(formatPercent(50, "en")).toBe("50%");
    expect(formatPercent(50, "tr")).toBe("%50");
    expect(formatPercent(0, "tr")).toBe("%0");
    expect(formatPercent(100, "en")).toBe("100%");
  });
});
