"use client";
/**
 * The kernel panic (play.js `KOS.panic`): a pretend crash after a natural 1.
 * Any key (not a modifier, captured and swallowed) or any click after
 * 350 ms goes back; focus returns where it was; `reboot` follows.
 */
import { useEffect, useRef, useState } from "react";
import { bus } from "@/features/os/model/bus";
import { closePanic } from "../model/dice";
import type { DiceCopy } from "../model/copy";

let headline = 0;
const MODIFIERS = new Set(["Shift", "Control", "Alt", "Meta"]);

export function PanicScreen({ copy }: { copy: DiceCopy }) {
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const [title] = useState(
    () =>
      copy.panicLines[headline++ % Math.max(1, copy.panicLines.length)] ?? "",
  );
  const [n, setN] = useState(0);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const back =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    btn.current?.focus();
    let count = 0;
    const id = setInterval(() => {
      count = Math.min(100, count + ((3 + Math.random() * 9) | 0));
      setN(count);
    }, 110);
    const born = performance.now();
    let done = false;
    const out = (e?: Event) => {
      if (e instanceof KeyboardEvent) {
        if (MODIFIERS.has(e.key)) return;
        e.preventDefault();
        e.stopPropagation();
      }
      if (done || performance.now() - born < 350) return;
      done = true;
      clearInterval(id);
      closePanic();
      if (back?.isConnected) back.focus({ preventScroll: true });
      bus.emit("reboot", {});
    };
    el.addEventListener("click", out);
    addEventListener("keydown", out, true);
    return () => {
      clearInterval(id);
      el.removeEventListener("click", out);
      removeEventListener("keydown", out, true);
    };
  }, []);

  return (
    <div
      ref={root}
      className="panic"
      role="alertdialog"
      aria-modal="true"
      aria-label={copy.panicLabel}
    >
      <pre className="cat" aria-hidden="true">
        {" /\\_/\\\n( x.x )\n > ^ <"}
      </pre>
      <h2>{title}</h2>
      <pre>{copy.panicBody}</pre>
      <pre>
        {n < 100
          ? copy.panicCounting.replace("{n}", String(n))
          : copy.panicDone}
      </pre>
      <pre>{copy.panicFooter}</pre>
      <button ref={btn} type="button" className="btn">
        {copy.reboot}
      </button>
    </div>
  );
}
