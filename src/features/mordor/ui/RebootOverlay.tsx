"use client";
/**
 * After a kernel panic (v2-b-wild.html `KOS.on('reboot')`): a cyan paw that
 * presses twice, "Alba is holding / the power button." and a Mordor bar
 * named "Restarting" set straight to 100 %. Gone after 1.5 s or on click.
 * Not shown under reduced motion.
 */
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { reducedMotion } from "@/engine/signals";
import { useBusEvent } from "@/features/os/ui/hooks";
import { MordorBar, type MordorHandle } from "./MordorBar";

/** The 12×12 paw pixel icon (content.js `PIX.paw`), code-owned. */
const PAW = [
  "............",
  "...##..##...",
  "...##..##...",
  ".##......##.",
  ".##.####.##.",
  "...######...",
  "..########..",
  "..########..",
  "..###..###..",
  "............",
  "............",
  "............",
];
const PAW_D = PAW.flatMap((r, y) =>
  [...r].map((ch, x) => (ch === "#" ? `M${x} ${y}h1v1h-1z` : "")),
).join("");

export interface RebootOverlayProps {
  line1?: string;
  line2?: string;
  name?: string;
}

export function RebootOverlay({
  line1 = "Alba is holding",
  line2 = "the power button.",
  name = "Restarting",
}: RebootOverlayProps) {
  const [key, setKey] = useState<number | null>(null);
  useBusEvent("reboot", () => {
    if (!reducedMotion.get()) setKey((k) => (k ?? 0) + 1);
  });
  if (key === null) return null;
  return (
    <Reboot
      key={key}
      line1={line1}
      line2={line2}
      name={name}
      onDone={() => setKey(null)}
    />
  );
}

function Reboot({
  line1,
  line2,
  name,
  onDone,
}: Required<RebootOverlayProps> & { onDone: () => void }) {
  const bar = useRef<MordorHandle>(null);
  const done = useEffectEvent(onDone);
  useEffect(() => {
    bar.current?.set(1);
    const t = setTimeout(() => done(), 1500);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="boot" onClick={onDone}>
      <span className="pw">
        <svg
          className="od-icon"
          viewBox="0 0 12 12"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <path fill="currentColor" d={PAW_D} />
        </svg>
      </span>
      <h2>
        {line1}
        <br />
        {line2}
      </h2>
      <div className="boot-md">
        <MordorBar ref={bar} size="mid" pct={false} name={name} />
      </div>
    </div>
  );
}
