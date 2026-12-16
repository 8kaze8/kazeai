import { describe, expect, it } from "vitest";
import { scryingDemoSchema } from "@/content/demos/scrying";
import { scrying } from "../../../../../scripts/prototype/added/scrying";

describe("Scrying Pool demo copy", () => {
  it.each(["en", "tr"] as const)("parses in %s", (lang) => {
    expect(() =>
      scryingDemoSchema.parse(scrying[lang].demoContent),
    ).not.toThrow();
  });

  it("shows only the quest's real totals", () => {
    for (const lang of ["en", "tr"] as const) {
      const c = scryingDemoSchema.parse(scrying[lang].demoContent);
      expect([c.rivals, c.adsCollected, c.scans]).toEqual([325, 108838, 172]);
    }
  });

  it("names no real brand: every toy ad is Brand/Marka + a letter", () => {
    for (const lang of ["en", "tr"] as const) {
      const c = scryingDemoSchema.parse(scrying[lang].demoContent);
      for (const ad of c.ads) expect(ad.brand).toMatch(/^(Brand|Marka) [A-Z]$/);
    }
  });
});
