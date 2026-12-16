"use client";
/**
 * LeanBot: "Ask the same question twice" (quests2.js `V.leanbot`, P-QL-02/03).
 * The same question goes to a human queue and to LeanBot; both timers run
 * at true speed.
 */
import { useRef, useState } from "react";
import type { DemoContent } from "@/content/demo";
import type { Scope } from "@/engine/lifecycle";
import { useLocale } from "@/i18n/link";
import type { DemoProps } from "../registry";
import { useDemoScope } from "../shared";
import { initialTimers, timersAt, type TimerView } from "./model";

type Content = DemoContent<"leanbot">;

/** Ticks both timers every 100 ms from now. Returns the stop function. */
function runTimers(
  s: Scope,
  t: Content["timer"],
  locale: string,
  onTick: (v: TimerView) => void,
): () => void {
  const t0 = performance.now();
  const tick = () =>
    onTick(timersAt(t, (performance.now() - t0) / 1000, locale));
  tick();
  return s.interval(tick, 100);
}

export function LeanbotDemo({ demo }: DemoProps) {
  if (demo.demoKey !== "leanbot") return null;
  return <Leanbot content={demo.content} />;
}

function Leanbot({ content }: { content: Content }) {
  const locale = useLocale();
  const [asked, setAsked] = useState<number | null>(null);
  /** Each question is a new conversation (its bubbles animate in again). */
  const [run, setRun] = useState(0);
  const [timers, setTimers] = useState<TimerView>(() =>
    initialTimers(content.timer, locale),
  );
  const [status, setStatus] = useState(content.idle);
  const stopRef = useRef<(() => void) | null>(null);
  const scope = useDemoScope(() => {
    stopRef.current = null;
  });

  const ask = (i: number) => {
    const s = scope.current;
    if (!s) return;
    stopRef.current?.();
    setAsked(i);
    setRun((r) => r + 1);
    let said = false;
    stopRef.current = runTimers(s, content.timer, locale, (v) => {
      setTimers(v);
      if (v.answered && !said) {
        said = true;
        setStatus(content.answered);
      }
    });
  };

  const q = asked === null ? null : content.questions[asked];
  return (
    <>
      <h2 className="h3">{content.heading}</h2>
      <div className="opt" style={{ marginBottom: 12 }}>
        {content.questions.map((x, i) => (
          <button key={x.question} type="button" onClick={() => ask(i)}>
            {x.question}
          </button>
        ))}
      </div>
      <div className="chats">
        <div className="chat">
          <h3 className="ct">{content.before}</h3>
          <div key={run} className="log od-stack">
            {q ? <p className="bub me">{q.question}</p> : null}
          </div>
          <p className="timer">{timers.left}</p>
        </div>
        <div className="chat fast">
          <h3 className="ct">{content.after}</h3>
          <div key={run} className="log od-stack">
            {q ? <p className="bub me">{q.question}</p> : null}
            {q && timers.answered ? <p className="bub">{q.answer}</p> : null}
          </div>
          <p className="timer">{timers.right}</p>
        </div>
      </div>
      <p className="meta" style={{ marginTop: 12 }} role="status">
        {status}
      </p>
    </>
  );
}
