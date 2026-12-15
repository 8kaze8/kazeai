/**
 * The coat joke in the blog post (lab.js `coat()`): "a black cat." turns her
 * black ("who is that?"), 2.2 s later she turns back, is offended for 1 s
 * and says "No.". The tabby phrase keeps her tabby: "Correct." + a pet pose.
 */
import { reducedMotion } from "@/engine/signals";
import type { CoatName } from "@/features/os/model/bus";
import type { AlbaStage } from "../engine/stage";

export interface CoatCopy {
  who: string;
  no: string;
  correct: string;
}

export const PROTOTYPE_COAT_COPY: CoatCopy = {
  who: "who is that?",
  no: "No.",
  correct: "Correct.",
};

const CALM = new Set(["sit", "loaf", "groom", "sleep", "pet", "walk", "angry"]);

/** Returns a cancel function (clears the pending revert). */
export function showCoat(
  stage: AlbaStage,
  k: CoatName,
  copy: CoatCopy = PROTOTYPE_COAT_COPY,
): () => void {
  const c = stage.cat;
  const say = (t: string) => stage.fx(t, c.x - 40, c.y - 96 * c.U);
  if (k === "black") {
    stage.recoat("black");
    say(copy.who);
    const id = setTimeout(() => {
      stage.recoat("tabby");
      if (CALM.has(c.state) && !reducedMotion.get()) c.go("angry", 1);
      say(copy.no);
    }, 2200);
    return () => clearTimeout(id);
  }
  stage.recoat("tabby");
  if (CALM.has(c.state)) {
    c.petPose = "sit";
    c.go("pet", 2);
  }
  say(copy.correct);
  return () => {};
}
