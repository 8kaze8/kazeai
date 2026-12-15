"use client";
/**
 * Alba on the page: mounts the stage engine (laser/yarn overlay + her
 * layer), the bowl, and the feeding flow, and registers her so other
 * features can reach her. The shell passes the scene-dependent geometry
 * (unit, floor, bowl position) as functions; they are read live.
 */
import { useEffect, useRef } from "react";
import { useEngine } from "@/features/os/ui/hooks";
import { bus } from "@/features/os/model/bus";
import {
  createAlbaStage,
  type AlbaStage,
  type AlbaStageOptions,
} from "../engine/stage";
import {
  createFeeding,
  PROTOTYPE_FEEDING,
  type FeedingCopy,
} from "../model/feeding";
import { feedAlba, setAlba } from "../model/registry";
import { Bowl } from "./Bowl";

export interface AlbaProps extends Omit<
  AlbaStageOptions,
  "bus" | "bowl" | "unit"
> {
  unit: () => number;
  bowlLabel?: string;
  feedingCopy?: FeedingCopy;
  /** Called with the live stage after mount (and null on unmount). */
  onStage?: (s: AlbaStage | null) => void;
}

export function Alba({
  bowlLabel = "Fill Alba’s bowl",
  feedingCopy = PROTOTYPE_FEEDING,
  onStage,
  ...opts
}: AlbaProps) {
  const bowl = useRef<HTMLButtonElement>(null);
  const { hostRef, engineRef } = useEngine<HTMLDivElement, null, AlbaStage>(
    (host) => createAlbaStage(host, { ...opts, bus, bowl: bowl.current }),
    null,
  );
  useEffect(() => {
    const stage = engineRef.current;
    if (!stage) return;
    const feeding = createFeeding({ bus, stage, copy: feedingCopy });
    setAlba(stage, feeding);
    onStage?.(stage);
    return () => {
      feeding.destroy();
      setAlba(null);
      onStage?.(null);
    };
    // mount-once: the stage is created once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engineRef]);
  return (
    <div ref={hostRef} className="alba-stage">
      <Bowl ref={bowl} label={bowlLabel} onFeed={() => void feedAlba()} />
    </div>
  );
}
