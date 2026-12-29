"use client";
/**
 * What every edge toy has around it. `ToyDock`: hidden or shown, remembered,
 * and drawn into the window's frame. `ToyFrame`: on the desk beside the
 * window where there is room, otherwise a strip of its own under the text,
 * so it never covers a line; with one button to put things back and one to
 * hide it. Used by the paper pile and, through `EdgeToy`, by all others.
 */
import {
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { viewport } from "@/engine/signals";
import { PixelIcon } from "@/features/os/ui/PixelIcon";
import { useSignal } from "@/features/os/ui/hooks";
import { frameRect } from "@/features/windows/model/frame";
import { useWindows } from "@/features/windows/ui/context";
import type { ToyText } from "../toys/registry";
import css from "./ToyShell.module.css";

/** One answer for all posts: who hides one toy wants to read. */
const KEY = "kazeos.toys";
/** The desk beside the window: the least width a toy needs. */
const ROOM = 150;
/** The desk's floor above the bottom of the screen (Shell `floor`). */
const FLOOR = 58;

function readHidden(): boolean {
  try {
    return localStorage.getItem(KEY) === "hidden";
  } catch {
    return false;
  }
}

function saveHidden(hidden: boolean) {
  try {
    if (hidden) localStorage.setItem(KEY, "hidden");
    else localStorage.removeItem(KEY);
  } catch {
    // Storage is blocked: the choice lasts for this visit.
  }
}

export interface Docked {
  /** Just brought back: the keyboard goes on inside the toy. */
  focus: boolean;
  onHide: () => void;
}

/** Loaded in the browser only (`ssr: false`), so storage is readable. */
export function ToyDock({
  text,
  className = "",
  children,
}: {
  text: ToyText;
  className?: string;
  children: (docked: Docked) => ReactNode;
}) {
  const [hidden, setHidden] = useState(readHidden);
  const [toggled, setToggled] = useState(false);
  /** Gone while another tab is in front, and the toy with it. */
  const [here, setHere] = useState<HTMLElement | null>(null);
  const frame = here?.closest<HTMLElement>(".frame");
  const flip = (next: boolean) => {
    saveHidden(next);
    setToggled(true);
    setHidden(next);
  };
  return (
    <div ref={setHere} className={`${className} noprint`}>
      {hidden ? (
        <button
          type="button"
          className={css.show}
          ref={(el) => {
            if (toggled) el?.focus({ preventScroll: true });
          }}
          onClick={() => flip(false)}
        >
          {text.show}
        </button>
      ) : frame ? (
        createPortal(
          children({ focus: toggled, onHide: () => flip(true) }),
          frame,
        )
      ) : null}
    </div>
  );
}

export function ToyFrame({
  text,
  rootRef,
  docked,
  dirty,
  onReset,
  className = "",
  mark,
  children,
}: {
  text: ToyText;
  rootRef: RefObject<HTMLDivElement | null>;
  docked: Docked;
  /** There is something to put back. */
  dirty: boolean;
  onReset: () => void;
  className?: string;
  /** Extra attributes on the root. */
  mark?: Readonly<Record<`data-${string}`, string>>;
  children: (side: boolean) => ReactNode;
}) {
  const vp = useSignal(viewport);
  const pos = useWindows((s) => s.pos);
  const { focus } = docked;

  const r = frameRect(vp.w, vp.h, true, vp.small);
  const room = vp.w - (pos?.left ?? r.left) - r.width;
  const side = !vp.small && room >= ROOM;
  const place = side
    ? ({
        "--room": `${Math.floor(room)}px`,
        "--down": `${Math.round((pos?.top ?? r.top) + r.height - vp.h + FLOOR)}px`,
      } as CSSProperties)
    : undefined;

  useEffect(() => {
    if (focus)
      rootRef.current
        ?.querySelector<HTMLElement>("button")
        ?.focus({ preventScroll: true });
  }, [focus, rootRef]);

  return (
    <div
      ref={rootRef}
      className={`${css.toy} ${side ? css.side : css.strip} ${className} noprint`}
      style={place}
      role="group"
      aria-label={text.name}
      data-toy
      data-place={side ? "side" : "strip"}
      data-quiet
      {...mark}
    >
      {children(side)}
      <div className={css.tools}>
        <button
          type="button"
          data-hide
          aria-label={text.hide}
          title={text.hide}
          onClick={docked.onHide}
        >
          <PixelIcon name="x" />
        </button>
        <button
          type="button"
          data-reset
          className={dirty ? undefined : css.idle}
          aria-label={text.back}
          title={text.back}
          onClick={onReset}
        >
          <svg
            className="od-icon"
            viewBox="0 0 12 12"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <path
              fill="currentColor"
              d="M4 0h1v2h4v1h1v1h1v5h-1v1H9v1H3V9h5V8h1V5H8V4H5v2H4V5H3V4H2V3H1V2h2V1h1z"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
