"use client";
/**
 * `:::without-ai{work=…}` around a paragraph, and `::without-ai` in the last
 * chapter: the game of the creative-tech trends post (model/withoutAi.ts).
 * Beside the paragraph stands a small drawing of the work it tells about;
 * the reader pulls the AI's part off (drag, tap, Enter) and sees what is
 * left. The last chapter lines all five up as the reader left them.
 *
 * The drawings are server-rendered, so nothing jumps and without JS they are
 * plain pictures. Reading brings the next one: there is no scroll code.
 */
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { ReactNode } from "react";
import { useLocale } from "@/i18n/link";
import { isWorkId, WORK_IDS, WORKS, type WorkId } from "../../model/withoutAi";
import { useWithoutAi } from "../../model/withoutAiStore";
import { gameText } from "../../model/withoutAiText";
import css from "./WithoutAi.module.css";
import { ART } from "./WithoutAiArt";

/** How far (px) a drag must go for the part to come off. */
const PULL = 32;
/** Less than this is a tap. */
const SLOP = 5;

function Drawing({ id, line }: { id: WorkId; line: "left" | "outcome" }) {
  const ready = useWithoutAi((s) => s.ready);
  const off = useWithoutAi((s) => s.off[id] ?? false);
  const setOff = useWithoutAi((s) => s.setOff);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const from = useRef<{ x: number; y: number } | null>(null);
  /** The click that ends a drag is not a tap. */
  const dragged = useRef(false);
  /** Only the drawing in use speaks: the same work is on the page twice. */
  const [live, setLive] = useState(false);
  const { copy, outcomes, works } = gameText(useLocale());
  const work = works[id];
  const art = ART[id];

  const move = (e: PointerEvent<HTMLButtonElement>) => {
    if (!from.current) return;
    const d = { x: e.clientX - from.current.x, y: e.clientY - from.current.y };
    if (!dragged.current && Math.hypot(d.x, d.y) < SLOP) return;
    if (!dragged.current) e.currentTarget.setPointerCapture(e.pointerId);
    dragged.current = true;
    // The part moves in the drawing's own units, under the finger.
    const k = 168 / e.currentTarget.clientWidth;
    setDrag({ x: d.x * k, y: d.y * k });
  };
  const drop = (e: PointerEvent<HTMLButtonElement>) => {
    const at = from.current;
    from.current = null;
    setDrag(null);
    if (!at || !dragged.current) return;
    if (Math.hypot(e.clientX - at.x, e.clientY - at.y) >= PULL)
      setOff(id, true);
  };

  const text = !off
    ? line === "left"
      ? copy.cue
      : copy.cueShort
    : line === "left"
      ? work.left
      : outcomes[WORKS[id].outcome];

  return (
    <>
      <button
        type="button"
        className={css.art}
        data-work={id}
        aria-pressed={off}
        aria-label={`${copy.pull}: ${work.name}`}
        disabled={!ready}
        onFocus={() => setLive(true)}
        onBlur={() => setLive(false)}
        onPointerDown={(e) => {
          dragged.current = false;
          if (!off && e.isPrimary && e.button === 0)
            from.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={move}
        onPointerUp={drop}
        onPointerCancel={() => {
          from.current = null;
          dragged.current = false;
          setDrag(null);
        }}
        onClick={() => {
          if (!dragged.current) setOff(id, !off);
          dragged.current = false;
        }}
      >
        <svg viewBox="0 0 168 126" aria-hidden="true" focusable="false">
          {art.kept}
          {/* where the part goes back */}
          <rect className={css.slot} x="152" y="46" width="14" height="32" />
          {art.on ? <g className={css.on}>{art.on}</g> : null}
          {art.bare ? <g className={css.bare}>{art.bare}</g> : null}
          <g
            className={css.ai}
            data-held={drag ? "" : undefined}
            style={
              drag
                ? { transform: `translate(${drag.x}px, ${drag.y}px)` }
                : undefined
            }
          >
            {art.ai}
            {/* the tab to pull it by */}
            <path className={css.tab} d="M150 45H167V79H150Z" />
            <path
              className={css.grip}
              d="M157 52h4v4h-4z M157 60h4v4h-4z M157 68h4v4h-4z"
            />
          </g>
        </svg>
      </button>
      <p className={css.name}>{work.name}</p>
      <p className={css.line} aria-live={live ? "polite" : "off"}>
        {ready ? text : null}
      </p>
    </>
  );
}

/** Hide or show every drawing; the text under the button stays in place. */
function Toggle({ hidden }: { hidden: boolean }) {
  const setHidden = useWithoutAi((s) => s.setHidden);
  const { copy } = gameText(useLocale());
  return (
    <button
      type="button"
      className={css.toggle}
      onClick={(e) => {
        const box = e.currentTarget.closest<HTMLElement>(`.${css.box}`);
        const pane = e.currentTarget.closest<HTMLElement>(".pane");
        const before = box?.getBoundingClientRect().bottom ?? 0;
        setHidden(!hidden);
        requestAnimationFrame(() => {
          if (!box || !pane) return;
          pane.scrollTop += box.getBoundingClientRect().bottom - before;
          // The button may have gone with the drawing.
          if (
            !document.activeElement ||
            document.activeElement === document.body
          )
            box.focus({ preventScroll: true });
        });
      }}
    >
      {hidden ? copy.show : copy.hide}
    </button>
  );
}

export function WithoutAi({
  work,
  children,
}: {
  work?: string;
  children?: ReactNode;
}) {
  const ready = useWithoutAi((s) => s.ready);
  const hidden = useWithoutAi((s) => s.hidden);
  const init = useWithoutAi((s) => s.init);
  const { works } = gameText(useLocale());
  useEffect(init, [init]);

  if (isWorkId(work)) {
    return (
      <div className={css.box} tabIndex={-1}>
        {hidden ? null : (
          <figure className={css.note} aria-label={works[work].name}>
            <Drawing id={work} line="left" />
            {ready ? <Toggle hidden={false} /> : null}
          </figure>
        )}
        {children}
      </div>
    );
  }
  return (
    <div className={`${css.box} ${css.end}`} tabIndex={-1}>
      {hidden ? null : (
        <ul className={css.row}>
          {WORK_IDS.map((id) => (
            <li key={id}>
              <Drawing id={id} line="outcome" />
            </li>
          ))}
        </ul>
      )}
      {ready ? <Toggle hidden={hidden} /> : null}
    </div>
  );
}
