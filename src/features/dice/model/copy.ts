/** Prototype copy for the dice UI. Real copy comes from messages/data. */
import { PROTOTYPE_NOTES, type DiceNotes } from "./rolls";

export interface DiceCopy {
  notes: DiceNotes;
  moonLabel: string;
  ohNo: string;
  inTheAir: string;
  eclipseTitle: string;
  eclipseSmall: string;
  panicLabel: string;
  panicLines: readonly string[];
  panicBody: string;
  panicCounting: string;
  panicDone: string;
  panicFooter: string;
  reboot: string;
}

export const PROTOTYPE_DICE_COPY: DiceCopy = {
  notes: PROTOTYPE_NOTES,
  moonLabel: "Throw the moon. It is a twenty-sided die.",
  ohNo: "Oh no.",
  inTheAir: "The die is in the air.",
  eclipseTitle: "Critical success",
  eclipseSmall: "Natural 20. She is usually smaller than this.",
  panicLabel: "Pretend crash. Press any key to go back.",
  panicLines: [
    "You rolled a 1. Your PR was reverted.",
    "You rolled a 1. Alba deployed on a Friday.",
    "You rolled a 1. The bowl was null.",
    "You rolled a 1. Alba pushed the die off the table, and then pushed to main.",
  ],
  panicBody:
    "*** KazeOS KERNEL PANIC ***  critical_failure: 0x01\nprocess   1 (alba)  state: smug\nwhiskers  0xCAFEBABE   tail 0x000PUFF   paws 4/4 on keyboard\nstack     table → edge → floor → nobody saw anything",
  panicCounting: "Collecting hairballs… {n}%",
  panicDone: "Collecting hairballs… done. Found 37.",
  panicFooter: "Nothing was lost. Everything you opened is still open.",
  reboot: "Reboot",
};
