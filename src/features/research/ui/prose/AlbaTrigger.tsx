"use client";
/**
 * `:alba[…]{coat=…}` in a post (P-ALBA-34/35, P-POST-14): a dotted phrase
 * that recolours Alba. "a black cat." turns her black ("who is that?"),
 * then back with an offended "No."; the tabby phrase gets "Correct." and a
 * pet pose. `say` replaces her last word. Keyboard: Enter / Space.
 */
import type { KeyboardEvent, ReactNode } from "react";
import { getAlba } from "@/features/alba/model/registry";
import { showCoat } from "@/features/alba/model/coat";
import { useShell } from "@/features/os/ui/shell-context";

/** One pending "turn back" for the whole page (lab.js `mood`). */
let cancelMood: () => void = () => {};

export function AlbaTrigger({
  coat,
  say,
  title,
  children,
}: {
  coat?: string;
  say?: string;
  /** "Show Alba". */
  title?: string;
  children?: ReactNode;
}) {
  const { copy } = useShell();
  const k = coat === "black" || coat === "tabby" ? coat : null;
  if (!k) return <>{children}</>;
  const fire = () => {
    const stage = getAlba();
    if (!stage) return;
    cancelMood();
    const lines = copy.alba.coat;
    cancelMood = showCoat(stage, k, {
      who: lines.black,
      no: say ?? lines.no,
      correct: say ?? lines.correct,
    });
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    fire();
  };
  return (
    <span
      className="coat"
      role="button"
      tabIndex={0}
      title={title}
      data-coat={k}
      onClick={fire}
      onKeyDown={onKey}
    >
      {children}
    </span>
  );
}
