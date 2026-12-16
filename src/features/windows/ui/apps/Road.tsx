"use client";
/**
 * progress.bar (mordor.js `KOS.mordorRoad`, P-VIEW-13…16): walk to Mordor
 * on 50 ms ticks (+0.85 %, +0.16 % between 84 % and 90 %), or take the
 * eagles straight to 100 % (which counts as arriving).
 */
import { useEffect, useRef, useState } from "react";
import type { ShellCopy } from "@/features/os/model/copy";
import { MordorBar, type MordorHandle } from "@/features/mordor/ui/MordorBar";

type Phase = "start" | "keep" | "again";

export function Road({ copy }: { copy: ShellCopy["road"] }) {
  const bar = useRef<MordorHandle>(null);
  const x = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [phase, setPhase] = useState<Phase>("start");
  const [step, setStep] = useState(copy.captions[0]?.text ?? "");

  const line = (p: number) => {
    if (p >= 1) return copy.arrived;
    return copy.captions.find((c) => p < c.below)?.text ?? copy.arrived;
  };
  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  const walk = () => {
    const m = bar.current;
    if (!m) return;
    stop();
    if (x.current >= 1 || m.progress >= 1) {
      x.current = 0;
      m.reset();
    }
    setPhase("keep");
    timer.current = setInterval(() => {
      const p = x.current;
      x.current = Math.min(1, p + (p > 0.84 && p < 0.9 ? 0.0016 : 0.0085));
      bar.current?.set(x.current);
      setStep(line(x.current));
      if (x.current >= 1) stop();
    }, 50);
  };

  const eagles = () => {
    const m = bar.current;
    if (!m) return;
    stop();
    if (m.progress >= 1) m.reset();
    x.current = 1;
    m.fly(1);
    setStep(copy.eaglesCaption);
  };

  return (
    <>
      <h2 tabIndex={-1}>{copy.heading}</h2>
      <div>
        <MordorBar
          ref={bar}
          size="full"
          camps={5}
          name={copy.barName}
          eaglesCount
          onArrive={() => setPhase("again")}
        />
      </div>
      <p className="lead" role="status">
        {step}
      </p>
      <div className="row">
        <button type="button" className="btn main" onClick={walk}>
          {phase === "start"
            ? copy.start
            : phase === "keep"
              ? copy.keep
              : copy.again}
        </button>
        <button type="button" className="btn" onClick={eagles}>
          {copy.eagles}
        </button>
      </div>
    </>
  );
}
