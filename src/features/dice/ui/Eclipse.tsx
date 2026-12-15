"use client";
/**
 * Natural 20 (v2-b-wild.html `KOS.hooks.success`): an eclipse, and something
 * very large sits down in front of it. Alba's real sit pose at ×2.2,
 * recoloured black with an amber rim and eyes; confetti at 0.7 s; click or
 * 3.4 s to dismiss, and then she does a backflip.
 */
import { useEffect, useRef } from "react";
import { bus } from "@/features/os/model/bus";
import { renderAlbaStill } from "@/features/alba/engine/still";
import { party } from "../engine/party";
import { dismissEclipse } from "../model/dice";
import type { DiceCopy } from "../model/copy";

/** The giant silhouette: rim and eye pixels → amber, the rest → night. */
export function eclipseSilhouette(): HTMLCanvasElement {
  const s = renderAlbaStill({ pose: "sit", scale: 2.2 });
  const c = document.createElement("canvas");
  c.width = s.w;
  c.height = s.h;
  const x = c.getContext("2d");
  if (!x) return c;
  x.drawImage(s.canvas, -s.x, -s.y);
  const im = x.getImageData(0, 0, c.width, c.height);
  const d = im.data;
  for (let i = 0; i < d.length; i += 4)
    if (d[i + 3]) {
      const rim = d[i] === 37 && d[i + 1] === 244;
      const eye = d[i] === 185 && d[i + 1] === 165;
      const q = rim || eye ? [255, 192, 97] : [5, 9, 10];
      d[i] = q[0] ?? 0;
      d[i + 1] = q[1] ?? 0;
      d[i + 2] = q[2] ?? 0;
    }
  x.putImageData(im, 0, 0);
  return c;
}

export function Eclipse({ copy }: { copy: DiceCopy }) {
  const root = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = root.current;
    const at = slot.current;
    if (!el || !at) return;
    const c = eclipseSilhouette();
    c.setAttribute("aria-hidden", "true");
    at.replaceWith(c);
    let confetti: { destroy(): void } | null = null;
    const t1 = setTimeout(() => (confetti = party(220)), 700);
    let gone = false;
    const out = () => {
      if (gone) return;
      gone = true;
      dismissEclipse();
      bus.emit("alba:trick", {});
    };
    const t2 = setTimeout(out, 3400);
    el.addEventListener("click", out);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      el.removeEventListener("click", out);
      confetti?.destroy();
      c.replaceWith(at);
    };
  }, []);
  return (
    <div ref={root} className="eclipse" role="status">
      <span className="ring" />
      <span ref={slot} hidden />
      <p>
        {copy.eclipseTitle}
        <small>{copy.eclipseSmall}</small>
      </p>
    </div>
  );
}
