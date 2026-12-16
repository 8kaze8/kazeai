"use client";
/**
 * The Treasury: reconcile a toy ledger against a vendor invoice by striking
 * out phantom lines (same job, counted twice) until nothing is unexplained, then
 * run a spike into a key's spend cap and watch the alarm and kill-switch.
 */
import { useRef, useState } from "react";
import { fill } from "@/content/fill";
import type { DemoContent } from "@/content/demo";
import { reducedMotion } from "@/engine/signals";
import { useLocale } from "@/i18n/link";
import type { DemoProps } from "../registry";
import { useDemoScope } from "../shared";
import {
  capOver,
  capRun,
  capStart,
  capStep,
  classify,
  ledgerView,
  money,
  share,
  type CapState,
} from "./model";
import css from "./treasury.module.css";

type Content = DemoContent<"treasury">;

/** Tick of the runaway loop: one call every so often. */
const CALL_MS = 180;
/** Wrong taps in a row before the status line offers the hint. */
const HINT_AFTER = 2;

export function TreasuryDemo({ demo }: DemoProps) {
  if (demo.demoKey !== "treasury") return null;
  return (
    <>
      <Ledger content={demo.content} />
      <Cap content={demo.content} />
      <p className={`meta ${css.note}`}>{demo.content.note}</p>
    </>
  );
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

function Ledger({ content }: { content: Content }) {
  const l = content.ledger;
  const locale = useLocale();
  const [struck, setStruck] = useState<ReadonlySet<number>>(new Set());
  const [status, setStatus] = useState(l.status.idle);
  const [misses, setMisses] = useState(0);
  const rows = useRef<Array<HTMLButtonElement | null>>([]);
  const v = ledgerView(l.lines, struck);
  const cash = (c: number) => money(content.money, c, locale);

  const nudge = (i: number) => {
    if (reducedMotion.get()) return;
    rows.current[i]?.animate(
      [
        { translate: "0" },
        { translate: "-4px" },
        { translate: "4px" },
        { translate: "0" },
      ],
      { duration: 240, easing: "steps(4)" },
    );
  };

  const tap = (i: number) => {
    const line = l.lines[i];
    if (!line || struck.has(i) || v.done) return;
    const verdict = classify(l.lines, i);
    if (verdict === "phantom") {
      const next = new Set(struck).add(i);
      setStruck(next);
      setMisses(0);
      setStatus(
        ledgerView(l.lines, next).done
          ? l.status.done
          : fill(l.status.hit, { job: line.job }),
      );
      return;
    }
    nudge(i);
    const m = misses + 1;
    setMisses(m);
    if (m >= HINT_AFTER) setStatus(l.status.hint);
    else
      setStatus(
        fill(verdict === "original" ? l.status.original : l.status.real, {
          job: line.job,
        }),
      );
  };

  const reset = () => {
    setStruck(new Set());
    setMisses(0);
    setStatus(l.status.idle);
  };

  return (
    <>
      <h2 className="h3">{l.heading}</h2>
      <p className="meta">{l.intro}</p>
      <div className={`lab ${css.ledger}`}>
        <div className={css.book}>
          <h3 className={css.title}>{l.ledgerTitle}</h3>
          <ul className={css.lines}>
            {l.lines.map((x, i) => {
              const off = struck.has(i);
              return (
                <li key={`${x.job}-${i}`}>
                  <button
                    ref={(el) => {
                      rows.current[i] = el;
                    }}
                    type="button"
                    className={css.line}
                    data-struck={off || undefined}
                    aria-disabled={off || v.done || undefined}
                    onClick={() => tap(i)}
                  >
                    <span className={css.job}>{x.job}</span>
                    <span className={css.what}>
                      {x.kind} · {x.model}
                    </span>
                    <span className={css.amt}>{cash(x.cents)}</span>
                    {off ? <span className="sr">{l.struck}</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div className={css.receipt} data-done={v.done || undefined}>
          <h3 className={css.title}>{l.invoiceTitle}</h3>
          <dl className={css.sums}>
            <div>
              <dt>{l.billed}</dt>
              <dd>{cash(v.invoiceCents)}</dd>
            </div>
            <div>
              <dt>{l.ledgerTotal}</dt>
              <dd>{cash(v.ledgerCents)}</dd>
            </div>
            <div className={css.gap}>
              <dt>{l.unexplained}</dt>
              <dd>{cash(v.gapCents)}</dd>
            </div>
          </dl>
          <div
            className={css.track}
            role="meter"
            aria-label={l.unexplained}
            aria-valuemin={0}
            aria-valuemax={v.startGapCents}
            aria-valuenow={v.gapCents}
            aria-valuetext={cash(v.gapCents)}
          >
            <i
              className={css.gapFill}
              style={{ width: pct(share(v.gapCents, v.startGapCents)) }}
            />
          </div>
          <p className={css.small}>
            {fill(l.found, { n: v.found, total: v.total })}
          </p>
          {v.done ? (
            <p className={css.stamp} aria-hidden="true">
              {l.stamp}
            </p>
          ) : null}
        </div>
      </div>
      <p className={css.say} role="status" aria-live="polite">
        {status}
      </p>
      <div className="row">
        <button type="button" className="btn" onClick={reset}>
          {l.reset}
        </button>
      </div>
    </>
  );
}

function Cap({ content }: { content: Content }) {
  const c = content.cap;
  const locale = useLocale();
  const [st, setSt] = useState<CapState>(() => capStart(c));
  const [status, setStatus] = useState(c.status.idle);
  const [running, setRunning] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);
  // a spike cut short by the tab being hidden can be started again
  const scope = useDemoScope(() => {
    stopRef.current = null;
    setRunning(false);
  });
  const cash = (n: number) => money(content.money, n, locale);

  /** The one line the status announces for a state. */
  const say = (s: CapState) =>
    s.killed ? c.status.killed : s.alarm ? c.status.alarm : c.status.spiking;

  const spike = () => {
    const s = scope.current;
    if (!s || running) return;
    let cur = capStart(c);
    setSt(cur);
    if (reducedMotion.get()) {
      const end = capRun(c).at(-1) ?? cur;
      setSt(end);
      setStatus(say(end));
      return;
    }
    setRunning(true);
    setStatus(c.status.spiking);
    stopRef.current = s.interval(() => {
      const next = capStep(cur, c);
      if (next.alarm !== cur.alarm || next.killed !== cur.killed)
        setStatus(say(next));
      cur = next;
      setSt(next);
      if (capOver(next)) {
        stopRef.current?.();
        stopRef.current = null;
        setRunning(false);
      }
    }, CALL_MS);
  };

  const reset = () => {
    stopRef.current?.();
    stopRef.current = null;
    setRunning(false);
    setSt(capStart(c));
    setStatus(c.status.idle);
  };

  const level = st.killed ? "kill" : st.alarm ? "alarm" : undefined;
  return (
    <>
      <h2 className="h3">{c.heading}</h2>
      <p className="meta">{c.intro}</p>
      <div className={`lab ${css.cap}`}>
        <p className={css.capHead}>
          <span>{c.keyName}</span>
          <span>{fill(c.capLabel, { amount: cash(c.capCents) })}</span>
        </p>
        <div
          className={css.track}
          role="meter"
          aria-label={c.meterLabel}
          aria-valuemin={0}
          aria-valuemax={c.capCents}
          aria-valuenow={st.spentCents}
          aria-valuetext={cash(st.spentCents)}
        >
          <i
            className={css.spend}
            data-level={level}
            style={{ width: pct(share(st.spentCents, c.capCents)) }}
          />
          <i
            className={css.mark}
            style={{ left: pct(share(c.alarmCents, c.capCents)) }}
          />
        </div>
        <p className={css.small}>
          {fill(c.spent, { amount: cash(st.spentCents) })}
        </p>
        <div className={css.lamps}>
          <p className={css.lamp} data-on={st.alarm || undefined}>
            <i aria-hidden="true" />
            {c.alarm}: {st.alarm ? c.on : c.off}
          </p>
          <p className={css.lamp} data-kill={st.killed || undefined}>
            <i aria-hidden="true" />
            {c.kill}: {st.killed ? c.on : c.off}
          </p>
        </div>
        <p className={css.small}>
          {fill(c.blocked, { n: st.blocked })}
          <span className={css.refused} aria-hidden="true">
            {Array.from({ length: st.blocked }, (_, i) => (
              <i key={i} />
            ))}
          </span>
        </p>
      </div>
      <p className={css.say} role="status" aria-live="polite">
        {status}
      </p>
      <div className="row">
        <button
          type="button"
          className="btn main"
          disabled={running}
          onClick={spike}
        >
          {c.spike}
        </button>
        <button type="button" className="btn" onClick={reset}>
          {c.reset}
        </button>
      </div>
    </>
  );
}
