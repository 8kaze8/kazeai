import type { z } from "zod";

/*
 * Reads a zod schema as a form description. The admin's schema-driven
 * editors (content blocks, quest demo copy) render one field per node, so
 * the zod schemas in src/content stay the only definition of a shape.
 *
 * Supported: objects (strict or not), arrays, tuples, strings, numbers,
 * booleans, enums, literals, discriminated unions, records with enum keys,
 * and optional / nullable wrappers around any of them. Anything else is
 * reported as `unsupported` so the UI can say so instead of guessing.
 */

export type Bounds = { min?: number; max?: number; length?: number };

export type FormNode =
  | { kind: "string"; bounds: Bounds; hints: string[]; multiline: boolean }
  | {
      kind: "number";
      int: boolean;
      min?: number;
      max?: number;
      /** Exclusive lower bound (`gt`). */
      above?: number;
    }
  | { kind: "boolean" }
  | { kind: "enum"; options: string[] }
  | { kind: "literal"; value: string | number | boolean | null }
  | { kind: "object"; fields: { name: string; schema: z.ZodType }[] }
  | { kind: "array"; element: z.ZodType; bounds: Bounds }
  | { kind: "tuple"; items: z.ZodType[] }
  | {
      kind: "union";
      discriminator: string;
      options: { value: string; schema: z.ZodType }[];
    }
  | { kind: "record"; keys: string[]; value: z.ZodType }
  | { kind: "nullable"; inner: z.ZodType }
  | { kind: "optional"; inner: z.ZodType }
  | { kind: "unsupported"; type: string };

type CheckDef = {
  check?: string;
  minimum?: number | bigint | Date;
  maximum?: number | bigint | Date;
  length?: number;
  value?: number | bigint | Date;
  inclusive?: boolean;
  format?: string;
};

/** The internal definitions of a schema's checks (zod 4 `def.checks`). */
function checkDefs(schema: z.ZodType): CheckDef[] {
  const checks = (schema.def as { checks?: unknown[] }).checks ?? [];
  return checks.flatMap((c) => {
    const def = (c as { _zod?: { def?: CheckDef } })._zod?.def;
    return def ? [def] : [];
  });
}

const num = (v: unknown): number | undefined =>
  typeof v === "number" ? v : typeof v === "bigint" ? Number(v) : undefined;

function lengthBounds(schema: z.ZodType): Bounds {
  const b: Bounds = {};
  for (const c of checkDefs(schema)) {
    if (c.check === "min_length") b.min = num(c.minimum);
    if (c.check === "max_length") b.max = num(c.maximum);
    if (c.check === "length_equals") b.length = num(c.length);
  }
  return b;
}

/**
 * Messages of a string schema's custom rules ("must contain {n}", "no
 * leading or trailing whitespace"), found by validating a probe value.
 * Shown as help text under the field.
 */
function stringHints(schema: z.ZodType): string[] {
  const probe = schema.safeParse("\u0001");
  const messages = (probe.error?.issues ?? [])
    .filter((i) => i.code === "custom")
    .map((i) => i.message);
  return [...new Set(messages)];
}

export function describe(schema: z.ZodType): FormNode {
  const def = schema.def as { type: string } & Record<string, unknown>;
  switch (def.type) {
    case "string": {
      const bounds = lengthBounds(schema);
      return {
        kind: "string",
        bounds,
        hints: stringHints(schema),
        multiline: (bounds.max ?? 2000) > 120,
      };
    }
    case "number": {
      const node: Extract<FormNode, { kind: "number" }> = {
        kind: "number",
        int: false,
      };
      for (const c of checkDefs(schema)) {
        if (c.check === "number_format" && /int/.test(c.format ?? "")) {
          node.int = true;
        }
        if (c.check === "greater_than") {
          if (c.inclusive) node.min = num(c.value);
          else node.above = num(c.value);
        }
        if (c.check === "less_than") node.max = num(c.value);
      }
      return node;
    }
    case "boolean":
      return { kind: "boolean" };
    case "enum":
      return {
        kind: "enum",
        options: (schema as z.ZodEnum).options.map(String),
      };
    case "literal": {
      const values = (def.values as unknown[]) ?? [];
      const value = values[0];
      return {
        kind: "literal",
        value:
          typeof value === "string" ||
          typeof value === "number" ||
          typeof value === "boolean" ||
          value === null
            ? value
            : null,
      };
    }
    case "object": {
      const shape = (schema as z.ZodObject).shape as Record<string, z.ZodType>;
      return {
        kind: "object",
        fields: Object.entries(shape).map(([name, s]) => ({ name, schema: s })),
      };
    }
    case "array":
      return {
        kind: "array",
        element: (schema as z.ZodArray<z.ZodType>).element,
        bounds: lengthBounds(schema),
      };
    case "tuple":
      return { kind: "tuple", items: [...(def.items as z.ZodType[])] };
    case "union": {
      const discriminator = def.discriminator;
      const options = def.options as z.ZodType[];
      if (typeof discriminator !== "string") {
        return { kind: "unsupported", type: "union" };
      }
      const out: { value: string; schema: z.ZodType }[] = [];
      for (const option of options) {
        const d = describe(option);
        const field =
          d.kind === "object"
            ? d.fields.find((f) => f.name === discriminator)
            : undefined;
        const lit = field ? describe(field.schema) : undefined;
        if (lit?.kind !== "literal" || typeof lit.value !== "string") {
          return { kind: "unsupported", type: "union" };
        }
        out.push({ value: lit.value, schema: option });
      }
      return { kind: "union", discriminator, options: out };
    }
    case "record": {
      const keyNode = describe(def.keyType as z.ZodType);
      if (keyNode.kind !== "enum") {
        return { kind: "unsupported", type: "record" };
      }
      return {
        kind: "record",
        keys: keyNode.options,
        value: def.valueType as z.ZodType,
      };
    }
    case "nullable":
      return { kind: "nullable", inner: def.innerType as z.ZodType };
    case "optional":
      return { kind: "optional", inner: def.innerType as z.ZodType };
    default:
      return { kind: "unsupported", type: def.type };
  }
}

/** Is the value of this schema shown as a whole row (vs. a nested group)? */
export function isScalar(schema: z.ZodType): boolean {
  const node = describe(schema);
  if (node.kind === "nullable" || node.kind === "optional") {
    return isScalar(node.inner);
  }
  return (
    node.kind === "string" ||
    node.kind === "number" ||
    node.kind === "boolean" ||
    node.kind === "enum" ||
    node.kind === "literal"
  );
}

/**
 * A starting value for a new field or row: empty strings, lower bounds,
 * the first option, arrays at their minimum length. It is meant to be
 * edited, not to be valid on its own (empty text is not).
 */
export function defaultValue(schema: z.ZodType): unknown {
  const node = describe(schema);
  switch (node.kind) {
    case "string":
      return "";
    case "number":
      return node.min ?? (node.above !== undefined ? node.above + 1 : 0);
    case "boolean":
      return false;
    case "enum":
      return node.options[0] ?? "";
    case "literal":
      return node.value;
    case "object":
      return Object.fromEntries(
        node.fields.flatMap((f) => {
          const inner = describe(f.schema);
          // Optional fields start absent.
          return inner.kind === "optional"
            ? []
            : [[f.name, defaultValue(f.schema)]];
        }),
      );
    case "array": {
      const n = node.bounds.length ?? node.bounds.min ?? 0;
      return Array.from({ length: n }, () => defaultValue(node.element));
    }
    case "tuple":
      return node.items.map(defaultValue);
    case "union": {
      const first = node.options[0];
      return first ? defaultValue(first.schema) : {};
    }
    case "record":
      return Object.fromEntries(
        node.keys.map((k) => [k, defaultValue(node.value)]),
      );
    case "nullable":
      return null;
    case "optional":
      return undefined;
    case "unsupported":
      return null;
  }
}

/** "briefProduct" → "Brief product", "terminal.catLines" → "Cat lines". */
export function humanize(name: string): string {
  const last = name.split(".").at(-1) ?? name;
  const words = last
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * Visits every node of a schema with its path (`*` for array indexes).
 * Used by tests to prove the generic editor covers every block.
 */
export function walk(
  schema: z.ZodType,
  visit: (node: FormNode, path: string) => void,
  path = "",
): void {
  const node = describe(schema);
  visit(node, path);
  const join = (p: string) => (path ? `${path}.${p}` : p);
  switch (node.kind) {
    case "object":
      for (const f of node.fields) walk(f.schema, visit, join(f.name));
      return;
    case "array":
      walk(node.element, visit, join("*"));
      return;
    case "tuple":
      node.items.forEach((s, i) => walk(s, visit, join(String(i))));
      return;
    case "union":
      for (const o of node.options) walk(o.schema, visit, path);
      return;
    case "record":
      for (const k of node.keys) walk(node.value, visit, join(k));
      return;
    case "nullable":
    case "optional":
      walk(node.inner, visit, path);
      return;
    default:
      return;
  }
}
