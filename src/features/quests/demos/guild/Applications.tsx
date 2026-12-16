"use client";
/**
 * The application stream: toy applicants walk through a rule node and land
 * in "to a human" or "filtered + reply sent", at the real filtered share.
 */
import { Fragment, useRef, useState } from "react";
import type { DemoContent } from "@/content/demo";
import { fill } from "@/content/fill";
import { formatPercent } from "@/lib/format";
import { useDemoScope, wait } from "../shared";
import s from "./guild.module.css";
import {
  BATCH,
  MAX_APPS,
  draw,
  num,
  stream0,
  type Applicant,
  type Stream,
} from "./model";

type Content = DemoContent<"guild">["apps"];

const CHECK_MS = 280;
const DROP_MS = 220;
const BATCH_MS = 150;

interface Bins {
  human: number[];
  out: number[];
}
const BINS0: Bins = { human: [], out: [] };

export function Applications({ c, locale }: { c: Content; locale: string }) {
  const [app, setApp] = useState<Applicant | null>(null);
  /** How many of the card's rule checks are shown. */
  const [shown, setShown] = useState(0);
  const [bins, setBins] = useState<Bins>(BINS0);
  const [status, setStatus] = useState(c.status.idle);
  const stream = useRef<Stream>(stream0());
  const busy = useRef(false);
  const [running, setRunning] = useState(false);
  const scope = useDemoScope(() => {
    busy.current = false;
    setRunning(false);
    setShown(c.rules.length);
  });

  const share = c.filteredCount / c.total;
  const shape = c.rules.map((r) => ({
    pass: r.pass.length,
    fail: r.fail.length,
  }));
  const n = bins.human.length + bins.out.length;
  const full = n >= MAX_APPS;

  const say = (a: Applicant) =>
    a.filtered
      ? fill(c.status.filtered, {
          n: a.n,
          rule: c.rules[a.failed]?.label ?? "",
        })
      : fill(c.status.passed, { n: a.n });

  /** Draws one application; `slow` reveals its checks one by one. */
  const one = async (slow: boolean): Promise<Applicant | null> => {
    const sc = scope.current;
    if (!sc || stream.current.n >= MAX_APPS) return null;
    const d = draw(stream.current, share, shape);
    stream.current = d.next;
    const a = d.app;
    setApp(a);
    if (slow) {
      for (let i = 0; i <= c.rules.length; i++) {
        setShown(i);
        if (!(await wait(sc, CHECK_MS))) return null;
      }
    } else setShown(c.rules.length);
    if (!(await wait(sc, slow ? DROP_MS : BATCH_MS))) return null;
    setBins((b) =>
      a.filtered
        ? { ...b, out: [...b.out, a.n] }
        : { ...b, human: [...b.human, a.n] },
    );
    return a;
  };

  const go = async (k: number) => {
    if (busy.current || full) return;
    busy.current = true;
    setRunning(true);
    let last: Applicant | null = null;
    for (let i = 0; i < k; i++) {
      const a = await one(k === 1);
      if (!a) break;
      last = a;
    }
    busy.current = false;
    setRunning(false);
    // one announcement per click, not one per card of a batch
    if (last)
      setStatus(stream.current.n >= MAX_APPS ? c.status.full : say(last));
  };

  const again = () => {
    if (busy.current) return;
    stream.current = stream0();
    setApp(null);
    setShown(0);
    setBins(BINS0);
    setStatus(c.status.idle);
  };

  const pct = n ? (bins.out.length / n) * 100 : 0;
  return (
    <>
      <h2 className="h3">{c.heading}</h2>
      <div className="lab">
        <p>{c.text}</p>
        <div className={s.flow}>
          <div key={app?.n ?? 0} className={s.card}>
            {app ? (
              <>
                <p className={s.title}>{fill(c.card, { n: app.n })}</p>
                <dl>
                  {c.rules.map((r, i) => (
                    <Fragment key={r.field}>
                      <dt>{r.field}</dt>
                      <dd>
                        {(app.checks[i] ? r.pass : r.fail)[app.picks[i] ?? 0]}
                      </dd>
                    </Fragment>
                  ))}
                </dl>
              </>
            ) : null}
          </div>
          <div className={s.rules}>
            <p className={s.title}>{c.rulesHeading}</p>
            <ul>
              {c.rules.map((r, i) => {
                const on = app !== null && i < shown;
                const ok = app?.checks[i] ?? true;
                return (
                  <li key={r.label}>
                    <span>{r.label}</span>
                    <b className={on ? (ok ? s.pass : s.fail) : undefined}>
                      {on ? (ok ? c.ok : c.no) : ""}
                    </b>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <div className={s.bins}>
          <Bin label={c.human} items={bins.human} locale={locale} />
          <Bin label={c.filtered} items={bins.out} locale={locale} out />
        </div>
        <div className={s.controls}>
          <button
            type="button"
            className="btn main"
            aria-disabled={running || full || undefined}
            onClick={() => void go(1)}
          >
            {c.next}
          </button>
          <button
            type="button"
            className="btn"
            aria-disabled={running || full || undefined}
            onClick={() => void go(BATCH)}
          >
            {fill(c.batch, { n: BATCH })}
          </button>
          <button
            type="button"
            className="btn"
            aria-disabled={running || n === 0 || undefined}
            onClick={again}
          >
            {c.again}
          </button>
        </div>
        <p className={s.status} role="status">
          {status}
        </p>
        {n ? (
          <p className={s.facts}>
            {fill(c.split, {
              pct: formatPercent(pct, locale),
              real: formatPercent(share * 100, locale),
            })}
          </p>
        ) : null}
        <p className={s.facts}>
          {fill(c.realTotals, {
            total: num(c.total, locale),
            filtered: num(c.filteredCount, locale),
            emails: num(c.emails, locale),
            human: num(c.humanCount, locale),
          })}{" "}
          {fill(c.saved, {
            min: num(c.hoursMin, locale),
            max: num(c.hoursMax, locale),
          })}
        </p>
        <p className="note">{c.note}</p>
      </div>
    </>
  );
}

function Bin(props: {
  label: string;
  items: number[];
  locale: string;
  out?: boolean;
}) {
  return (
    <div className={`${s.bin} ${props.out ? s.out : ""}`}>
      <strong>{num(props.items.length, props.locale)}</strong>
      <span>{props.label}</span>
      <div className={s.dots} aria-hidden="true">
        {props.items.map((k) => (
          <i key={k} />
        ))}
      </div>
    </div>
  );
}
