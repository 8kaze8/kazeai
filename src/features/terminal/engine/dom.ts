/**
 * Tiny DOM builder for the terminal: elements, attributes and text nodes,
 * never markup strings (architecture §0: no innerHTML with content).
 */

export type Child =
  Node | string | number | null | undefined | false | readonly Child[];

export interface Attrs {
  class?: string;
  /** `data-*` attributes (`{ c: "help" }` → `data-c="help"`). */
  data?: Record<string, string>;
  [attr: string]: string | Record<string, string> | undefined;
}

export function append(
  el: Element | DocumentFragment,
  kids: readonly Child[],
): void {
  for (const k of kids) {
    if (k === null || k === undefined || k === false) continue;
    if (Array.isArray(k)) append(el, k);
    else el.append(typeof k === "number" ? String(k) : (k as Node | string));
  }
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs | null = null,
  ...kids: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs)
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined) continue;
      if (k === "class") el.className = String(v);
      else if (k === "data" && typeof v === "object")
        for (const [dk, dv] of Object.entries(v)) el.dataset[dk] = dv;
      else if (typeof v === "string") el.setAttribute(k, v);
    }
  append(el, kids);
  return el;
}

/** A span with a class (or none). */
export const span = (cls: string, ...kids: Child[]) =>
  h("span", cls ? { class: cls } : null, ...kids);

/**
 * Fills `{name}` placeholders with nodes or text. Unknown placeholders stay
 * as written (like `fill`).
 */
export function tpl(template: string, vars: Record<string, Child>): Child[] {
  const out: Child[] = [];
  let last = 0;
  for (const m of template.matchAll(/\{([a-zA-Z0-9]+)\}/g)) {
    const key = m[1] ?? "";
    if (!Object.hasOwn(vars, key)) continue;
    out.push(template.slice(last, m.index));
    out.push(vars[key]);
    last = m.index + m[0].length;
  }
  out.push(template.slice(last));
  return out;
}

const SVG = "http://www.w3.org/2000/svg";

/** An SVG element with attributes. */
export function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
  ...kids: Array<Node | string>
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  el.append(...kids);
  return el;
}
