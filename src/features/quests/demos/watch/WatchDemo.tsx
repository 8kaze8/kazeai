"use client";
/**
 * The Watchtower: the Sentinel's round over a board of toy ad sets (read,
 * decide, log, act, with the safeguards visibly overruling the rules), then
 * the dashboard race at true speed (content.js `mountRace`).
 */
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { DemoContent } from "@/content/demo";
import { fill } from "@/content/fill";
import type { DemoProps } from "../registry";
import { useDemoScope, wait } from "../shared";
import {
  approve,
  clock,
  dec,
  evaluate,
  fresh,
  type SetState,
  type Verdict,
} from "./model";
import css from "./watch.module.css";

type Content = DemoContent<"watch">;
type Sentinel = Content["sentinel"];

/** One scheduled run every 6 s: the 15-minute tick, sped up. */
const AUTO_MS = 6000;
const LOG_MAX = 16;

interface Shown {
  v: Verdict | "approved";
  shadow: boolean;
}

export function WatchDemo({ demo }: DemoProps) {
  if (demo.demoKey !== "watch") return null;
  return (
    <>
      <Sentinel c={demo.content.sentinel} />
      <Race race={demo.content.race} />
    </>
  );
}

function Sentinel({ c }: { c: Sentinel }) {
  const n = c.sets.length;
  const [run, setRun] = useState(0);
  const [states, setStates] = useState<SetState[]>(() => fresh(n));
  const [shown, setShown] = useState<Array<Shown | null>>(() =>
    Array.from({ length: n }, () => null),
  );
  const [phase, setPhase] = useState<number | null>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [say, setSay] = useState(c.status.idle);
  const [log, setLog] = useState<Array<{ id: number; text: string }>>([]);
  const ids = useRef(0);
  const [shadow, setShadow] = useState(false);
  const [kill, setKill] = useState(false);
  const [auto, setAuto] = useState(false);
  const scope = useDemoScope(() => {
    setBusy(false);
    setPhase(null);
    setCursor(null);
  });

  const money = (v: number) => fill(c.money, { n: v });
  const ratio = (v: number) => fill(c.ratio, { n: dec(v, c.decimal) });
  const at = (r: number) => clock(c.clock.start + r * c.clock.every);
  const copyOf = (s: Shown) =>
    s.shadow && (s.v === "pause" || s.v === "scale")
      ? c.shadow[s.v]
      : c.verdicts[s.v];
  const write = (lines: string[]) =>
    setLog((old) =>
      [...lines.map((text) => ({ id: ids.current++, text })), ...old].slice(
        0,
        LOG_MAX,
      ),
    );
  const name = (i: number) => c.sets[i]?.name ?? "";

  const go = async () => {
    const s = scope.current;
    if (!s || busy) return;
    const r = run + 1;
    const time = at(r);
    const mode = { shadow, kill };
    const res = evaluate(c.sets, states, c.target, c.cap, r, mode);
    setBusy(true);
    setRun(r);
    setShown(c.sets.map(() => null));
    if (kill) {
      write([fill(c.log.killed, { time })]);
      setSay(fill(c.status.killed, { time }));
      setBusy(false);
      return;
    }
    setPhase(0);
    setSay(c.status.reading);
    for (let i = 0; i < n; i++) {
      setCursor(i);
      if (!(await wait(s, 130))) return;
    }
    setCursor(null);
    setPhase(1);
    setSay(c.status.deciding);
    for (let i = 0; i < n; i++) {
      const v = res.verdicts[i];
      if (!v) continue;
      setShown((old) => old.map((o, j) => (j === i ? { v, shadow } : o)));
      if (!(await wait(s, 160))) return;
    }
    setPhase(2);
    setSay(c.status.logging);
    const lines = [fill(c.log.run, { time, n })];
    res.verdicts.forEach((v, i) => {
      if (!v || v === "ok" || v === "paused") return;
      const what = copyOf({ v, shadow }).log;
      lines.push(fill(c.log.line, { time, set: name(i), what }));
    });
    write(lines);
    if (!(await wait(s, 600))) return;
    setPhase(3);
    setSay(c.status.acting);
    setStates(res.next);
    if (!(await wait(s, 600))) return;
    setPhase(null);
    setSay(
      fill(shadow ? c.status.shadow : c.status.done, {
        time,
        n: res.actions,
      }),
    );
    setBusy(false);
  };

  /* the 15-minute tick: one run per AUTO_MS while auto is on */
  const tick = useEffectEvent(() => void go());
  useEffect(() => {
    const s = scope.current;
    if (!auto || busy || !s) return;
    return s.timeout(tick, AUTO_MS);
  }, [auto, busy, run, scope]);

  const pending = states.findIndex((s) => s.pending);
  const ok = () => {
    if (busy || pending < 0) return;
    setStates(approve(states, pending, run));
    setShown((old) =>
      old.map((o, j) => (j === pending ? { v: "approved", shadow: false } : o)),
    );
    const set = name(pending);
    write([
      fill(c.log.line, { time: at(run), set, what: c.verdicts.approved.log }),
    ]);
    setSay(fill(c.status.approved, { set }));
  };

  const reset = () => {
    if (busy) return;
    setRun(0);
    setStates(fresh(n));
    setShown(c.sets.map(() => null));
    setLog([]);
    setAuto(false);
    setSay(c.status.reset);
  };

  const { target: t, rules } = c;
  const ruleLines = [
    fill(rules.pause, { cpa: money(t.cpa), spend: money(2 * t.cpa) }),
    fill(rules.scale, { roas: ratio(1.5 * t.roas) }),
    fill(rules.notify, { cpa: money(t.cpa), roas: ratio(t.roas) }),
  ];

  return (
    <>
      <h2 className="h3">{c.heading}</h2>
      <p>{c.text}</p>
      <div className="lab">
        <div className={css.top}>
          <p className={css.clock}>
            <span className="sr">{c.clock.label}: </span>
            <time>{at(run)}</time>
          </p>
          <p className={css.next}>
            {fill(c.clock.next, { time: at(run + 1) })}
            {auto && !busy && (
              <i
                key={run}
                className={css.tick}
                style={{ "--ms": `${AUTO_MS}ms` } as CSSProperties}
              />
            )}
          </p>
        </div>
        <ol className={css.steps}>
          {c.steps.map((step, i) => (
            <li
              key={step}
              aria-current={phase === i ? "step" : undefined}
              className={phase === i ? css.on : undefined}
            >
              {step}
            </li>
          ))}
        </ol>
        <h3 className={css.sub}>{rules.heading}</h3>
        <p className={css.meta}>
          {fill(t.label, { cpa: money(t.cpa), roas: ratio(t.roas) })}
        </p>
        <ul className={css.rules}>
          {ruleLines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <div className={css.wrap}>
          <table className={css.board}>
            <caption className="sr">{c.boardLabel}</caption>
            <thead>
              <tr>
                <th scope="col">{c.columns.set}</th>
                <th scope="col">{c.columns.cpa}</th>
                <th scope="col">{c.columns.roas}</th>
                <th scope="col">{c.columns.spend}</th>
                <th scope="col">{c.columns.verdict}</th>
              </tr>
            </thead>
            <tbody>
              {c.sets.map((s, i) => {
                const v = shown[i];
                const off = states[i]?.paused === true;
                return (
                  <tr
                    key={s.name}
                    className={[
                      cursor === i ? css.reading : "",
                      off ? css.off : "",
                    ].join(" ")}
                  >
                    <th scope="row">
                      {s.name}
                      {s.winner && <span className={css.win}>{c.winner}</span>}
                    </th>
                    <td>{money(s.cpa)}</td>
                    <td>{ratio(s.roas)}</td>
                    <td>{money(s.spend)}</td>
                    <td>
                      {v && (
                        <span
                          className={css.v}
                          data-v={v.shadow ? "shadow" : v.v}
                        >
                          {copyOf(v).tag}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="console" role="status" aria-live="polite">
          {say}
        </p>
        <div className="row">
          <button
            type="button"
            className="btn main"
            disabled={busy}
            onClick={() => void go()}
          >
            {c.controls.run}
          </button>
          {pending >= 0 && (
            <button type="button" className="btn" disabled={busy} onClick={ok}>
              {fill(c.controls.approve, { set: name(pending) })}
            </button>
          )}
        </div>
        <div className="row">
          {(
            [
              [auto, setAuto, c.controls.auto, ""],
              [shadow, setShadow, c.controls.shadow, ""],
              [kill, setKill, c.controls.kill, css.kill],
            ] as const
          ).map(([on, set, label, extra]) => (
            <button
              key={label}
              type="button"
              className={`btn ${css.toggle} ${extra}`}
              aria-pressed={on}
              onClick={() => set(!on)}
            >
              {label}
            </button>
          ))}
          <button type="button" className="btn" disabled={busy} onClick={reset}>
            {c.controls.reset}
          </button>
        </div>
        <h3 className={css.sub}>{c.log.heading}</h3>
        {log.length === 0 ? (
          <p className={css.meta}>{c.log.empty}</p>
        ) : (
          <ol className={css.log}>
            {log.map((l) => (
              <li key={l.id}>{l.text}</li>
            ))}
          </ol>
        )}
        <p className="note">{c.note}</p>
      </div>
    </>
  );
}

/** Both load times, restarted at true speed. */
function Race({ race }: { race: Content["race"] }) {
  const bars = useRef<Array<HTMLElement | null>>([]);
  const go = () => {
    for (const b of bars.current) {
      if (!b) continue;
      b.className = "";
      b.style.setProperty("--p", "0");
      void b.offsetWidth;
      b.className = "go";
      b.style.setProperty("--p", "1");
    }
  };
  const sides = [
    { side: race.before, c: "var(--coral)" },
    { side: race.after, c: "var(--cyan)" },
  ];
  return (
    <>
      <h2 className="h3">{race.heading}</h2>
      <div className="race">
        {sides.map(({ side, c }, i) => (
          <div
            key={side.label}
            style={{ "--c": c, "--d": `${side.seconds}s` } as CSSProperties}
          >
            <span>{side.label}</span>
            <i
              ref={(el) => {
                bars.current[i] = el;
              }}
            />
            <output>{side.value}</output>
          </div>
        ))}
      </div>
      <div className="row">
        <button type="button" className="btn main" onClick={go}>
          {race.button}
        </button>
      </div>
    </>
  );
}
