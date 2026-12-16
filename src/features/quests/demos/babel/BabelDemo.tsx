"use client";
/**
 * The Babel Gate: a toy ad walks into the gate and comes out in every
 * picked language. Each version waits for a human to approve it (the
 * visitor). Below, the real median times run on a scaled clock.
 */
import { useState } from "react";
import { fill } from "@/content/fill";
import type { DemoContent } from "@/content/demo";
import { useLocale } from "@/i18n/link";
import { formatDecimal } from "@/lib/format";
import type { DemoProps } from "../registry";
import { anim, useDemoScope, wait } from "../shared";
import css from "./babel.module.css";
import {
  AD_ART,
  allCodes,
  clockAt,
  clockMs,
  runOrder,
  statusLine,
  toggle,
  type Language,
  type Phase,
} from "./model";
import { PIX } from "@/features/os/ui/pixels";

type Content = DemoContent<"babel">;

/** The ad's walk into the gate, then the gap between two arrivals. */
const GATE_MS = 650;
const STEP_MS = 220;

export function BabelDemo({ demo }: DemoProps) {
  if (demo.demoKey !== "babel") return null;
  return <Babel content={demo.content} />;
}

/** A 12×12 pixel pattern as crisp SVG squares in `currentColor`. */
function Pixels({ rows }: { rows: readonly string[] }) {
  return (
    <svg
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={css.px}
    >
      {rows.flatMap((r, y) =>
        [...r].map((c, x) =>
          c === "." ? null : (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={1}
              height={1}
              fill="currentColor"
              opacity={c === "+" ? 0.45 : 1}
            />
          ),
        ),
      )}
    </svg>
  );
}

/** One version of the toy ad, in its own language and direction. */
function Ad({ l, className }: { l: Language; className?: string }) {
  return (
    <div
      className={className ? `${css.ad} ${className}` : css.ad}
      lang={l.code}
      dir={l.rtl ? "rtl" : "ltr"}
    >
      <span className={css.art}>
        <Pixels rows={AD_ART} />
      </span>
      <span className={css.hl}>{l.headline}</span>
      <span className={css.cta}>{l.cta}</span>
    </div>
  );
}

function Babel({ content }: { content: Content }) {
  const { languages, timing } = content;
  const locale = useLocale();
  const [picked, setPicked] = useState<string[]>(() => allCodes(languages));
  const [phase, setPhase] = useState<Phase>("idle");
  const [run, setRun] = useState<Language[]>([]);
  const [arrived, setArrived] = useState(0);
  const [ok, setOk] = useState<string[]>([]);
  /** Median minutes on the clock; at rest it shows both medians. */
  const [elapsed, setElapsed] = useState(timing.videoMinutes);
  const [ticking, setTicking] = useState(false);
  const scope = useDemoScope(() => {
    // a hidden tab finishes whatever was mid-flight
    setPhase((p) => (p === "running" ? "out" : p));
    setArrived(Number.POSITIVE_INFINITY);
    setTicking(false);
    setElapsed(timing.videoMinutes);
  });

  const running = phase === "running";
  const source = languages[0];
  const count = runOrder(languages, picked).length;
  const total = phase === "idle" ? count : run.length;

  const pick = (code: string) => {
    setPicked((p) => toggle(languages, p, code));
    setPhase("idle");
    setRun([]);
    setOk([]);
  };

  const send = async () => {
    const s = scope.current;
    if (!s || running) return;
    const order = runOrder(languages, picked);
    setRun(order);
    setOk([]);
    setArrived(0);
    setPhase("running");
    if (!(await wait(s, GATE_MS))) return;
    for (let i = 1; i <= order.length; i++) {
      if (!(await wait(s, STEP_MS))) return;
      setArrived(i);
    }
    setPhase("out");
  };

  const approve = (code: string) =>
    setOk((o) =>
      o.includes(code) ? o.filter((c) => c !== code) : [...o, code],
    );

  const tick = () => {
    const s = scope.current;
    if (!s || ticking) return;
    setTicking(true);
    setElapsed(0);
    anim(
      s,
      clockMs(timing),
      (p) => setElapsed(p * timing.videoMinutes),
      () => setTicking(false),
    );
  };

  const clock = clockAt(timing, elapsed);
  const rows = [
    { key: "image", label: timing.image, row: clock.image },
    { key: "video", label: timing.video, row: clock.video },
  ];
  const out = run.slice(0, arrived);

  return (
    <>
      <h2 className="h3">{content.heading}</h2>
      <p>{content.intro}</p>
      <div className="lab">
        <fieldset className={css.pick}>
          <legend className="meta">{content.pickLabel}</legend>
          <div className="opt">
            {languages.map((l, i) => (
              <button
                key={l.code}
                type="button"
                aria-pressed={i === 0 || picked.includes(l.code)}
                disabled={i === 0 || running}
                onClick={() => pick(l.code)}
              >
                {l.name}
                {i === 0 ? (
                  <small className={css.tag}>{content.sourceTag}</small>
                ) : null}
              </button>
            ))}
          </div>
        </fieldset>
        <div className={css.stage}>
          {source ? (
            <figure className={css.src} aria-label={content.adLabel}>
              <Ad l={source} className={running ? css.in : undefined} />
            </figure>
          ) : null}
          <span className={css.path} aria-hidden="true" />
          <span
            className={running ? `${css.gate} ${css.on}` : css.gate}
            role="img"
            aria-label={content.gateLabel}
          >
            <Pixels rows={PIX.babel} />
          </span>
        </div>
        <div className="row">
          <button
            type="button"
            className="btn main"
            disabled={running}
            onClick={() => void send()}
          >
            {fill(content.send, { n: String(count) })}
          </button>
        </div>
        <p className="console" role="status" aria-live="polite">
          {statusLine(content.status, phase, total, ok.length)}
        </p>
        {out.length > 0 ? (
          <ol className={css.out}>
            {out.map((l, i) => {
              const done = ok.includes(l.code);
              return (
                <li key={l.code} className={done ? css.ok : undefined}>
                  <span className={css.code}>
                    {l.code}
                    {i === 0 ? ` · ${content.sourceTag}` : null}
                  </span>
                  <Ad l={l} />
                  <button
                    type="button"
                    className={css.approve}
                    aria-pressed={done}
                    aria-label={fill(content.approveLabel, { lang: l.name })}
                    onClick={() => approve(l.code)}
                  >
                    {done ? content.approved : content.approve}
                  </button>
                </li>
              );
            })}
          </ol>
        ) : null}
        <p className="note">{content.note}</p>
      </div>
      <h2 className="h3">{timing.heading}</h2>
      <div className={css.clock}>
        {rows.map(({ key, label, row }) => (
          <div key={key} className={css.crow}>
            <span>{label}</span>
            <i className={css.bar}>
              <b style={{ transform: `scaleX(${row.p})` }} />
            </i>
            <output>{fill(timing.value, { m: String(row.m) })}</output>
          </div>
        ))}
      </div>
      <p className="meta">
        {fill(timing.scale, {
          s: formatDecimal(timing.secondsPerMinute, locale),
        })}
      </p>
      <div className="row">
        <button type="button" className="btn" disabled={ticking} onClick={tick}>
          {timing.run}
        </button>
      </div>
    </>
  );
}
