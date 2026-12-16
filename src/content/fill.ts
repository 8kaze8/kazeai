/**
 * Fills `{name}` placeholders. Unknown placeholders are left as they are.
 * Kept apart from the zod schemas so client code can use it without
 * shipping zod.
 */
export function fill(tpl: string, values: Record<string, string | number>) {
  return tpl.replace(/\{([a-zA-Z0-9]+)\}/g, (m, k: string) =>
    Object.hasOwn(values, k) ? String(values[k]) : m,
  );
}
