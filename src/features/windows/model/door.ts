/**
 * The sealed door's password rule (content.js `V.friend`, P-DOOR-02):
 * case-insensitive, surrounding spaces and one trailing `.` or `!` are fine.
 * Turkish capitals (İ/I) are folded both ways.
 */
export function acceptsPassword(input: string, passwords: readonly string[]) {
  const v = input.trim().replace(/[.!]$/, "").trim();
  return [v.toLowerCase(), v.toLocaleLowerCase("tr")].some((w) =>
    passwords.includes(w),
  );
}
