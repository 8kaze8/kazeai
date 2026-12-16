import { describe, expect, it } from "vitest";
import { nightDemoSchema } from "@/content/demos/night";
import { night } from "../../../../../scripts/prototype/added/night";

describe("Night Watch demo content", () => {
  it.each(["en", "tr"] as const)("%s parses", (lang) => {
    expect(() => nightDemoSchema.parse(night[lang].demoContent)).not.toThrow();
  });

  it("keeps the same number of signatures in both languages", () => {
    expect(night.tr.demoContent.triage.signatures).toHaveLength(
      night.en.demoContent.triage.signatures.length,
    );
  });
});
