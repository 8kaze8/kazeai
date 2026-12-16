"use client";
/**
 * The Night Watch: a night from 00:00 to 07:00. Five of the ninety jobs
 * fire on their lanes at their real cadence while the moon crosses the sky;
 * the night's (illustrative) errors trickle in and the triage agent turns
 * each signature into a fix PR before the morning card.
 */
import { useRef, useState, type CSSProperties } from "react";
import type { DemoContent } from "@/content/demo";
import { fill } from "@/content/fill";
import { createRng } from "@/engine/rng";
import { PixelIcon } from "@/features/os/ui/PixelIcon";
import type { DemoProps } from "../registry";
import { anim, useDemoScope } from "../shared";
import {
  clock,
  ERRORS,
  LANES,
  latest,
  makeNight,
  moonAt,
  NIGHT,
  pct,
  PLAY_MS,
  playMinute,
  runs,
  ticks,
  type LaneKey,
  type Night,
} from "./model";
import css from "./night.module.css";

type Content = DemoContent<"night">;

const COLOR: Record<LaneKey, string> = {
  autotag: "var(--lilac)",
  ledger: "var(--amber)",
  alarm: "var(--sky)",
  alts: "var(--mint)",
  verdict: "var(--cyan)",
};
const HOURS = Array.from({ length: NIGHT / 60 + 1 }, (_, h) => h * 60);

export function NightDemo({ demo }: DemoProps) {
  if (demo.demoKey !== "night") return null;
  return <NightWatch content={demo.content} />;
}

function statusOf(c: Content, night: Night, m: number): string {
  const e = latest(night, m);
  const time = clock(e.t);
  switch (e.kind) {
    case "dusk":
      return c.status.dusk;
    case "pr":
      return fill(c.status.pr, {
        time,
        sig: c.triage.signatures[e.sig] ?? "",
      });
    case "morning":
      return fill(c.status.morning, { prs: night.prs.length });
    default:
      return fill(c.status[e.kind], { time });
  }
}

function NightWatch({ content: c }: { content: Content }) {
  const sigs = c.triage.signatures.length;
  const [seed, setSeed] = useState(1);
  const [m, setM] = useState(0);
  const [playing, setPlaying] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);
  const scope = useDemoScope(() => {
    stopRef.current = null;
    setPlaying(false);
  });
  const night = makeNight(ERRORS, sigs, createRng(seed));

  const stop = () => {
    stopRef.current?.();
    stopRef.current = null;
    setPlaying(false);
  };
  const play = (from: number) => {
    const s = scope.current;
    if (!s) return;
    stopRef.current?.();
    setM(from);
    setPlaying(true);
    stopRef.current = anim(
      s,
      (PLAY_MS * (NIGHT - from)) / NIGHT,
      (p) => setM(playMinute(from, p)),
      () => {
        stopRef.current = null;
        setPlaying(false);
      },
    );
  };
  const press = () => {
    if (playing) return stop();
    if (m < NIGHT) return play(m);
    setSeed((x) => x + 1);
    play(0);
  };

  const done = m >= NIGHT;
  const label = playing
    ? c.controls.pause
    : done
      ? c.controls.again
      : m > 0
        ? c.controls.resume
        : c.controls.play;
  const moon = moonAt(m);
  const dawn = Math.max(0, Math.min(1, (m - NIGHT + 60) / 60));
  const arrived = night.errors.filter((e) => e.t <= m);
  const prOf = (sig: number) =>
    night.prs.find((p) => p.sig === sig && p.t <= m);

  return (
    <>
      <h2 className="h3">{c.heading}</h2>
      <p>{c.text}</p>
      <div className="lab">
        <div className={css.top}>
          <p className={css.clock}>{clock(m)}</p>
          <button type="button" className="btn main" onClick={press}>
            {label}
          </button>
        </div>
        <div
          className={css.sky}
          aria-hidden="true"
          style={
            { "--mx": moon.x, "--mh": moon.h, "--dawn": dawn } as CSSProperties
          }
        >
          <PixelIcon name="moon" className={css.moon} />
        </div>
        <p className={`console ${css.say}`} role="status">
          {statusOf(c, night, m)}
        </p>
        <div
          className={css.lanes}
          style={{ "--p": `${pct(m)}%` } as CSSProperties}
        >
          {LANES.map((k) => (
            <div key={k} className={css.lane}>
              <p className={css.name}>
                <b>{c.lanes[k].name}</b>
                <span>{c.lanes[k].cadence}</span>
                <output>{fill(c.runs, { n: runs(k, m) })}</output>
              </p>
              <div
                className={css.track}
                aria-hidden="true"
                style={{ "--c": COLOR[k] } as CSSProperties}
              >
                <div className={css.rail} data-lane={k}>
                  {ticks(k).map((t) => (
                    <i
                      key={t.t}
                      className={t.t <= m ? css.on : undefined}
                      data-major={t.major || undefined}
                      style={{ left: `${pct(t.t)}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          ))}
          <div className={css.lane}>
            <p className={css.name}>
              <b>{c.lanes.errors.name}</b>
              <span>{c.lanes.errors.cadence}</span>
              <output>{fill(c.errorCount, { n: arrived.length })}</output>
            </p>
            <div className={`${css.track} ${css.errs}`} aria-hidden="true">
              <div className={css.rail}>
                {arrived.map((e, i) => (
                  <i
                    key={i}
                    className={prOf(e.sig) ? css.read : css.on}
                    style={{ left: `${pct(e.t)}%`, top: `${e.y * 70}%` }}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className={css.lane}>
            <span />
            <div className={css.axis}>
              <div className={css.hours} aria-hidden="true">
                {HOURS.map((h) => (
                  <span key={h} style={{ left: `${pct(h)}%` }}>
                    {clock(h)}
                  </span>
                ))}
              </div>
              <input
                type="range"
                min={0}
                max={NIGHT}
                step={5}
                value={m}
                aria-label={c.controls.scrub}
                aria-valuetext={clock(m)}
                onChange={(e) => {
                  stop();
                  setM(Number(e.currentTarget.value));
                }}
              />
            </div>
          </div>
        </div>
        <h3 className={css.sub}>{c.triage.heading}</h3>
        {arrived.length === 0 ? (
          <p className="meta">{c.triage.waiting}</p>
        ) : (
          <ul className={css.cards}>
            {c.triage.signatures.map((name, sig) => {
              const mine = arrived.filter((e) => e.sig === sig).length;
              if (!mine) return null;
              const pr = prOf(sig);
              return (
                <li key={name} className={pr ? css.fixed : undefined}>
                  <b>{name}</b>
                  <span className={css.dots} aria-hidden="true">
                    {Array.from({ length: mine }, (_, i) => (
                      <i key={i} />
                    ))}
                  </span>
                  <span>{fill(c.triage.errors, { n: mine })}</span>
                  <span className={css.state}>
                    {pr
                      ? fill(c.triage.pr, { time: clock(pr.t) })
                      : c.triage.reading}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        {done ? (
          <section className={css.morning}>
            <h3 className={css.sub}>{c.morning.heading}</h3>
            <p>
              {fill(c.morning.tonight, {
                errors: night.errors.length,
                sigs,
                prs: night.prs.length,
              })}
            </p>
            <h4>{c.morning.recordHeading}</h4>
            <ul>
              {c.morning.record.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ) : null}
        <p className="note">{c.note}</p>
      </div>
    </>
  );
}
