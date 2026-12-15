/** Canvas helpers. */

/** Device pixel ratio capped at 2 (performance budget). */
export const cappedDpr = (): number =>
  typeof devicePixelRatio === "number"
    ? Math.min(2, Math.max(1, devicePixelRatio))
    : 1;

/** `getContext("2d")` that narrows instead of asserting. */
export function ctx2d(
  canvas: HTMLCanvasElement,
  opts?: CanvasRenderingContext2DSettings,
): CanvasRenderingContext2D {
  const c = canvas.getContext("2d", opts);
  if (!c) throw new Error("2D canvas context unavailable");
  return c;
}

/** A detached canvas (scratch buffers, cached sprites). */
export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}
