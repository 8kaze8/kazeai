import { describe, expect, it } from "vitest";
import { guildDemoSchema } from "@/content/demos/guild";
import { guild } from "../../../../../scripts/prototype/added/guild";

describe("guild demo content", () => {
  it.each(["en", "tr"] as const)("parses in %s", (lang) => {
    expect(() => guildDemoSchema.parse(guild[lang].demoContent)).not.toThrow();
  });

  it("keeps the real split: filtered + human = total", () => {
    const { apps } = guild.en.demoContent;
    expect(apps.filteredCount + apps.humanCount).toBe(apps.total);
    expect(guild.tr.demoContent.apps.total).toBe(apps.total);
  });
});
