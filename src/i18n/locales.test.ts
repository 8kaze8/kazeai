import { describe, expect, it } from "vitest";
import { isLocale } from "./locales";

describe("isLocale", () => {
  it("accepts configured locales", () => {
    expect(isLocale("en")).toBe(true);
    expect(isLocale("tr")).toBe(true);
  });
  it("rejects prototype keys and junk", () => {
    for (const v of [
      "toString",
      "constructor",
      "__proto__",
      "",
      "EN",
      1,
      null,
    ]) {
      expect(isLocale(v)).toBe(false);
    }
  });
});
