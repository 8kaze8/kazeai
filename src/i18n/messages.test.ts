import { describe, expect, it } from "vitest";
import en from "@messages/en.json";
import tr from "@messages/tr.json";
import { LOCALE_CODES } from "./locales";

/** Flattens nested message objects into sorted dot-paths. */
function keys(obj: object, prefix = ""): string[] {
  return Object.entries(obj)
    .flatMap(([k, v]) =>
      typeof v === "object" && v !== null
        ? keys(v as object, `${prefix}${k}.`)
        : [`${prefix}${k}`],
    )
    .sort();
}

describe("messages", () => {
  it("has a catalogue for every locale", () => {
    expect(LOCALE_CODES.sort()).toEqual(["en", "tr"]);
  });

  it("tr has exactly the same keys as en", () => {
    expect(keys(tr)).toEqual(keys(en));
  });

  it("has no empty strings", () => {
    for (const catalogue of [en, tr]) {
      const flat = JSON.stringify(catalogue);
      expect(flat).not.toMatch(/:""/);
    }
  });
});
