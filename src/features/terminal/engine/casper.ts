/**
 * `casper` (P-DEC-14): a white Van cat drawn in letters, a line at a time,
 * his blue and amber eyes and pink nose in colour; then one line for him,
 * and a dim note that he is listening (the listening itself is the
 * terminal's: `model/casper.ts`). Reduced motion draws him at once.
 */
import { casperArt } from "../model/casper";
import { span } from "./dom";
import type { TermCtx } from "./types";

/** Between two lines of the drawing, ms: slow, gentle. */
export const LINE_MS = 130;

export async function drawCasper(ctx: TermCtx): Promise<void> {
  const copy = ctx.deps.data.casper;
  const still = ctx.deps.still();
  const lines = casperArt();
  const p = ctx.out("", "art casper-art");
  p.setAttribute("role", "img");
  p.setAttribute("aria-label", copy.terminal.drawing);
  p.style.minHeight = `${lines.length * 1.2}em`;
  const down = () => {
    ctx.log.scrollTop = ctx.log.scrollHeight;
  };
  for (const [i, line] of lines.entries()) {
    if (i) p.append("\n");
    for (const piece of line)
      p.append(piece.color ? span(`c-${piece.color}`, piece.text) : piece.text);
    down();
    if (!still) await ctx.wait(LINE_MS);
  }
  p.style.minHeight = "";
  if (!still) await ctx.wait(600);
  ctx.out(copy.line, "casper-line");
  if (!still) await ctx.wait(400);
  ctx.out(copy.terminal.listening, "dim");
}
