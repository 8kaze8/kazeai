"use client";
/** Any toy built on the kit (`toys/kit.ts`), loaded when it is shown. */
import { useEffect, useRef, useState } from "react";
import { fill } from "@/content/fill";
import { runToy, type ToyRun } from "../toys/kit";
import { LOAD } from "../toys/load";
import type { KitToyId, ToyText } from "../toys/registry";
import type { ToyModule } from "../toys/types";
import { ToyDock, ToyFrame, type Docked } from "./ToyShell";
import css from "./ToyShell.module.css";

export type EdgeText = ToyText & Readonly<Record<string, string>>;

export function EdgeToy({ id, text }: { id: KitToyId; text: EdgeText }) {
  return (
    <ToyDock text={text} className={css.upright}>
      {(docked) => <Loaded id={id} text={text} docked={docked} />}
    </ToyDock>
  );
}

function Loaded({
  id,
  text,
  docked,
}: {
  id: KitToyId;
  text: EdgeText;
  docked: Docked;
}) {
  const [mod, setMod] = useState<ToyModule | null>(null);
  useEffect(() => {
    let live = true;
    LOAD[id]().then(
      (m) => live && setMod(m.toy),
      // Offline: the post simply has no toy.
      () => {},
    );
    return () => {
      live = false;
    };
  }, [id]);
  return mod ? <Stage mod={mod} text={text} docked={docked} /> : null;
}

function Stage({
  mod,
  text,
  docked,
}: {
  mod: ToyModule;
  text: EdgeText;
  docked: Docked;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const runRef = useRef<ToyRun | null>(null);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!rootRef.current) return;
    const run = runToy(rootRef.current, mod, setDirty);
    runRef.current = run;
    return () => {
      run.destroy();
      runRef.current = null;
    };
  }, [mod]);
  return (
    <ToyFrame
      text={text}
      rootRef={rootRef}
      docked={docked}
      dirty={dirty}
      onReset={() => runRef.current?.reset()}
      className={css.upright}
    >
      {() => (
        <>
          <canvas data-stage className={css.stage} aria-hidden="true" />
          {mod.handles.map((h) => {
            const name = fill(text[h.label] ?? "", { n: h.n ?? 0 });
            return (
              <button
                key={h.id}
                type="button"
                data-handle={h.id}
                className={css.handle}
                aria-label={name}
              />
            );
          })}
        </>
      )}
    </ToyFrame>
  );
}
