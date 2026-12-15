"use client";
/**
 * The popup die (play.js `throwDie` popup): bottom centre, 132 px die. It
 * shows "…" while in the air, then the number and the note ("Oh no." for a
 * 1); it removes itself after 0.9 s (1), 3.6 s (20) or 5.2 s, or on click
 * once landed. On a 1 it is shoved off screen.
 */
import { useEffect, useState } from "react";
import { useEngine } from "@/features/os/ui/hooks";
import { bus } from "@/features/os/model/bus";
import { createDie, type Die } from "../engine/die";
import { dismissPopup, popupLanded, type PopupState } from "../model/dice";
import { noteFor } from "../model/rolls";
import type { DiceCopy } from "../model/copy";

export function PopupDie({ pop, copy }: { pop: PopupState; copy: DiceCopy }) {
  const [landed, setLanded] = useState(false);
  const { hostRef, engineRef } = useEngine<HTMLCanvasElement, null, Die>(
    (canvas) => createDie(canvas),
    null,
  );
  useEffect(() => {
    const die = engineRef.current;
    if (!die) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let alive = true;
    void die.roll(pop.n).then((n) => {
      if (!alive) return;
      setLanded(true);
      popupLanded(pop.id, bus);
      timer = setTimeout(
        () => dismissPopup(pop.id),
        n === 1 ? 900 : n === 20 ? 3600 : 5200,
      );
    });
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [engineRef, pop.id, pop.n]);

  return (
    <div
      className={`dice${pop.shoved ? " shoved" : ""}`}
      role="status"
      data-quiet=""
      onClick={() => {
        if (landed) dismissPopup(pop.id);
      }}
    >
      <canvas ref={hostRef} width={264} height={264} aria-hidden="true" />
      <p>
        <span className="n">{landed ? pop.n : "…"}</span>
        <span className="tx">
          {landed
            ? pop.n === 1
              ? copy.ohNo
              : noteFor(pop.n, copy.notes)
            : copy.inTheAir}
        </span>
      </p>
    </div>
  );
}
