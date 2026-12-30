"use client";
/** Phones: the tags wait behind one button (`.rl-tags` in lab.css). On wider
 *  screens the button is not there and the tags always are. */
import { useState } from "react";

export function LabFilter({ label }: { label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <button
      type="button"
      className="filt-btn"
      aria-expanded={open}
      aria-controls="lab-tags"
      onClick={() => setOpen(!open)}
    >
      {label}
    </button>
  );
}
