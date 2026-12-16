import { describe, expect, it } from "vitest";
import { catapultDemoSchema } from "@/content/demos/catapult";
import { catapult } from "../../../../../scripts/prototype/added/catapult";

describe("The Catapult demo copy", () => {
  it.each(["en", "tr"] as const)("parses in %s", (lang) => {
    expect(() =>
      catapultDemoSchema.parse(catapult[lang].demoContent),
    ).not.toThrow();
  });
});
