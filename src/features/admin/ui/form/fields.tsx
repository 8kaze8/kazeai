"use client";

import { useId, type ChangeEvent, type ReactNode } from "react";
import {
  Controller,
  get,
  useFormContext,
  useFormState,
  useWatch,
  type FieldError,
  type FieldErrors,
} from "react-hook-form";
import { Button, cx } from "../primitives";

/*
 * Form fields bound to the surrounding react-hook-form context by `name`.
 * Values keep the content schema's exact types: nullable text is `null`
 * when empty, optional text is absent when empty, dates are ISO strings.
 */

export const inputClass = cx(
  "w-full min-w-0 rounded-md border border-line bg-bg px-2.5 py-1.5 text-sm text-ink",
  "placeholder:text-muted/60 focus:border-accent/70 focus:outline-none",
  "aria-invalid:border-danger read-only:opacity-70",
);

/** The error message at `name` (also for arrays/objects with root errors). */
export function errorAt(errors: FieldErrors, name: string): string | undefined {
  const e: unknown = get(errors, name);
  if (!e || typeof e !== "object") return undefined;
  const direct = (e as FieldError).message;
  if (typeof direct === "string" && direct) return direct;
  const root = (e as { root?: FieldError }).root?.message;
  return typeof root === "string" && root ? root : undefined;
}

export function useFieldError(name: string): string | undefined {
  const { errors } = useFormState({ name, exact: false });
  return errorAt(errors, name);
}

export function FieldShell({
  id,
  label,
  hint,
  error,
  counter,
  children,
  className,
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  counter?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("flex min-w-0 flex-col gap-1", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-ink">
          {label}
        </label>
        {counter}
      </div>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-[11px] text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-[11px] text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const describedBy = (id: string, hint: unknown, error: unknown) =>
  [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ") || undefined;

function Counter({ name, max }: { name: string; max: number }) {
  const value: unknown = useWatch({ name });
  const n = typeof value === "string" ? value.length : 0;
  return (
    <span
      className={cx(
        "text-[11px] tabular-nums",
        n > max ? "text-danger" : "text-muted",
      )}
    >
      {n}/{max}
    </span>
  );
}

type TextProps = {
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  max?: number;
  multiline?: boolean;
  rows?: number;
  mono?: boolean;
  /** Empty means `null` (nullable columns) or absent (optional keys). */
  empty?: "string" | "null" | "undefined";
  placeholder?: string;
  readOnly?: boolean;
  className?: string;
};

export function TextField({
  name,
  label,
  hint,
  max,
  multiline,
  rows = 3,
  mono,
  empty = "string",
  placeholder,
  readOnly,
  className,
}: TextProps) {
  const id = useId();
  const { control } = useFormContext();
  const error = useFieldError(name);
  const cls = cx(
    inputClass,
    mono && "font-mono text-[13px]",
    multiline && "resize-y",
  );
  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      className={className}
      counter={max && !readOnly ? <Counter name={name} max={max} /> : null}
    >
      <Controller
        name={name}
        control={control}
        render={({ field }) => {
          const common = {
            id,
            name: field.name,
            ref: field.ref,
            onBlur: field.onBlur,
            value: typeof field.value === "string" ? field.value : "",
            onChange: (
              e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
            ) => {
              const v = e.target.value;
              field.onChange(
                v === "" && empty === "null"
                  ? null
                  : v === "" && empty === "undefined"
                    ? undefined
                    : v,
              );
            },
            readOnly,
            placeholder,
            "aria-invalid": error ? true : undefined,
            "aria-describedby": describedBy(id, hint, error),
            className: cls,
          };
          return multiline ? (
            <textarea rows={rows} {...common} />
          ) : (
            <input type="text" {...common} />
          );
        }}
      />
    </FieldShell>
  );
}

export function NumberField({
  name,
  label,
  hint,
  min,
  max,
  step = 1,
  className,
  nullable,
}: {
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  min?: number;
  max?: number;
  step?: number | "any";
  className?: string;
  /** Empty means `null` (else empty is NaN, which the schema rejects). */
  nullable?: boolean;
}) {
  const id = useId();
  const { register } = useFormContext();
  const error = useFieldError(name);
  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      className={className}
    >
      <input
        id={id}
        type="number"
        inputMode={step === 1 ? "numeric" : "decimal"}
        min={min}
        max={max}
        step={step}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cx(inputClass, "tabular-nums")}
        {...register(name, {
          setValueAs: (v: unknown) =>
            v === "" || v === null || v === undefined
              ? nullable
                ? null
                : Number.NaN
              : Number(v),
        })}
      />
    </FieldShell>
  );
}

export type Option = { value: string; label: string };

export function SelectField({
  name,
  label,
  hint,
  options,
  nullable,
  nullLabel = "None",
  className,
  disabled,
}: {
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  options: readonly Option[];
  /** Adds a first "None" option that stores `null`. */
  nullable?: boolean;
  nullLabel?: string;
  className?: string;
  disabled?: boolean;
}) {
  const id = useId();
  const { control } = useFormContext();
  const error = useFieldError(name);
  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      className={className}
    >
      <Controller
        name={name}
        control={control}
        render={({ field }) => {
          const value = typeof field.value === "string" ? field.value : "";
          const known = options.some((o) => o.value === value);
          return (
            <select
              id={id}
              name={field.name}
              ref={field.ref}
              onBlur={field.onBlur}
              value={value}
              disabled={disabled}
              onChange={(e) =>
                field.onChange(
                  nullable && e.target.value === "" ? null : e.target.value,
                )
              }
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy(id, hint, error)}
              className={inputClass}
            >
              {nullable ? <option value="">{nullLabel}</option> : null}
              {!known && value !== "" ? (
                <option value={value}>{value} (unknown)</option>
              ) : null}
              {options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          );
        }}
      />
    </FieldShell>
  );
}

export function CheckboxField({
  name,
  label,
  hint,
}: {
  name: string;
  label: ReactNode;
  hint?: ReactNode;
}) {
  const id = useId();
  const { register } = useFormContext();
  const error = useFieldError(name);
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="flex items-center gap-2 text-sm text-ink">
        <input
          id={id}
          type="checkbox"
          className="size-4 accent-accent"
          aria-describedby={describedBy(id, hint, error)}
          {...register(name)}
        />
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="text-[11px] text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-[11px] text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** `YYYY-MM-DD` or null. */
export function DateField({
  name,
  label,
  hint,
}: {
  name: string;
  label: ReactNode;
  hint?: ReactNode;
}) {
  const id = useId();
  const { control } = useFormContext();
  const error = useFieldError(name);
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <input
            id={id}
            type="date"
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            value={typeof field.value === "string" ? field.value : ""}
            onChange={(e) => field.onChange(e.target.value || null)}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy(id, hint, error)}
            className={inputClass}
          />
        )}
      />
    </FieldShell>
  );
}

/** ISO instant → the value of a `datetime-local` input, in local time. */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}`
  );
}

/** A `datetime-local` value (local time) → ISO instant, or null. */
export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function DateTimeField({
  name,
  label,
  hint,
}: {
  name: string;
  label: ReactNode;
  hint?: ReactNode;
}) {
  const id = useId();
  const { control } = useFormContext();
  const error = useFieldError(name);
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <input
            id={id}
            type="datetime-local"
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            value={toLocalInput(
              typeof field.value === "string" ? field.value : null,
            )}
            onChange={(e) => field.onChange(fromLocalInput(e.target.value))}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy(id, hint, error)}
            className={inputClass}
          />
        )}
      />
    </FieldShell>
  );
}

/**
 * A list of short strings (motto lines, chips, tags) edited as rows.
 * react-hook-form's useFieldArray only handles object rows, so the whole
 * array is one controlled value.
 */
export function StringListField({
  name,
  label,
  hint,
  min = 0,
  max = 100,
  length,
  itemMax,
  placeholder,
  mono,
  multiline,
  transform,
}: {
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  min?: number;
  max?: number;
  /** Fixed length: no add/remove. */
  length?: number;
  itemMax?: number;
  placeholder?: string;
  mono?: boolean;
  multiline?: boolean;
  /** Applied to each typed value (e.g. upper-case tags). */
  transform?: (v: string) => string;
}) {
  const id = useId();
  const { control } = useFormContext();
  const { errors } = useFormState({ name, exact: false });
  const listError = errorAt(errors, name);
  const lo = length ?? min;
  const hi = length ?? max;
  return (
    <fieldset className="flex min-w-0 flex-col gap-1.5">
      <legend className="mb-1 text-xs font-medium text-ink">{label}</legend>
      <Controller
        name={name}
        control={control}
        render={({ field }) => {
          const items: string[] = Array.isArray(field.value)
            ? field.value.map((v: unknown) => (typeof v === "string" ? v : ""))
            : [];
          const set = (next: string[]) => field.onChange(next);
          return (
            <>
              {items.length === 0 ? (
                <p className="text-[11px] text-muted">No items.</p>
              ) : null}
              <ol className="flex flex-col gap-1.5">
                {items.map((item, i) => {
                  const itemError = errorAt(errors, `${name}.${i}`);
                  const itemId = `${id}-${i}`;
                  const common = {
                    id: itemId,
                    value: item,
                    placeholder,
                    "aria-label": `${typeof label === "string" ? label : "Item"} ${i + 1}`,
                    "aria-invalid": itemError ? true : undefined,
                    onBlur: field.onBlur,
                    onChange: (
                      e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
                    ) => {
                      const next = [...items];
                      next[i] = transform
                        ? transform(e.target.value)
                        : e.target.value;
                      set(next);
                    },
                    className: cx(inputClass, mono && "font-mono text-[13px]"),
                  };
                  return (
                    <li key={i} className="flex flex-col gap-1">
                      <div className="flex items-start gap-1.5">
                        <span className="w-5 pt-1.5 text-right text-[11px] text-muted tabular-nums">
                          {i + 1}
                        </span>
                        {multiline ? (
                          <textarea rows={2} {...common} />
                        ) : (
                          <input type="text" {...common} />
                        )}
                        <RowButtons
                          index={i}
                          count={items.length}
                          canRemove={length === undefined && items.length > lo}
                          onMove={(to) => {
                            const next = [...items];
                            const [moved] = next.splice(i, 1);
                            if (moved !== undefined) next.splice(to, 0, moved);
                            set(next);
                          }}
                          onRemove={() => set(items.filter((_, j) => j !== i))}
                        />
                      </div>
                      {itemError ? (
                        <p className="pl-6 text-[11px] text-danger">
                          {itemError}
                        </p>
                      ) : null}
                      {itemMax && item.length > itemMax ? (
                        <p className="pl-6 text-[11px] text-danger">
                          {item.length}/{itemMax} characters
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
              {length === undefined ? (
                <div>
                  <Button
                    small
                    disabled={items.length >= hi}
                    onClick={() => set([...items, ""])}
                  >
                    + Add
                  </Button>
                </div>
              ) : null}
            </>
          );
        }}
      />
      {hint ? <p className="text-[11px] text-muted">{hint}</p> : null}
      {listError ? (
        <p className="text-[11px] text-danger">{listError}</p>
      ) : null}
    </fieldset>
  );
}

/** Move up / move down / remove for a row in a list. */
export function RowButtons({
  index,
  count,
  canRemove,
  onMove,
  onRemove,
}: {
  index: number;
  count: number;
  canRemove: boolean;
  onMove(to: number): void;
  onRemove(): void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <button
        type="button"
        className="rounded px-1.5 py-1 text-xs text-muted hover:text-ink disabled:opacity-30"
        disabled={index === 0}
        onClick={() => onMove(index - 1)}
        aria-label={`Move item ${index + 1} up`}
      >
        ↑
      </button>
      <button
        type="button"
        className="rounded px-1.5 py-1 text-xs text-muted hover:text-ink disabled:opacity-30"
        disabled={index === count - 1}
        onClick={() => onMove(index + 1)}
        aria-label={`Move item ${index + 1} down`}
      >
        ↓
      </button>
      {canRemove ? (
        <button
          type="button"
          className="rounded px-1.5 py-1 text-xs text-muted hover:text-danger"
          onClick={onRemove}
          aria-label={`Remove item ${index + 1}`}
        >
          ✕
        </button>
      ) : null}
    </div>
  );
}

/** Every validation message of the form, so nothing hides in a collapsed group. */
export function ErrorSummary() {
  const { errors, submitCount } = useFormState();
  if (submitCount === 0) return null;
  const list: [string, string][] = [];
  const walk = (node: unknown, path: string) => {
    if (!node || typeof node !== "object") return;
    const message = (node as { message?: unknown }).message;
    if (typeof message === "string" && message) {
      list.push([path || "form", message]);
    }
    for (const [k, v] of Object.entries(node)) {
      if (k === "ref" || k === "message" || k === "type" || k === "types") {
        continue;
      }
      walk(v, path ? `${path}.${k}` : k);
    }
  };
  walk(errors, "");
  if (list.length === 0) return null;
  return (
    <div
      role="alert"
      className="rounded-md border border-danger/50 bg-danger/5 p-2 text-xs text-danger"
    >
      <p className="font-medium">
        {list.length === 1 ? "1 problem" : `${list.length} problems`}:
      </p>
      <ul className="mt-1 list-disc pl-4">
        {list.slice(0, 12).map(([path, message]) => (
          <li key={path}>
            <code className="text-[11px] text-danger/80">
              {path.replace(/\.root$/, "")}
            </code>{" "}
            {message}
          </li>
        ))}
      </ul>
      {list.length > 12 ? <p>…and {list.length - 12} more.</p> : null}
    </div>
  );
}
