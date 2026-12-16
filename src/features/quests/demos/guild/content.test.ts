import { describe, expect, it } from "vitest";
import { guildDemoSchema } from "@/content/demos/guild";
import { guild } from "../../../../../scripts/prototype/added/guild";

describe("guild demo content", () => {
  it.each(["en", "tr"] as const)("parses in %s", (lang) => {
    expect(() => guildDemoSchema.parse(guild[lang].demoContent)).not.toThrow();
  });

  it("uses the same toy odds and node count in both languages", () => {
    const { en, tr } = { en: guild.en.demoContent, tr: guild.tr.demoContent };
    expect(tr.apps.toyFilterPct).toBe(en.apps.toyFilterPct);
    expect(tr.leave.nodeCount).toBe(en.leave.nodeCount);
  });
});
