import { describe, expect, it } from "vitest";
import { babelDemoSchema } from "@/content/demos/babel";
import { babel } from "../../../../../scripts/prototype/added/babel";
import { PIX } from "@/features/os/ui/pixels";

const PIXEL = PIX.babel;

describe("Babel Gate demo content", () => {
  it("parses in both languages", () => {
    expect(() => babelDemoSchema.parse(babel.en.demoContent)).not.toThrow();
    expect(() => babelDemoSchema.parse(babel.tr.demoContent)).not.toThrow();
  });
  it("ships the same translations in both languages", () => {
    const strip = (c: typeof babel.en.demoContent) =>
      c.languages.map(({ code, headline, cta, rtl }) => ({
        code,
        headline,
        cta,
        rtl,
      }));
    expect(strip(babel.tr.demoContent)).toEqual(strip(babel.en.demoContent));
  });
  it("marks Arabic, and only Arabic, right-to-left", () => {
    for (const l of babel.en.demoContent.languages)
      expect(l.rtl).toBe(l.code === "ar");
  });
  it("keeps the real medians", () => {
    for (const c of [babel.en.demoContent, babel.tr.demoContent]) {
      expect(c.timing.imageMinutes).toBe(2);
      expect(c.timing.videoMinutes).toBe(49);
    }
  });
  it("has a 12×12 room icon", () => {
    expect(PIXEL).toHaveLength(12);
    for (const r of PIXEL) expect(r).toMatch(/^[#+.]{12}$/);
  });
});
