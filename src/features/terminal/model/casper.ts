/**
 * `casper` (P-DEC-14): the drawing and the short while in which Casper
 * listens. Pure: the engine prints, this decides.
 *
 * Listening rule: for up to `LISTEN_TURNS` lines, whatever the visitor
 * types is theirs and Casper answers with one soft reply (never the same
 * one twice in a row). An empty line or `exit` lets him rest. A line that
 * starts with `/` is a command and runs as usual (he keeps listening);
 * so do buttons and the palette.
 */

/**
 * A white, short-haired Van cat, sitting, tall ears up. `(B)` and `(A)`
 * are his eyes (blue on the viewer's left, amber on the right), `N` his
 * pink nose. Every line is plain ASCII, so it lines up in any mono font.
 */
const ART = [
  "     /\\         /\\",
  "    /  \\       /  \\",
  "   /    \\_____/    \\",
  "  /                 \\",
  " |    (B)     (A)    |",
  " |         N         |",
  "==         w         ==",
  "  \\                 /",
  "   `-.__       __.-'",
  "       /       \\",
  "      /  |   |  \\",
  "     |   |   |   |   )",
  "     |   |   |   |  /",
  "      \\__|___|__/__/",
] as const;

export type ArtColor = "blue" | "amber" | "pink";
export interface ArtPiece {
  text: string;
  color?: ArtColor;
}

const MARK: Record<string, { text: string; color: ArtColor }> = {
  "(B)": { text: "(o)", color: "blue" },
  "(A)": { text: "(o)", color: "amber" },
  N: { text: "v", color: "pink" },
};

/** The drawing, line by line, split where a glyph has its own colour. */
export function casperArt(): ArtPiece[][] {
  return ART.map((line) =>
    line
      .split(/(\(B\)|\(A\)|N)/)
      .filter((t) => t !== "")
      .map((t) => MARK[t] ?? { text: t }),
  );
}

/** The drawing as plain text (its widest line sets the columns it needs). */
export const casperText = (): string =>
  casperArt()
    .map((l) => l.map((p) => p.text).join(""))
    .join("\n");

/** How many lines Casper listens to. */
export const LISTEN_TURNS = 6;

export interface Listening {
  /** Lines he still listens to. */
  left: number;
  /** The index of his last reply (−1: none yet). */
  last: number;
}

export const startListening = (): Listening => ({
  left: LISTEN_TURNS,
  last: -1,
});

export type Heard =
  /** A command: run it as usual, keep listening. */
  | { kind: "command" }
  /** He rests now. */
  | { kind: "end" }
  /** He answers with `replies[reply]`; `next` null = that was the last. */
  | { kind: "reply"; reply: number; next: Listening | null };

/** Any reply but the last one. */
export function pickReply(n: number, last: number, rnd: () => number): number {
  if (n <= 1) return 0;
  if (last < 0 || last >= n) return Math.min(n - 1, Math.floor(rnd() * n));
  const i = Math.min(n - 2, Math.floor(rnd() * (n - 1)));
  return i >= last ? i + 1 : i;
}

/** What one typed line means while he listens. */
export function hear(
  state: Listening,
  line: string,
  replies: number,
  rnd: () => number = Math.random,
): Heard {
  const t = line.trim();
  if (!t || /^exit$/i.test(t)) return { kind: "end" };
  if (t.startsWith("/")) return { kind: "command" };
  const reply = pickReply(replies, state.last, rnd);
  const left = state.left - 1;
  return {
    kind: "reply",
    reply,
    next: left > 0 ? { left, last: reply } : null,
  };
}
