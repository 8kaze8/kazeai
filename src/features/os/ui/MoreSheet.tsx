"use client";
/**
 * Phones: everything that is not one of the four pages, behind one button.
 * The floors by name (the blog first), what there is to play with, and the
 * settings. A native modal <dialog>: focus stays in, Esc and the back
 * gesture close it, and focus goes back to the button that opened it.
 */
import { type ReactNode, type RefObject } from "react";
import { PrefsLink } from "@/features/analytics/ui/ConsentProvider";
import { useGame } from "@/features/loot/model/game";
import type { Floor } from "../model/bus";
import type { ShellCopy } from "../model/copy";
import { Clock } from "./Clock";
import { PixelIcon } from "./PixelIcon";

export interface MoreTool {
  icon: string;
  label: string;
  onClick: () => void;
}

const FLOORS = [
  { n: 0, key: "roof", icon: "moon" },
  { n: 1, key: "desk", icon: "desk" },
  { n: 2, key: "dungeon", icon: "quests" },
] as const;

export function MoreSheet({
  sheetRef,
  copy,
  floor,
  total,
  tools,
  world,
  onFloor,
}: {
  sheetRef: RefObject<HTMLDialogElement | null>;
  copy: ShellCopy;
  /** The floor in view, or null while a window covers it. */
  floor: Floor | null;
  total: number;
  tools: readonly MoreTool[];
  world: ReactNode;
  onFloor: (n: Floor) => void;
}) {
  const { chrome, ui } = copy;
  const found = useGame((s) => s.loot.length);
  const close = () => sheetRef.current?.close();
  /** Closes first: focus and the banner then land on the page. */
  const after = (act: () => void) => {
    close();
    act();
  };
  return (
    <dialog
      ref={sheetRef}
      className="more"
      aria-labelledby="more-h"
      data-quiet=""
      onClick={(e) => {
        // the backdrop is the dialog itself; its content is all children
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="more-in">
        <header>
          <h2 id="more-h">{ui.phone.more}</h2>
          <button type="button" className="more-x" onClick={close}>
            {ui.phone.close}
            <PixelIcon name="x" />
          </button>
        </header>
        <div className="more-body">
          <nav aria-label={ui.phone.floors}>
            <button
              type="button"
              className="more-blog"
              data-floor="lab"
              aria-current={floor === 3 ? "true" : undefined}
              onClick={() => after(() => onFloor(3))}
            >
              <PixelIcon name="flask" />
              <span>
                <b>{chrome.floors.lab.lift}</b> {ui.phone.blog}
              </span>
            </button>
            {FLOORS.map((f) => (
              <button
                key={f.key}
                type="button"
                data-floor={f.key}
                aria-current={floor === f.n ? "true" : undefined}
                onClick={() => after(() => onFloor(f.n))}
              >
                <PixelIcon name={f.icon} />
                <span>{chrome.floors[f.key].lift}</span>
              </button>
            ))}
          </nav>
          <h3>{ui.phone.tools}</h3>
          <div className="more-tools">
            {tools.map((t) => (
              <button
                key={t.icon}
                type="button"
                onClick={() => after(t.onClick)}
              >
                <PixelIcon name={t.icon} />
                <span>{t.label}</span>
                {t.icon === "loot" ? (
                  <b>
                    {found}/{total}
                  </b>
                ) : null}
              </button>
            ))}
          </div>
          <h3>{ui.phone.settings}</h3>
          {world}
          <div className="more-foot">
            <Clock label={chrome.clock.label} meals={chrome.clock.meals} />
            <span onClick={close}>
              <PrefsLink />
            </span>
          </div>
        </div>
      </div>
    </dialog>
  );
}
