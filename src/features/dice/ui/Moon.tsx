"use client";
/**
 * The moon is a D20 (v2-b-wild.html `.moon`, `throwMoon`, `skin`, `spin`).
 * A fixed button with a real projected icosahedron on a 172 px canvas. It
 * idles with a slow wobble (~11 fps, paused off screen and in reduced
 * motion), hops and rolls when thrown, shows the result caption and can wear
 * an ad (`moon` bus event) on its faces. Alba's shout spins it (not a roll).
 */
import { useEffect, useRef, useState } from "react";
import { onFrame } from "@/engine/scheduler";
import { reducedMotion } from "@/engine/signals";
import { useBusEvent, useEngine } from "@/features/os/ui/hooks";
import { bus } from "@/features/os/model/bus";
import { useGame } from "@/features/loot/model/game";
import { createDie, type Die } from "../engine/die";
import { registerMoon, throwDie, useDiceUi } from "../model/dice";
import { noteFor } from "../model/rolls";
import { PROTOTYPE_DICE_COPY, type DiceCopy } from "../model/copy";

const lerpRgb = (a: readonly number[], b: readonly number[], t: number) =>
  `rgb(${a.map((v, i) => (v + ((b[i] ?? v) - v) * t) | 0).join(",")})`;

interface Caption {
  key: number;
  n: number;
  text: string;
}

export interface MoonProps {
  /** The moon takes throws only on Roof/Desk (false = popup die instead). */
  active?: boolean;
  copy?: DiceCopy;
}

export function Moon({ active = true, copy = PROTOTYPE_DICE_COPY }: MoonProps) {
  const btn = useRef<HTMLButtonElement>(null);
  const ad = useRef<CanvasImageSource | null>(null);
  const until = useRef(0);
  const activeRef = useRef(active);
  const [cap, setCap] = useState<Caption | null>(null);

  const { hostRef, engineRef } = useEngine<HTMLCanvasElement, null, Die>(
    (canvas) => {
      const die: Die = createDie(canvas, {
        face: (l, hot) =>
          hot
            ? "#f1fffb"
            : lerpRgb([27, 74, 72], [143, 240, 230], Math.min(1, l * 1.15)),
        line: "#12302f",
        thin: 110,
        num: (hot) => (hot ? "#06201f" : "#12302f"),
        hide: () => !!ad.current && !die.busy,
      });
      return die;
    },
    null,
  );

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  /* the ad, painted onto the faces (centre 66 %, 90 % opacity, pixelated) */
  const skin = (canvas: HTMLCanvasElement) => {
    const img = ad.current;
    if (!img) return;
    const x = canvas.getContext("2d");
    if (!x) return;
    const W = canvas.width;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.save();
    x.globalCompositeOperation = "source-atop";
    x.globalAlpha = 0.9;
    x.imageSmoothingEnabled = false;
    const s = W * 0.66;
    x.drawImage(img, (W - s) / 2, (W - s) / 2, s, s);
    x.restore();
  };

  /* idle wobble, redrawn every ~90 ms */
  useEffect(() => {
    const el = btn.current;
    if (!el) return;
    let lt = 0;
    let restDrawn = false;
    return onFrame(
      (_dt, t) => {
        const die = engineRef.current;
        const canvas = hostRef.current;
        if (
          !die ||
          !canvas ||
          die.busy ||
          die.spinning ||
          t <= until.current ||
          t - lt <= 90
        )
          return;
        lt = t;
        if (reducedMotion.get()) {
          if (restDrawn) return;
          restDrawn = true;
          die.idle(0);
        } else {
          restDrawn = false;
          die.idle(t / 1000);
        }
        skin(canvas);
      },
      { element: el },
    );
  }, [engineRef, hostRef]);

  /* throws */
  useEffect(() => {
    let capKey = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const throwMoon = (forced: number | undefined): Promise<number> | null => {
      if (!activeRef.current) return null;
      const die = engineRef.current;
      const el = btn.current;
      if (!die || !el) return null;
      if (die.busy || useDiceUi.getState().eclipse !== null)
        return Promise.resolve(0);
      setCap(null);
      el.classList.remove("hop");
      void el.offsetWidth;
      el.classList.add("hop");
      until.current = 1e15;
      const n = useGame.getState().rollD20(forced);
      bus.emit("roll", { source: "moon" });
      return die.roll(n).then((v) => {
        until.current = performance.now() + 4200;
        const key = ++capKey;
        if (v !== 20)
          setCap({
            key,
            n: v,
            text: v === 1 ? copy.ohNo : noteFor(v, copy.notes),
          });
        const id = setTimeout(
          () => {
            timers.delete(id);
            setCap((c) => (c && c.key === key ? null : c));
          },
          v === 1 ? 600 : 5200,
        );
        timers.add(id);
        bus.emit("rolled", {
          n: v,
          source: "moon",
          forced: forced !== undefined,
        });
        return v;
      });
    };
    const off = registerMoon(throwMoon);
    return () => {
      off();
      timers.forEach(clearTimeout);
    };
  }, [copy, engineRef]);

  useBusEvent("moon", ({ image }) => {
    ad.current = image;
    const die = engineRef.current;
    const canvas = hostRef.current;
    if (die && canvas && !die.busy) {
      die.idle(reducedMotion.get() ? 0 : performance.now() / 1000);
      skin(canvas);
    }
  });

  const shake = () => {
    const c = hostRef.current;
    if (!c) return;
    c.classList.remove("quake");
    void c.offsetWidth;
    c.classList.add("quake");
  };
  useBusEvent("quake", shake);
  // the terminal's `rm -rf` and hackkaze's unplugged router (P-HEAD-10)
  useBusEvent("router", shake);
  useBusEvent("rmrf", shake);
  // P-DEC-11: Alba's shout spins the moon (a shove, not a roll: no number,
  // no loot; nothing under reduced motion)
  useBusEvent("shout", ({ dir }) => {
    const die = engineRef.current;
    const c = hostRef.current;
    if (!die || !c || die.busy || reducedMotion.get()) return;
    c.classList.add("spinning");
    void die
      .spin({ dir, after: () => skin(c) })
      .then(() => c.classList.remove("spinning"));
  });

  return (
    <>
      <button
        ref={btn}
        type="button"
        className="moon"
        aria-label={copy.moonLabel}
        onClick={() => void throwDie()}
      >
        <canvas ref={hostRef} width={172} height={172} aria-hidden="true" />
      </button>
      {cap ? (
        <div key={cap.key} className="mooncap" role="status">
          <b>{cap.n}</b>
          {cap.text}
        </div>
      ) : null}
    </>
  );
}
