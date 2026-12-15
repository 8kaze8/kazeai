"use client";
/** Renders whatever the dice are doing: the popup die, the eclipse, the
 *  kernel panic. Mount once in the shell. */
import { useDiceUi } from "../model/dice";
import { PROTOTYPE_DICE_COPY, type DiceCopy } from "../model/copy";
import { PopupDie } from "./PopupDie";
import { Eclipse } from "./Eclipse";
import { PanicScreen } from "./PanicScreen";

export function DiceLayer({ copy = PROTOTYPE_DICE_COPY }: { copy?: DiceCopy }) {
  const popup = useDiceUi((s) => s.popup);
  const eclipse = useDiceUi((s) => s.eclipse);
  const panic = useDiceUi((s) => s.panic);
  return (
    <>
      {popup ? <PopupDie key={popup.id} pop={popup} copy={copy} /> : null}
      {eclipse !== null ? <Eclipse key={eclipse} copy={copy} /> : null}
      {panic !== null ? <PanicScreen key={panic} copy={copy} /> : null}
    </>
  );
}
