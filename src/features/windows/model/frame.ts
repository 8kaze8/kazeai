/**
 * Where the window sits (wm.js `build`, P-WM-12). The same numbers are
 * expressed in CSS (`.frame` in shell.css) so the server-rendered window is
 * already in place; this module gives the window manager and Alba the frame
 * rect without reading the DOM.
 */
export interface FrameRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Desktop bottom bar (strip) height; mobile: strip + nav. */
const BOT_DESKTOP = 56;
const MOBILE_TOP = 172;
const MOBILE_NAV = 64;
/** On phones a post's window rises by this much as you read, up to the top
 *  bar (`--rise` in shell.css: MOBILE_TOP − `--bar`). */
export const MOBILE_RISE = 124;

/** A phone on its side (and any window this short): a post's window starts
 *  right under the top bar, so the text gets the height (shell.css). */
export const LOW_MAX = 480;
const BAR = 48;

/** Share of the free horizontal space left of the window (`KOS.winSide`). */
export const WIN_SIDE = 0.4;

export function frameTop(vh: number, read: boolean): number {
  if (read && vh <= LOW_MAX) return BAR;
  if (read) return vh > 820 ? 152 : vh > 700 ? 132 : 100;
  return vh > 820 ? 200 : vh > 700 ? 150 : 110;
}

/** The default (undragged) frame rect for a viewport. */
export function frameRect(
  vw: number,
  vh: number,
  read: boolean,
  small: boolean,
): FrameRect {
  if (small) {
    return {
      left: 0,
      top: MOBILE_TOP,
      width: vw,
      height: vh - MOBILE_TOP - MOBILE_NAV,
    };
  }
  const width = Math.min(read ? 1000 : 900, vw - 32);
  const top = frameTop(vh, read);
  return {
    left: Math.round((vw - width) * WIN_SIDE),
    top,
    width,
    height: Math.min(
      read ? 980 : 760,
      vh - top - (top === BAR ? 0 : 16) - BOT_DESKTOP,
    ),
  };
}

/** Drag clamp: the frame stays at least partly on screen. */
export function clampDrag(
  x: number,
  y: number,
  width: number,
  vw: number,
  vh: number,
): { left: number; top: number } {
  return {
    left: Math.max(120 - width, Math.min(vw - 120, x)),
    top: Math.max(74, Math.min(vh - 120, y)),
  };
}

/** Re-clamp a dragged frame after a resize (wm.js resize handler). */
export function clampResize(
  left: number,
  top: number,
  width: number,
  vw: number,
  vh: number,
): { left: number; top: number } {
  return {
    left: Math.max(16, Math.min(left, vw - width - 16)),
    top: Math.max(74, Math.min(top, vh - 200)),
  };
}
