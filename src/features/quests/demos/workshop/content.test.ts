import { describe, expect, it } from "vitest";
import { workshopDemoSchema } from "@/content/demos/workshop";
import { workshop } from "../../../../../scripts/prototype/added/workshop";

describe("Artificer's Workshop demo copy", () => {
  it.each(["en", "tr"] as const)("parses in %s", (lang) => {
    const r = workshopDemoSchema.safeParse(workshop[lang].demoContent);
    expect(r.success, r.error?.message).toBe(true);
  });

  it("keeps the commands identical across languages", () => {
    const cmds = (lang: "en" | "tr") =>
      workshop[lang].demoContent.steps.map((s) => s.command);
    expect(cmds("tr")).toEqual(cmds("en"));
  });
});
