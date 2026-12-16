"use client";
/**
 * Casper's constellation on the Roof (P-DEC-14). A few stars among the
 * sky's stars; looked at (hover, focus) their lines fade in and a white
 * cat sits there, one blue eye, one amber. A real button: pressing it
 * shows one quiet line for a few seconds, and the first time grants the
 * curio. It also lets Alba come and look up at him now and then.
 *
 * Plain SVG and CSS transitions: nothing here runs per frame.
 */
import { useEffect, useRef, useState } from "react";
import type { Block } from "@/content/blocks";
import { getAlba } from "@/features/alba/model/registry";
import { grantTrigger } from "@/features/loot/model/loot";
import { bus } from "@/features/os/model/bus";
import { getShellBridge } from "@/features/os/model/shell-bridge";
import { useShell } from "@/features/os/ui/shell-context";
import { createStargaze } from "../engine/gaze";
import {
  CAPTION_FADE_MS,
  CAPTION_MS,
  linesPath,
  STARS,
  VIEW,
  type StarKind,
} from "../model/stars";
import s from "./casper.module.css";

const PATH = linesPath();
/** Star size per kind (drawing units). */
const SIZE: Record<StarKind, number> = {
  star: 3,
  bright: 4,
  eyeBlue: 4,
  eyeAmber: 4,
};
const CLS: Record<StarKind, string | undefined> = {
  star: s.star,
  bright: s.bright,
  eyeBlue: s.blue,
  eyeAmber: s.amber,
};

type Phase = "off" | "on" | "fading";

export function Constellation({ copy }: { copy: Block<"roof.casper"> }) {
  const { catalog } = useShell();
  const [phase, setPhase] = useState<Phase>("off");
  const btnRef = useRef<HTMLButtonElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const press = () => {
    clear();
    setPhase("on");
    grantTrigger(bus, "casper", catalog);
    timers.current.push(
      setTimeout(() => {
        setPhase("fading");
        timers.current.push(setTimeout(() => setPhase("off"), CAPTION_FADE_MS));
      }, CAPTION_MS),
    );
  };

  useEffect(() => {
    const gaze = createStargaze({
      stage: getAlba,
      stars: () => {
        const b = btnRef.current;
        if (!b || getShellBridge()?.floor() !== 0) return null;
        const r = b.getBoundingClientRect();
        if (!r.width) return null;
        return {
          left: r.left,
          right: r.right,
          bottom: r.bottom,
          x: r.left + r.width / 2,
          y: r.top + r.height * 0.3,
        };
      },
      wall: () => {
        const w = document.querySelector(".wordwall .ww-btn");
        const r = w?.getBoundingClientRect();
        return r?.width ? { left: r.left, right: r.right } : null;
      },
    });
    return () => {
      gaze.destroy();
      timers.current.forEach(clearTimeout);
    };
  }, []);

  return (
    <div className={`casper ${s.casper}`} data-quiet="">
      <button
        ref={btnRef}
        type="button"
        className={`casper-btn ${s.btn}`}
        aria-label={copy.label}
        data-on={phase === "on" ? "" : undefined}
        onClick={press}
      >
        <svg
          className={s.sky}
          viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
          aria-hidden="true"
          focusable="false"
        >
          <path className={s.lines} d={PATH} />
          {STARS.map((t) => {
            const z = SIZE[t.kind];
            const eye = t.kind === "eyeBlue" || t.kind === "eyeAmber";
            return (
              <g key={t.id} className={CLS[t.kind]}>
                {eye ? (
                  <rect
                    className={s.halo}
                    x={t.x - 5}
                    y={t.y - 5}
                    width={10}
                    height={10}
                  />
                ) : null}
                <rect
                  x={t.x - z / 2}
                  y={t.y - z / 2}
                  width={z}
                  height={z}
                  shapeRendering="crispEdges"
                />
              </g>
            );
          })}
        </svg>
      </button>
      <p className={`casper-cap ${s.cap}`} role="status" data-phase={phase}>
        {phase === "off" ? "" : copy.line}
      </p>
    </div>
  );
}
