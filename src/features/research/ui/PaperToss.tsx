"use client";
/**
 * The paper pile beside the AI slop post: 16 pages to grab, crumple and
 * throw at a bin while reading. No score, no text, no sound, and one tap
 * hides it for good. On the desk beside the window where there is room,
 * otherwise a strip of its own under the text, so it never covers a line.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { fill } from "@/content/fill";
import { viewport } from "@/engine/signals";
import { PixelIcon } from "@/features/os/ui/PixelIcon";
import { useSignal } from "@/features/os/ui/hooks";
import { frameRect } from "@/features/windows/model/frame";
import { useWindows } from "@/features/windows/ui/context";
import {
  createPaperToss,
  type PaperCount,
  type PaperToss as Engine,
} from "../engine/paperToss";
import { PAGES } from "../model/paperToss";
import css from "./PaperToss.module.css";

export interface PaperCopy {
  name: string;
  /** "{n}": pages left on the pile. */
  pile: string;
  again: string;
  /** "{n}": pages in the bin. */
  bin: string;
  back: string;
  hide: string;
  show: string;
}

const KEY = "kazeos.papers";
/** The desk beside the window: the least width a throw needs. */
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

/** Loaded in the browser only (`ssr: false`), so storage is readable. */
export function PaperToss({ copy }: { copy: PaperCopy }) {
  const [hidden, setHidden] = useState(readHidden);
  const [toggled, setToggled] = useState(false);
  /** Gone while another tab is in front, and the pile with it. */
  const [here, setHere] = useState<HTMLElement | null>(null);
  const frame = here?.closest<HTMLElement>(".frame");
  const flip = (next: boolean) => {
    saveHidden(next);
    setToggled(true);
    setHidden(next);
  };
  return (
    <div ref={setHere} className="noprint">
      {hidden ? (
        <button
          type="button"
          className={css.show}
          ref={(el) => {
            if (toggled) el?.focus({ preventScroll: true });
          }}
          onClick={() => flip(false)}
        >
          {copy.show}
        </button>
      ) : frame ? (
        createPortal(
          <Pile copy={copy} focus={toggled} onHide={() => flip(true)} />,
          frame,
        )
      ) : null}
    </div>
  );
}

function Pile({
  copy,
  focus,
  onHide,
}: {
  copy: PaperCopy;
  focus: boolean;
  onHide: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const [count, setCount] = useState<PaperCount>({ pile: PAGES, bin: 0 });
  const vp = useSignal(viewport);
  const pos = useWindows((s) => s.pos);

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
    const root = rootRef.current;
    const pile = root?.querySelector<HTMLButtonElement>("[data-pile]");
    const bin = root?.querySelector<HTMLButtonElement>("[data-bin]");
    const binBack = root?.querySelector<HTMLCanvasElement>("[data-back]");
    if (!root || !pile || !bin || !binBack) return;
    const pages = [...root.querySelectorAll<HTMLButtonElement>("[data-page]")];
    const engine = createPaperToss(
      { root, pile, bin, binBack, pages },
      setCount,
    );
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (focus)
      rootRef.current
        ?.querySelector<HTMLElement>("[data-pile]")
        ?.focus({ preventScroll: true });
  }, [focus]);

  const pileName = count.pile ? fill(copy.pile, { n: count.pile }) : copy.back;
  return (
    <div
      ref={rootRef}
      className={`${css.toy} ${side ? css.side : css.strip} noprint`}
      style={place}
      role="group"
      aria-label={copy.name}
      data-paper={side ? "side" : "strip"}
      data-quiet
    >
      {side ? <i className={css.shelf} /> : null}
      <canvas data-back className={css.back} aria-hidden="true" />
      <button
        type="button"
        data-pile
        className={css.pile}
        aria-label={pileName}
        title={pileName}
      >
        <canvas aria-hidden="true" />
      </button>
      {Array.from({ length: PAGES }, (_, i) => (
        <button
          key={i}
          type="button"
          data-page
          data-at="pile"
          inert
          tabIndex={-1}
          className={css.page}
          aria-label={copy.again}
        >
          <span>
            <canvas aria-hidden="true" />
          </span>
        </button>
      ))}
      <button
        type="button"
        data-bin
        className={css.bin}
        aria-label={fill(copy.bin, { n: count.bin })}
        aria-disabled={!count.bin}
      >
        <canvas aria-hidden="true" />
      </button>
      <div className={css.tools}>
        <button
          type="button"
          aria-label={copy.hide}
          title={copy.hide}
          onClick={onHide}
        >
          <PixelIcon name="x" />
        </button>
        <button
          type="button"
          className={count.pile < PAGES ? undefined : css.idle}
          aria-label={copy.back}
          title={copy.back}
          onClick={() => engineRef.current?.reset()}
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
