"use client";
/**
 * The Mordor progress bar component (P-MDR-01…13). Static markup here, all
 * motion in `engine/walker.ts`. Control it through `ref` (MordorApi):
 * `set(p, label)`, `label(t)`, `fly(p, label)`, `down(on)`, `reset(label)`.
 */
import { useImperativeHandle, useState, type Ref } from "react";
import { useEngine } from "@/features/os/ui/hooks";
import { useLocale } from "@/i18n/link";
import { formatPercent } from "@/lib/format";
import {
  BIG_DOOM,
  CAMP,
  DOOM,
  EAGLE,
  FLAME,
  SHIRE,
  WALKER,
} from "../engine/art";
import {
  createMordor,
  type MordorApi,
  type MordorControls,
} from "../engine/walker";
import { PixelSvg } from "./PixelSvg";

export type MordorSize = "full" | "mid" | "thin";
export type MordorHandle = MordorControls<MordorHandle>;

export interface MordorBarProps {
  size?: MordorSize;
  /** Number of camps (N−1 fires are drawn along the road). */
  camps?: number;
  /** Show the `NN%` number. Default true. */
  pct?: boolean;
  /** Accessible name (`aria-label`). */
  name?: string;
  /** Initial label. Later changes go through the ref. */
  label?: string;
  /** Initial progress 0…1. */
  progress?: number;
  eaglesCount?: boolean;
  onArrive?: () => void;
  className?: string;
  ref?: Ref<MordorHandle | null>;
}

export function MordorBar({
  size = "mid",
  camps = 0,
  pct = true,
  name = "Progress",
  label = "",
  progress = 0,
  eaglesCount,
  onArrive,
  className,
  ref,
}: MordorBarProps) {
  const locale = useLocale();
  // Initial values only: the engine owns the live text and attributes.
  const [init] = useState(() => {
    const p = Math.max(0, Math.min(1, progress));
    const v = Math.round(p * 100);
    return {
      label,
      progress: p,
      now: v,
      pct: formatPercent(v, locale),
      text: `${formatPercent(v, locale)}${label ? ". " + label : ""}`,
    };
  });
  const { hostRef, engineRef } = useEngine<HTMLDivElement, null, MordorApi>(
    (host) =>
      createMordor(host, {
        progress: init.progress,
        label: init.label,
        eaglesCount,
        locale,
        onArrive: () => onArrive?.(),
      }),
    null,
  );
  useImperativeHandle(ref, (): MordorHandle => {
    const api = (): MordorApi | null => engineRef.current;
    const handle: MordorHandle = {
      get progress() {
        return api()?.progress ?? 0;
      },
      get arrived() {
        return api()?.arrived ?? false;
      },
      set(p, l) {
        api()?.set(p, l);
        return handle;
      },
      label(t) {
        api()?.label(t);
        return handle;
      },
      fly(p, l) {
        api()?.fly(p, l);
        return handle;
      },
      down(on) {
        api()?.down(on);
        return handle;
      },
      reset(l) {
        api()?.reset(l);
        return handle;
      },
    };
    return handle;
  }, [engineRef]);

  const fires = Array.from({ length: Math.max(0, camps - 1) }, (_, i) => i);
  return (
    <div
      ref={hostRef}
      className={`md md-${size}${className ? " " + className : ""}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={init.now}
      aria-valuetext={init.text}
      aria-label={name}
    >
      <div className="md-scene" aria-hidden="true">
        <i className="md-road" />
        <PixelSvg art={SHIRE} className="md-shire" />
        <div className="md-doom">
          <PixelSvg art={FLAME} className="md-flame" />
          <PixelSvg
            art={size === "thin" ? DOOM : BIG_DOOM}
            className="md-hill"
          />
          <b className="md-ring" />
          <i className="md-ash" />
          <i className="md-ash" />
          <i className="md-ash" />
          <i className="md-ash" />
          <i className="md-ash" />
        </div>
        <div className="md-trk">
          <i
            className="md-done"
            style={{
              clipPath: `inset(0 ${(100 - init.progress * 100).toFixed(2)}% 0 0)`,
            }}
          />
          {fires.map((i) => (
            <span
              key={i}
              className="md-camp"
              style={{ left: `${((i + 1) / camps) * 100}%` }}
            >
              <PixelSvg art={CAMP} className="md-fire" />
            </span>
          ))}
          <div
            className="md-car"
            style={{
              transform: `translateX(${(init.progress * 100).toFixed(3)}%)`,
            }}
          >
            <div className="md-me" data-f="0">
              {WALKER.map((a, i) => (
                <PixelSvg key={i} art={a} className={`md-f md-f${i}`} />
              ))}
              <span className="md-eagle">
                {EAGLE.map((a, i) => (
                  <PixelSvg key={i} art={a} className={`md-b md-b${i}`} />
                ))}
              </span>
            </div>
          </div>
        </div>
      </div>
      <p className="md-t">
        <span>{init.label}</span>
        {pct ? <b>{init.pct}</b> : null}
      </p>
    </div>
  );
}
