"use client";
/**
 * Medi AI: "Two days, one slider" (quests2.js `V.medi`, P-QME-02/03). The
 * hour of a 48-hour ideathon sets the sky outside and the caption; "Play
 * the weekend" runs it at 240 ms an hour (20 ms under reduced motion).
 */
import { useEffect, useRef, useState } from "react";
import { fill } from "@/content/fill";
import type { DemoContent } from "@/content/demo";
import { reducedMotion } from "@/engine/signals";
import type { DemoProps } from "../registry";
import { ctxOf, useDemoScope } from "../shared";
import { captionAt, paintSky, SKY_H, SKY_W } from "./model";

type Content = DemoContent<"medi">;

export function MediDemo({ demo }: DemoProps) {
  if (demo.demoKey !== "medi") return null;
  return <Medi content={demo.content} />;
}

function Medi({ content }: { content: Content }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [h, setH] = useState(0);
  const stopRef = useRef<(() => void) | null>(null);
  const scope = useDemoScope(() => {
    stopRef.current = null;
  });
  const total = content.hours;

  useEffect(() => {
    const x = ctxOf(canvas.current);
    if (x) paintSky(x, h, total);
  }, [h, total]);

  const stop = () => {
    stopRef.current?.();
    stopRef.current = null;
  };

  const play = () => {
    const s = scope.current;
    if (!s) return;
    stop();
    let n = 0;
    setH(0);
    stopRef.current = s.interval(
      () => {
        n = Math.min(total, n + 1);
        setH(n);
        if (n >= total) stop();
      },
      reducedMotion.get() ? 20 : 240,
    );
  };

  const [before, after = ""] = content.hourLabel.split("{h}");
  return (
    <>
      <h2 className="h3">{content.heading}</h2>
      <div className="lab">
        <canvas
          ref={canvas}
          className="sky48"
          width={SKY_W}
          height={SKY_H}
          role="img"
          aria-label={content.canvasLabel}
        />
        <label htmlFor="medi-hr">
          {fill(before ?? "", { total })}
          <b>{h}</b>
          {fill(after, { total })}
        </label>
        <input
          id="medi-hr"
          type="range"
          min={0}
          max={total}
          value={h}
          onChange={(e) => {
            stop();
            setH(Number(e.target.value));
          }}
        />
        <p role="status" style={{ minHeight: "3.2em" }}>
          {captionAt(content.captions, h)}
        </p>
        <div className="row" style={{ marginTop: 8 }}>
          <button type="button" className="btn" onClick={play}>
            {content.play}
          </button>
        </div>
        <p className="note">{content.note}</p>
      </div>
    </>
  );
}
