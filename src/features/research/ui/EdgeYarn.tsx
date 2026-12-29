"use client";
/**
 * The yarn beside a post: a small thing for the hands while the eyes read.
 * In the margin where there is one (≥ 1100px), otherwise in the space that
 * already exists between two chapters. It has no text, score or sound,
 * nothing in the post depends on it, and one tap hides it for good. One
 * ball in the page, after the text, so it never interrupts a screen reader.
 */
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import { PixelIcon } from "@/features/os/ui/PixelIcon";
import { createEdgeYarn, type EdgeYarn as Engine } from "../engine/edgeYarn";
import { pickSpot, reactionFor } from "../model/edgeYarn";
import css from "./EdgeYarn.module.css";

export interface EdgeYarnCopy {
  play: string;
  hide: string;
  show: string;
}

const KEY = "kazeos.yarn";
const SIDE = "(min-width: 1100px)";
const STRIP = 44;
/** The road and the contents stay on top of the text. */
const STUCK = 96;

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
    /* private mode: hidden for this page only */
  }
}

const onSide = (fn: () => void) => {
  const m = matchMedia(SIDE);
  m.addEventListener("change", fn);
  return () => m.removeEventListener("change", fn);
};

interface Props {
  copy: EdgeYarnCopy;
  finished: number;
  total: number;
  prose: RefObject<HTMLElement | null>;
}

/** Loaded in the browser only (`ssr: false`), so storage is readable. */
export function EdgeYarn(props: Props) {
  const [hidden, setHidden] = useState(readHidden);
  const [toggled, setToggled] = useState(false);
  const flip = (next: boolean) => {
    saveHidden(next);
    setToggled(true);
    setHidden(next);
  };
  return hidden ? (
    <button
      type="button"
      className={`${css.show} noprint`}
      ref={(el) => {
        if (toggled) el?.focus({ preventScroll: true });
      }}
      onClick={() => flip(false)}
    >
      {props.copy.show}
    </button>
  ) : (
    <Yarn {...props} focus={toggled} onHide={() => flip(true)} />
  );
}

function Yarn({
  copy,
  finished,
  total,
  prose,
  focus,
  onHide,
}: Props & { focus: boolean; onHide: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ballRef = useRef<HTMLButtonElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const side = useSyncExternalStore(
    onSide,
    () => matchMedia(SIDE).matches,
    () => false,
  );
  /** How far along the gaps the ball is, 0…1 (`gap` only). */
  const [along, setAlong] = useState(0);

  const out = side ? finished / Math.max(1, total) : along;
  // Between chapters Alba waits at the very end of the text.
  const shown = !side && along < 1 ? Math.min(finished, total - 1) : finished;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ball = ballRef.current;
    if (!canvas || !ball) return;
    const engine = createEdgeYarn(canvas, ball, {
      side: matchMedia(SIDE).matches,
      out: 0,
      reaction: reactionFor(0, 1),
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.set({
      side,
      out,
      reaction: reactionFor(shown, total),
    });
  }, [side, out, shown, total]);

  useEffect(() => {
    if (focus) ballRef.current?.focus({ preventScroll: true });
  }, [focus]);

  /* between chapters: which gap, and where it is */
  useEffect(() => {
    const root = rootRef.current;
    const text = prose.current;
    const pane = text?.closest<HTMLElement>(".pane");
    if (side || !root || !text || !pane) return;
    let at = 0;
    let last = pane.scrollTop;
    const put = () => {
      const next = text.children[at + 1];
      const box = text.getBoundingClientRect();
      const from = root.offsetParent?.getBoundingClientRect() ?? box;
      const end = next ? next.getBoundingClientRect().top : box.bottom + 52;
      root.style.top = `${end - 48 - from.top}px`;
      root.style.left = `${box.left - from.left}px`;
      root.style.width = `${box.width}px`;
      setAlong(at / Math.max(1, text.children.length - 1));
    };
    const move = () => {
      const down = pane.scrollTop >= last;
      last = pane.scrollTop;
      if (root.querySelector(":focus-visible, [data-held]")) return;
      const view = pane.getBoundingClientRect();
      const tops = [...text.children]
        .slice(1)
        .map((c) => c.getBoundingClientRect().top - 48);
      tops.push(text.getBoundingClientRect().bottom + 4);
      const spot = pickSpot(
        tops.map((top) => ({ top, bottom: top + STRIP })),
        at,
        { top: view.top + STUCK, bottom: view.bottom },
        down,
      );
      if (spot === at) return;
      at = spot;
      put();
    };
    // Opening an answer or a font arriving moves the gaps.
    const ro = new ResizeObserver(put);
    ro.observe(text);
    pane.addEventListener("scroll", move, { passive: true });
    move();
    put();
    return () => {
      ro.disconnect();
      pane.removeEventListener("scroll", move);
      root.removeAttribute("style");
    };
  }, [side, prose]);

  return (
    <div ref={rootRef} className={`${css.yarn} noprint`} data-yarn>
      <div className={css.play}>
        <canvas ref={canvasRef} aria-hidden="true" />
        <button
          ref={ballRef}
          type="button"
          className={css.ball}
          aria-label={copy.play}
        />
      </div>
      <button
        type="button"
        className={css.hide}
        aria-label={copy.hide}
        title={copy.hide}
        onClick={onHide}
      >
        <PixelIcon name="x" />
      </button>
    </div>
  );
}
