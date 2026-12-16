/**
 * The Research Lab's filter (lab.js `F`): one category and one tag. Shared
 * by the pile (engine/lab.ts) and the tag links in a post, which filter
 * the Lab before going there (P-POST-03).
 */
export interface LabFilter {
  /** Category name, "" = everything. */
  cat: string;
  /** Tag (`#AI`), "" = none. */
  tag: string;
}

let state: LabFilter = { cat: "", tag: "" };
const subs = new Set<(f: LabFilter) => void>();

export const labFilter = {
  get: (): LabFilter => state,
  set(next: LabFilter): void {
    if (next.cat === state.cat && next.tag === state.tag) return;
    state = { cat: next.cat, tag: next.tag };
    subs.forEach((fn) => fn(state));
  },
  subscribe(fn: (f: LabFilter) => void): () => void {
    subs.add(fn);
    return () => {
      subs.delete(fn);
    };
  },
};

/** Does a post with this category and these tags stay on the pile? */
export function matches(
  f: LabFilter,
  post: { cat: string; tags: readonly string[] },
): boolean {
  return (
    (!f.cat || post.cat === f.cat) && (!f.tag || post.tags.includes(f.tag))
  );
}

/** Clicking a category (lab.js): "Put everything back" also drops the tag. */
export function pickCategory(f: LabFilter, cat: string, reset: boolean) {
  return { cat, tag: reset ? "" : f.tag };
}

/** Clicking a tag toggles it. */
export function pickTag(f: LabFilter, tag: string): LabFilter {
  return { cat: f.cat, tag: f.tag === tag ? "" : tag };
}
