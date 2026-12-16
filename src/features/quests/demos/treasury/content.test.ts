import { describe, expect, it } from "vitest";
import { treasuryDemoSchema } from "@/content/demos/treasury";
import { treasury } from "../../../../../scripts/prototype/added/treasury";
import { capRun, ledgerView, phantoms } from "./model";

describe("treasury demo content", () => {
  for (const lang of ["en", "tr"] as const) {
    const c = treasury[lang].demoContent;

    it(`parses (${lang})`, () => {
      expect(() => treasuryDemoSchema.parse(c)).not.toThrow();
    });

    it(`starts with a toy 10% gap that closes to nothing (${lang})`, () => {
      const lines = c.ledger.lines;
      const v = ledgerView(lines, new Set());
      expect(v.gapCents / v.invoiceCents).toBeCloseTo(0.1, 10);
      expect(ledgerView(lines, phantoms(lines)).gapCents).toBe(0);
    });

    it(`spikes into the alarm and stops at the cap (${lang})`, () => {
      const run = capRun(c.cap);
      expect(run.some((s) => s.alarm && !s.killed)).toBe(true);
      expect(run.at(-1)?.spentCents).toBeLessThanOrEqual(c.cap.capCents);
    });
  }

  it("uses the same toy numbers in both languages", () => {
    const nums = (lang: "en" | "tr") => {
      const { ledger, cap } = treasury[lang].demoContent;
      return {
        lines: ledger.lines.map((l) => [l.job, l.model, l.cents]),
        cap: [cap.baseCents, cap.capCents, cap.callCents, cap.alarmCents],
      };
    };
    expect(nums("tr")).toEqual(nums("en"));
  });
});
