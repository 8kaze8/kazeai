/**
 * A URL slug from a title: ASCII, lower-case, kebab-case (Turkish letters
 * transliterated), at most `max` characters, cut at a word boundary.
 */
export function slugify(title: string, max = 80): string {
  const ascii = title
    .replace(/ı/g, "i")
    .replace(/İ/g, "i")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (ascii.length <= max) return ascii;
  const cut = ascii.slice(0, max);
  const at = cut.lastIndexOf("-");
  return (at > 20 ? cut.slice(0, at) : cut).replace(/-+$/, "");
}

/** A stable key from a name (same rules as a slug, shorter). */
export const keyify = (name: string) => slugify(name, 60);

/** `#ai design` → `#AI` style tag: upper-case letters and digits only. */
export function tagify(input: string): string {
  const body = input.toLocaleUpperCase("en-US").replace(/[^\p{Lu}\p{N}]/gu, "");
  return input.trim() === "" ? "" : `#${body}`;
}

/** Bytes as "1.2 MB". */
export function formatBytes(n: number | null): string {
  if (n === null) return "–";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
