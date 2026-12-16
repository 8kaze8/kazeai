"use client";
/**
 * The bonus die at the end of every quest window (wm.js `roller`,
 * P-DICE-06): a 96 px D20, "Roll for a bonus note", then "<n>. <note>".
 * Rolls go through the pity rule and count like any other (`rolled`, so a
 * 20 is an eclipse and a 1 a kernel panic).
 */
import { useState } from "react";
import { fill } from "@/content/fill";
import type { Block } from "@/content/blocks";
import { useEngine } from "@/features/os/ui/hooks";
import { bus } from "@/features/os/model/bus";
import { useGame } from "@/features/loot/model/game";
import { createDie, type Die } from "@/features/dice/engine/die";
import { noteFor } from "@/features/dice/model/rolls";

export function BonusDie({ copy }: { copy: Block<"dice.notes"> }) {
  const { hostRef, engineRef } = useEngine<HTMLCanvasElement, null, Die>(
    (c) => createDie(c),
    null,
  );
  const [busy, setBusy] = useState(false);
  const [rolled, setRolled] = useState(false);
  const [text, setText] = useState(copy.bonus.caption);
  const notes = copy.notes.map((n) => [n.upTo, n.text] as const);

  const roll = () => {
    const die = engineRef.current;
    if (!die || die.busy) return;
    setBusy(true);
    setText(copy.bonus.rolling);
    const n = useGame.getState().rollD20();
    void die.roll(n).then((v) => {
      setBusy(false);
      setRolled(true);
      setText(fill(copy.bonus.result, { n: v, note: noteFor(v, notes) }));
      bus.emit("rolled", { n: v, source: "quest", forced: false });
    });
  };

  return (
    <div className="roll">
      <canvas ref={hostRef} width={192} height={192} aria-hidden="true" />
      <button type="button" className="btn" disabled={busy} onClick={roll}>
        {rolled ? copy.bonus.again : copy.bonus.roll}
      </button>
      <p aria-live="polite" className="meta">
        {text}
      </p>
    </div>
  );
}
