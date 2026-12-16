import { describe, expect, it } from "vitest";
import { scryingDemoSchema } from "@/content/demos/scrying";
import { scrying } from "../../../../../scripts/prototype/added/scrying";

describe("Scrying Pool demo copy", () => {
  it.each(["en", "tr"] as const)("parses in %s", (lang) => {
    expect(() =>
      scryingDemoSchema.parse(scrying[lang].demoContent),
    ).not.toThrow();
  });

  it("states the real scale in words, never as a count", () => {
    for (const lang of ["en", "tr"] as const) {
      const c = scryingDemoSchema.parse(scrying[lang].demoContent);
      expect(c.counter).not.toMatch(/\d/);
    }
  });

  it("names no real brand: every toy ad is Brand/Marka + a letter", () => {
    for (const lang of ["en", "tr"] as const) {
      const c = scryingDemoSchema.parse(scrying[lang].demoContent);
      for (const ad of c.ads) expect(ad.brand).toMatch(/^(Brand|Marka) [A-Z]$/);
    }
  });
});
