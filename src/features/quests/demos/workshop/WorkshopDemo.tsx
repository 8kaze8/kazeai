"use client";
/**
 * The Artificer's Workshop: an agent's terminal beside the local AI
 * reviewer. The visitor steps the agent through a task: harmless commands
 * run, dangerous ones hit a named hook, and only the visitor (the human)
 * can lift a block. The pull request goes to the reviewer, whose findings
 * the agent fixes before the merge.
 */
import { useRef, useState } from "react";
import { fill } from "@/content/fill";
import type { Scope } from "@/engine/lifecycle";
import type { DemoProps } from "../registry";
import { anim, useDemoScope, wait } from "../shared";
import {
  applyFixes,
  decide,
  initial,
  merge,
  nextCommand,
  reviewed,
  runStep,
  statusText,
  type Content,
  type LineKind,
  type State,
} from "./model";
import css from "./workshop.module.css";

/** Typing speed (ms per character), capped so long commands stay brisk. */
const PER_CHAR = 38;
const MAX_TYPE = 1000;
const REVIEW_MS = 1200;

export function WorkshopDemo({ demo }: DemoProps) {
  if (demo.demoKey !== "workshop") return null;
  return <Workshop content={demo.content} />;
}

/** Types `cmd` into `set` over a few frames; false if the scope ended. */
function typeOut(
  s: Scope,
  cmd: string,
  set: (v: string) => void,
): Promise<boolean> {
  return new Promise((resolve) => {
    const ms = Math.min(MAX_TYPE, cmd.length * PER_CHAR);
    anim(
      s,
      ms,
      (p) => set(cmd.slice(0, Math.ceil(p * cmd.length))),
      () => resolve(true),
    );
    s.add(() => resolve(false));
  });
}

const LINE: Record<LineKind, string | undefined> = {
  cmd: css.cmd,
  out: css.out,
  ok: css.ok,
  hook: css.hook,
  agent: css.agent,
  human: css.human,
};

function Workshop({ content: c }: { content: Content }) {
  const [st, setSt] = useState<State>(initial);
  const [typing, setTyping] = useState<string | null>(null);
  const busy = useRef(false);
  const main = useRef<HTMLButtonElement>(null);
  // a tab hidden mid-flight lands on the step's end state, never half-way
  const scope = useDemoScope(() => {
    if (!busy.current) return;
    busy.current = false;
    setTyping(null);
    setSt((x) =>
      x.phase === "reviewing"
        ? reviewed(x)
        : x.phase === "fixing"
          ? merge(x, c)
          : x,
    );
  });

  const next = async () => {
    const s = scope.current;
    const cmd = nextCommand(st, c);
    if (!s || busy.current || cmd === null) return;
    busy.current = true;
    const isPr = c.steps[st.at]?.kind === "pr";
    if (!(await typeOut(s, cmd, setTyping))) return;
    setTyping(null);
    setSt((x) => runStep(x, c));
    if (isPr) {
      if (!(await wait(s, REVIEW_MS))) return;
      setSt(reviewed);
    }
    busy.current = false;
  };

  const choose = (lift: boolean) => {
    if (busy.current) return;
    setSt((x) => decide(x, c, lift));
    main.current?.focus();
  };

  const fix = async () => {
    const s = scope.current;
    if (!s || busy.current) return;
    busy.current = true;
    setSt((x) => applyFixes(x, c));
    if (!(await wait(s, REVIEW_MS))) return;
    setSt((x) => merge(x, c));
    busy.current = false;
  };

  const again = () => {
    if (!busy.current) setSt(initial);
  };

  const { phase } = st;
  const waiting = phase === "reviewing" || phase === "fixing" || !!typing;
  const primary =
    phase === "blocked"
      ? { label: c.controls.keep, act: () => choose(false) }
      : phase === "review" || phase === "fixing"
        ? { label: c.controls.fix, act: fix }
        : phase === "merged"
          ? { label: c.controls.again, act: again }
          : { label: c.controls.next, act: next };

  const r = c.reviewer;
  const opened = phase === "review" || phase === "fixing" || phase === "merged";

  return (
    <>
      <h2 className="h3">{c.heading}</h2>
      <p className="meta">{c.text}</p>
      <div className="lab">
        <div className={css.panes}>
          <section className={css.pane}>
            <h3>{c.terminal.title}</h3>
            <div className={css.scroll}>
              <ol className={css.term} aria-label={c.terminal.label}>
                {st.lines.map((l, i) => (
                  <li key={i} className={LINE[l.kind]}>
                    {l.kind === "cmd" ? (
                      <span className={css.who}>{c.terminal.agent} $</span>
                    ) : null}
                    {l.text}
                  </li>
                ))}
                {typing !== null || phase === "idle" ? (
                  <li className={css.cmd} aria-hidden="true">
                    <span className={css.who}>{c.terminal.agent} $</span>
                    {typing}
                    <span className={css.caret} />
                  </li>
                ) : null}
              </ol>
            </div>
          </section>
          <section className={`${css.pane} ${css.review}`}>
            <h3>{r.title}</h3>
            <div className={css.body}>
              {phase === "reviewing" ? (
                <p className={css.idle}>{r.reading}</p>
              ) : !opened ? (
                <p className={css.idle}>{r.idle}</p>
              ) : (
                <>
                  <p className={css.found}>
                    {fill(r.found, { n: r.findings.length })}
                  </p>
                  <ul className={css.findings}>
                    {r.findings.map((f) => (
                      <li key={f.topic} className={css.finding}>
                        <b className={`${css.tag} ${css[f.level]}`}>
                          {r.levels[f.level]}
                        </b>
                        {phase === "merged" && f.level !== "note" ? (
                          <b className={`${css.tag} ${css.done}`}>
                            {r.resolved}
                          </b>
                        ) : null}
                        <span className={css.topic}>{f.topic}</span>
                        <p>{f.text}</p>
                      </li>
                    ))}
                  </ul>
                  {phase === "review" ? (
                    <p className={css.stop}>{r.noMerge}</p>
                  ) : phase === "fixing" ? (
                    <p className={css.idle}>{r.reading}</p>
                  ) : (
                    <p className={css.stamp}>{r.approved}</p>
                  )}
                </>
              )}
            </div>
          </section>
        </div>
        <p className={`meta ${css.status}`} role="status">
          {statusText(st, c)}
        </p>
        <div className={`row ${css.row}`}>
          <button
            ref={main}
            type="button"
            className="btn main"
            aria-disabled={waiting || undefined}
            onClick={() => void primary.act()}
          >
            {primary.label}
          </button>
          {phase === "blocked" ? (
            <button type="button" className="btn" onClick={() => choose(true)}>
              {c.controls.lift}
            </button>
          ) : null}
        </div>
        <p className="note">{c.note}</p>
      </div>
    </>
  );
}
