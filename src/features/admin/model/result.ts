import type { z } from "zod";

/**
 * What every admin server action returns. Errors are plain strings for a
 * toast plus optional per-field messages keyed by the form path
 * (`translation.facts.items.0.term`), so a form can show them inline.
 */
export type FieldErrors = Record<string, string>;

export type ActionResult<T = null> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: FieldErrors };

export function ok(): ActionResult<null>;
export function ok<T>(data: T): ActionResult<T>;
export function ok<T>(data?: T): ActionResult<T | null> {
  return { ok: true, data: data ?? null };
}

export function fail(
  error: string,
  fieldErrors?: FieldErrors,
): ActionResult<never> {
  return fieldErrors ? { ok: false, error, fieldErrors } : { ok: false, error };
}

/** `["translation", "facts", 0]` → `translation.facts.0`. */
export const pathKey = (path: readonly PropertyKey[]) =>
  path.map(String).join(".");

/** A zod failure as an action result (first message per field). */
export function invalid(error: z.ZodError, prefix = ""): ActionResult<never> {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = pathKey(prefix ? [prefix, ...issue.path] : issue.path);
    fieldErrors[key] ??= issue.message;
  }
  const count = Object.keys(fieldErrors).length;
  return fail(
    count === 1
      ? `Check the highlighted field: ${Object.values(fieldErrors)[0]}`
      : `Check the ${count} highlighted fields.`,
    fieldErrors,
  );
}
