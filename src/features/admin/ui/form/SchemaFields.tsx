"use client";

import type { ReactNode } from "react";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import type { z } from "zod";
import {
  defaultValue,
  describe,
  humanize,
  isScalar,
  type FormNode,
} from "../../model/zodForm";
import { Button, cx } from "../primitives";
import {
  CheckboxField,
  NumberField,
  RowButtons,
  SelectField,
  StringListField,
  TextField,
  useFieldError,
} from "./fields";

/*
 * Renders form fields for any content schema (blocks, quest demo copy):
 * one control per zod node, nested groups for objects, rows for arrays.
 * Validation stays with the schema (zodResolver), so this only decides how
 * values are edited, never what is valid.
 */

const join = (a: string, b: string | number) => (a ? `${a}.${b}` : String(b));

function boundsHint(min?: number, max?: number, length?: number) {
  if (length !== undefined) return `Exactly ${length}.`;
  if (min !== undefined && max !== undefined) return `${min} to ${max}.`;
  if (min !== undefined && min > 0) return `At least ${min}.`;
  if (max !== undefined) return `At most ${max}.`;
  return undefined;
}

function stringHint(node: Extract<FormNode, { kind: "string" }>) {
  const rules = node.hints.filter((h) => !/whitespace/.test(h));
  return rules.length > 0 ? rules.join(" · ") : undefined;
}

function GroupError({ name }: { name: string }) {
  const error = useFieldError(name);
  return error ? <p className="text-[11px] text-danger">{error}</p> : null;
}

export function SchemaField({
  schema,
  name,
  label,
  depth = 0,
  bare = false,
}: {
  schema: z.ZodType;
  name: string;
  label: string;
  depth?: number;
  /** A row of a list: its fields without a collapsible group around them. */
  bare?: boolean;
}) {
  const node = describe(schema);
  if (bare && node.kind === "object") {
    return (
      <div
        role="group"
        aria-label={label}
        className="flex flex-col gap-2 rounded-md border border-line bg-bg/30 p-2"
      >
        {node.fields.map((f) => (
          <SchemaField
            key={f.name}
            schema={f.schema}
            name={join(name, f.name)}
            label={humanize(f.name)}
            depth={depth + 1}
          />
        ))}
        <GroupError name={name} />
      </div>
    );
  }
  switch (node.kind) {
    case "string":
      return (
        <TextField
          name={name}
          label={label}
          hint={stringHint(node)}
          max={node.bounds.max ?? node.bounds.length}
          multiline={node.multiline}
          mono={!node.hints.some((h) => /whitespace/.test(h))}
        />
      );
    case "number":
      return (
        <NumberField
          name={name}
          label={label}
          min={node.min}
          max={node.max}
          step={node.int ? 1 : "any"}
          hint={
            node.above !== undefined ? `Greater than ${node.above}.` : undefined
          }
        />
      );
    case "boolean":
      return <CheckboxField name={name} label={label} />;
    case "enum":
      return (
        <SelectField
          name={name}
          label={label}
          options={node.options.map((o) => ({ value: o, label: o }))}
        />
      );
    case "literal":
      // Fixed values (union discriminators) are chosen by their union.
      return null;
    case "object":
      return (
        <Group label={label} depth={depth} name={name}>
          {node.fields.map((f) => (
            <SchemaField
              key={f.name}
              schema={f.schema}
              name={join(name, f.name)}
              label={humanize(f.name)}
              depth={depth + 1}
            />
          ))}
        </Group>
      );
    case "record":
      return (
        <Group label={label} depth={depth} name={name}>
          {node.keys.map((k) => (
            <SchemaField
              key={k}
              schema={node.value}
              name={join(name, k)}
              label={k}
              depth={depth + 1}
            />
          ))}
        </Group>
      );
    case "tuple":
      return (
        <Group label={label} depth={depth} name={name}>
          {node.items.map((item, i) => (
            <SchemaField
              key={i}
              schema={item}
              name={join(name, i)}
              label={`${label} ${i + 1}`}
              depth={depth + 1}
            />
          ))}
        </Group>
      );
    case "array":
      return isScalar(node.element) ? (
        <ScalarList name={name} label={label} node={node} />
      ) : (
        <ObjectList name={name} label={label} node={node} depth={depth} />
      );
    case "union":
      return <UnionField name={name} label={label} node={node} depth={depth} />;
    case "nullable":
    case "optional":
      return (
        <MaybeField
          name={name}
          label={label}
          inner={node.inner}
          absent={node.kind === "nullable" ? null : undefined}
          depth={depth}
        />
      );
    case "unsupported":
      return (
        <p className="text-xs text-warn">
          {label}: this field type ({node.type}) cannot be edited here.
        </p>
      );
  }
}

/** Renders every field of an object schema at the form's root. */
export function SchemaFields({
  schema,
  name = "",
}: {
  schema: z.ZodType;
  name?: string;
}) {
  const node = describe(schema);
  if (node.kind !== "object") {
    return <SchemaField schema={schema} name={name} label="Value" />;
  }
  return (
    <div className="flex flex-col gap-3">
      {node.fields.map((f) => (
        <SchemaField
          key={f.name}
          schema={f.schema}
          name={join(name, f.name)}
          label={humanize(f.name)}
          depth={1}
        />
      ))}
      <GroupError name={name} />
    </div>
  );
}

function Group({
  label,
  depth,
  name,
  children,
}: {
  label: string;
  depth: number;
  name: string;
  children: ReactNode;
}) {
  return (
    <details
      open={depth <= 2}
      className={cx(
        "group min-w-0 rounded-md border border-line",
        depth % 2 === 1 ? "bg-bg/40" : "bg-surface",
      )}
    >
      <summary className="cursor-pointer list-none px-2.5 py-1.5 text-xs font-semibold text-ink select-none marker:hidden">
        <span className="mr-1 inline-block text-muted transition-transform group-open:rotate-90">
          ›
        </span>
        {label}
      </summary>
      <div className="flex flex-col gap-3 border-t border-line p-2.5">
        {children}
        <GroupError name={name} />
      </div>
    </details>
  );
}

function ScalarList({
  name,
  label,
  node,
}: {
  name: string;
  label: string;
  node: Extract<FormNode, { kind: "array" }>;
}) {
  const el = describe(node.element);
  const inner =
    el.kind === "nullable" || el.kind === "optional" ? describe(el.inner) : el;
  if (
    inner.kind === "number" ||
    inner.kind === "enum" ||
    inner.kind === "boolean"
  ) {
    // Rare (indexes, page numbers): a row per value with the right control.
    return <ScalarArray name={name} label={label} node={node} />;
  }
  const str = inner.kind === "string" ? inner : null;
  return (
    <StringListField
      name={name}
      label={label}
      min={node.bounds.min}
      max={node.bounds.max}
      length={node.bounds.length}
      itemMax={str?.bounds.max}
      multiline={str ? str.multiline : false}
      mono={str ? !str.hints.some((h) => /whitespace/.test(h)) : false}
      hint={
        [
          boundsHint(node.bounds.min, node.bounds.max, node.bounds.length),
          str ? stringHint(str) : undefined,
        ]
          .filter(Boolean)
          .join(" ") || undefined
      }
    />
  );
}

/**
 * Rows of objects with useFieldArray (add, remove, reorder within the
 * schema's bounds).
 */
function ObjectList({
  name,
  label,
  node,
  depth,
}: {
  name: string;
  label: string;
  node: Extract<FormNode, { kind: "array" }>;
  depth: number;
}) {
  const { control } = useFormContext();
  const { fields, append, remove, move } = useFieldArray({ control, name });
  const { min = 0, max = 1000, length } = node.bounds;
  const fixed = length !== undefined;
  return (
    <Group label={label} depth={depth} name={name}>
      <ol className="flex flex-col gap-2">
        {fields.map((f, i) => (
          <li key={f.id} className="flex items-start gap-1.5">
            <span className="w-5 pt-2 text-right text-[11px] text-muted tabular-nums">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <SchemaField
                schema={node.element}
                name={join(name, i)}
                label={`${label} ${i + 1}`}
                depth={depth + 1}
                bare
              />
            </div>
            <RowButtons
              index={i}
              count={fields.length}
              canRemove={!fixed && fields.length > min}
              onMove={(to) => move(i, to)}
              onRemove={() => remove(i)}
            />
          </li>
        ))}
      </ol>
      {!fixed ? (
        <div className="flex items-center gap-2">
          <Button
            small
            disabled={fields.length >= max}
            onClick={() => append(defaultValue(node.element) as object)}
          >
            + Add
          </Button>
          <span className="text-[11px] text-muted">
            {boundsHint(node.bounds.min, node.bounds.max)}
          </span>
        </div>
      ) : null}
    </Group>
  );
}

/**
 * Number/enum arrays (indexes, page numbers). react-hook-form's
 * useFieldArray only handles object rows, so this is a controlled array
 * with one control per row.
 */
function ScalarArray({
  name,
  label,
  node,
}: {
  name: string;
  label: string;
  node: Extract<FormNode, { kind: "array" }>;
}) {
  const value: unknown = useWatch({ name });
  const count = Array.isArray(value) ? value.length : 0;
  return (
    <Group label={label} depth={2} name={name}>
      <ScalarRows name={name} label={label} node={node} count={count} />
      <p className="text-[11px] text-muted">
        {boundsHint(node.bounds.min, node.bounds.max, node.bounds.length)}
      </p>
    </Group>
  );
}

function ScalarRows({
  name,
  label,
  node,
  count,
}: {
  name: string;
  label: string;
  node: Extract<FormNode, { kind: "array" }>;
  count: number;
}) {
  const { getValues, setValue } = useFormContext();
  const { min = 0, max = 1000, length } = node.bounds;
  const fixed = length !== undefined;
  const values = (): unknown[] => {
    const v: unknown = getValues(name);
    return Array.isArray(v) ? [...v] : [];
  };
  const update = (next: unknown[]) =>
    setValue(name, next, { shouldDirty: true, shouldValidate: true });
  return (
    <>
      <ol className="flex flex-col gap-1.5">
        {Array.from({ length: count }, (_, i) => (
          <li key={i} className="flex items-end gap-1.5">
            <div className="min-w-0 flex-1">
              <SchemaField
                schema={node.element}
                name={join(name, i)}
                label={`${label} ${i + 1}`}
              />
            </div>
            <RowButtons
              index={i}
              count={count}
              canRemove={!fixed && count > min}
              onMove={(to) => {
                const next = values();
                const [moved] = next.splice(i, 1);
                next.splice(to, 0, moved);
                update(next);
              }}
              onRemove={() => update(values().filter((_, j) => j !== i))}
            />
          </li>
        ))}
      </ol>
      {!fixed ? (
        <div>
          <Button
            small
            disabled={count >= max}
            onClick={() => update([...values(), defaultValue(node.element)])}
          >
            + Add
          </Button>
        </div>
      ) : null}
    </>
  );
}

/** A discriminated union: pick the variant, then edit its fields. */
function UnionField({
  name,
  label,
  node,
  depth,
}: {
  name: string;
  label: string;
  node: Extract<FormNode, { kind: "union" }>;
  depth: number;
}) {
  const { setValue } = useFormContext();
  const tag: unknown = useWatch({ name: join(name, node.discriminator) });
  const current = node.options.find((o) => o.value === tag) ?? node.options[0];
  return (
    <Group label={label} depth={depth} name={name}>
      <label className="flex flex-col gap-1 text-xs font-medium text-ink">
        {humanize(node.discriminator)}
        <select
          className="w-full rounded-md border border-line bg-bg px-2.5 py-1.5 text-sm text-ink"
          value={current?.value ?? ""}
          onChange={(e) => {
            const next = node.options.find((o) => o.value === e.target.value);
            if (next) {
              setValue(name, defaultValue(next.schema), {
                shouldDirty: true,
                shouldValidate: true,
              });
            }
          }}
        >
          {node.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.value}
            </option>
          ))}
        </select>
      </label>
      {current ? (
        <SchemaFieldsOf schema={current.schema} name={name} depth={depth} />
      ) : null}
    </Group>
  );
}

/** The fields of an object variant, without another group around them. */
function SchemaFieldsOf({
  schema,
  name,
  depth,
}: {
  schema: z.ZodType;
  name: string;
  depth: number;
}) {
  const node = describe(schema);
  if (node.kind !== "object") return null;
  return (
    <>
      {node.fields.map((f) => (
        <SchemaField
          key={f.name}
          schema={f.schema}
          name={join(name, f.name)}
          label={humanize(f.name)}
          depth={depth + 1}
        />
      ))}
    </>
  );
}

/**
 * Nullable/optional values. Text stays one input (empty = absent); groups
 * get an "Include" switch that fills in a starting value.
 */
function MaybeField({
  name,
  label,
  inner,
  absent,
  depth,
}: {
  name: string;
  label: string;
  inner: z.ZodType;
  absent: null | undefined;
  depth: number;
}) {
  const { setValue } = useFormContext();
  const value: unknown = useWatch({ name });
  const innerNode = describe(inner);
  if (innerNode.kind === "string") {
    return (
      <TextField
        name={name}
        label={`${label} (optional)`}
        hint={stringHint(innerNode)}
        max={innerNode.bounds.max}
        multiline={innerNode.multiline}
        empty={absent === null ? "null" : "undefined"}
      />
    );
  }
  const present = value !== null && value !== undefined;
  return (
    <div className="flex flex-col gap-2">
      <label className="flex items-center gap-2 text-xs font-medium text-ink">
        <input
          type="checkbox"
          className="size-4 accent-accent"
          checked={present}
          onChange={(e) =>
            setValue(name, e.target.checked ? defaultValue(inner) : absent, {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
        />
        {label} (optional)
      </label>
      {present ? (
        <SchemaField schema={inner} name={name} label={label} depth={depth} />
      ) : null}
    </div>
  );
}
