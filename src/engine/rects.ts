/**
 * Cached layout reads. A `Measured<T>` runs its `measure()` (which may call
 * getBoundingClientRect) only after something invalidated it: a window
 * resize, any scroll, a font load, a ResizeObserver hit on a watched element,
 * or an explicit `invalidate()` (e.g. the bus `layout` event after a window
 * moved or a CSS transition ended). Never once per frame.
 */
import type { Scope } from "./lifecycle";

export interface Measured<T> {
  get(): T;
  invalidate(): void;
  /** Also invalidate when this element resizes. */
  watch(el: Element): void;
}

export function measured<T>(scope: Scope, measure: () => T): Measured<T> {
  let dirty = true;
  let value: T | undefined;
  let has = false;
  const invalidate = () => {
    dirty = true;
  };
  if (typeof window !== "undefined") {
    scope.listen(window, "resize", invalidate, { passive: true });
    scope.listen(document, "scroll", invalidate, {
      passive: true,
      capture: true,
    });
    const fonts = document.fonts as FontFaceSet | undefined;
    if (fonts && "addEventListener" in fonts) {
      scope.listen(fonts, "loadingdone", invalidate);
    }
  }
  let ro: ResizeObserver | null = null;
  return {
    get() {
      if (dirty || !has) {
        value = measure();
        has = true;
        dirty = false;
      }
      return value as T;
    },
    invalidate,
    watch(el) {
      if (typeof ResizeObserver === "undefined") return;
      if (!ro) {
        ro = new ResizeObserver(invalidate);
        const r = ro;
        scope.add(() => r.disconnect());
      }
      ro.observe(el);
    },
  };
}
