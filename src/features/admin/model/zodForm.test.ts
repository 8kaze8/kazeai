import { describe as group, expect, it } from "vitest";
import { z } from "zod";
import { BLOCK_KEYS, blockSchemas } from "@/content/blocks";
import { template, text } from "@/content/common";
import { DEMO_KEYS, demoContentSchemas } from "@/content/demo";
import blocks from "../../../../supabase/seed/blocks.json";
import { defaultValue, describe, humanize, walk } from "./zodForm";

group("describe", () => {
  it("reads string bounds and custom-rule hints", () => {
    const node = describe(template("n", "total"));
    expect(node).toMatchObject({
      kind: "string",
      bounds: { min: 1, max: 2000 },
      multiline: true,
    });
    if (node.kind !== "string") throw new Error("not a string");
    expect(node.hints.join(" ")).toContain("{n}, {total}");
    expect(describe(text(40))).toMatchObject({ multiline: false });
  });

  it("reads number bounds", () => {
    expect(describe(z.number().int().min(3).max(12))).toEqual({
      kind: "number",
      int: true,
      min: 3,
      max: 12,
    });
    expect(describe(z.number().positive())).toMatchObject({ above: 0 });
    expect(describe(z.number().gt(0).max(1))).toMatchObject({
      int: false,
      above: 0,
      max: 1,
    });
  });

  it("reads arrays, unions and records", () => {
    expect(describe(z.array(text()).length(3))).toMatchObject({
      kind: "array",
      bounds: { length: 3 },
    });
    const union = describe(
      z.discriminatedUnion("kind", [
        z.strictObject({ kind: z.literal("dots"), total: z.number() }),
        z.strictObject({ kind: z.literal("bar"), s: z.number() }),
      ]),
    );
    expect(union).toMatchObject({ kind: "union", discriminator: "kind" });
    if (union.kind !== "union") throw new Error("not a union");
    expect(union.options.map((o) => o.value)).toEqual(["dots", "bar"]);
    const rec = describe(z.record(z.enum(["a", "b"]), z.string()));
    expect(rec).toMatchObject({ kind: "record", keys: ["a", "b"] });
  });

  it("supports every node of every block and demo schema", () => {
    const schemas: [string, z.ZodType][] = [
      ...BLOCK_KEYS.map((k): [string, z.ZodType] => [k, blockSchemas[k]]),
      ...DEMO_KEYS.map((k): [string, z.ZodType] => [
        `demo:${k}`,
        demoContentSchemas[k],
      ]),
    ];
    const unsupported: string[] = [];
    for (const [name, schema] of schemas) {
      walk(schema, (node, path) => {
        if (node.kind === "unsupported") {
          unsupported.push(`${name}:${path} (${node.type})`);
        }
      });
    }
    expect(unsupported).toEqual([]);
  });
});

group("defaultValue", () => {
  it("builds the shape of every block, so only text needs filling", () => {
    for (const key of BLOCK_KEYS) {
      const value = defaultValue(blockSchemas[key]);
      const r = blockSchemas[key].safeParse(value);
      // Every failure must be a value problem, never a shape problem.
      const shape = (r.error?.issues ?? []).filter(
        (i) =>
          i.code === "invalid_type" ||
          i.code === "unrecognized_keys" ||
          i.code === "invalid_union",
      );
      expect(shape, key).toEqual([]);
    }
  });

  it("starts arrays at their minimum length", () => {
    expect(defaultValue(z.array(z.string()).min(2))).toEqual(["", ""]);
    expect(defaultValue(z.array(z.number()).length(3))).toEqual([0, 0, 0]);
    expect(
      defaultValue(z.strictObject({ a: z.string().optional(), b: z.null() })),
    ).toEqual({ b: null });
  });

  it("the seeded blocks parse (the editor's starting point)", () => {
    for (const [key, byLocale] of Object.entries(blocks)) {
      for (const data of Object.values(byLocale)) {
        expect(
          blockSchemas[key as keyof typeof blockSchemas].safeParse(data)
            .success,
        ).toBe(true);
      }
    }
  });
});

group("humanize", () => {
  it("turns keys into labels", () => {
    expect(humanize("briefProduct")).toBe("Brief product");
    expect(humanize("terminal.catLines")).toBe("Cat lines");
    expect(humanize("feed alba")).toBe("Feed alba");
  });
});
