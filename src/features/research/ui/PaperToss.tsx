"use client";
/**
 * The paper pile beside the AI slop post: 16 pages to grab, crumple and
 * throw at a bin while reading. No score, no text, no sound. Its place, and
 * the buttons that hide it or put it back, are the shell's (ToyShell).
 */
import { useEffect, useRef, useState } from "react";
import { fill } from "@/content/fill";
import {
  createPaperToss,
  type PaperCount,
  type PaperToss as Engine,
} from "../engine/paperToss";
import { PAGES } from "../model/paperToss";
import type { ToyText } from "../toys/registry";
import { ToyDock, ToyFrame, type Docked } from "./ToyShell";
import css from "./PaperToss.module.css";

export interface PaperCopy extends ToyText {
  /** "{n}": pages left on the pile. */
  pile: string;
  again: string;
  /** "{n}": pages in the bin. */
  bin: string;
}

export function PaperToss({ copy }: { copy: PaperCopy }) {
  return (
    <ToyDock text={copy}>
      {(docked) => <Pile copy={copy} docked={docked} />}
    </ToyDock>
  );
}

function Pile({ copy, docked }: { copy: PaperCopy; docked: Docked }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const [count, setCount] = useState<PaperCount>({ pile: PAGES, bin: 0 });

  useEffect(() => {
    const root = rootRef.current;
    const pile = root?.querySelector<HTMLButtonElement>("[data-pile]");
    const bin = root?.querySelector<HTMLButtonElement>("[data-bin]");
    const binBack = root?.querySelector<HTMLCanvasElement>("[data-back]");
    if (!root || !pile || !bin || !binBack) return;
    const pages = [...root.querySelectorAll<HTMLButtonElement>("[data-page]")];
    const engine = createPaperToss(
      { root, pile, bin, binBack, pages },
      setCount,
    );
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const pileName = count.pile ? fill(copy.pile, { n: count.pile }) : copy.back;
  return (
    <ToyFrame
      text={copy}
      rootRef={rootRef}
      docked={docked}
      dirty={count.pile < PAGES}
      onReset={() => engineRef.current?.reset()}
      className={css.paper}
      mark={{ "data-paper": "" }}
    >
      {(side) => (
        <>
          {side ? <i className={css.shelf} /> : null}
          <canvas data-back className={css.back} aria-hidden="true" />
          <button
            type="button"
            data-pile
            className={css.pile}
            aria-label={pileName}
            title={pileName}
          >
            <canvas aria-hidden="true" />
          </button>
          {Array.from({ length: PAGES }, (_, i) => (
            <button
              key={i}
              type="button"
              data-page
              data-at="pile"
              inert
              tabIndex={-1}
              className={css.page}
              aria-label={copy.again}
            >
              <span>
                <canvas aria-hidden="true" />
              </span>
            </button>
          ))}
          <button
            type="button"
            data-bin
            className={css.bin}
            aria-label={fill(copy.bin, { n: count.bin })}
            aria-disabled={!count.bin}
          >
            <canvas aria-hidden="true" />
          </button>
        </>
      )}
    </ToyFrame>
  );
}
