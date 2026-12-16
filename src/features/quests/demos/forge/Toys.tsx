"use client";
/**
 * The Creative Factory's other toys (quests2.js `V.forge.mount`): the
 * library you can question, before/after cards, the fatigue curve and one
 * ad in three platform shapes.
 */
import { useEffect, useId, useRef, useState } from "react";
import { fill } from "@/content/fill";
import type { DemoContent } from "@/content/demo";
import { createScope } from "@/engine/lifecycle";
import {
  adTexts,
  drawAd,
  loadAdFont,
  type AdVocab,
} from "@/features/ad-forge/engine/ad";
import { anim, ctxOf } from "../shared";
import {
  FILTER_OPTS,
  HOMES_AD,
  LIB,
  dotGrid,
  fatigueBar,
  fatigueState,
  matches,
  moreLike,
  toggleFilter,
  type FilterKey,
  type Filters,
} from "./model";

type Forge = DemoContent<"forge">;

const nameOf = (vocab: AdVocab, k: FilterKey, v: string): string => {
  const map: Record<string, string> =
    k === "hook"
      ? vocab.hooks
      : k === "layout"
        ? vocab.layouts
        : k === "pose"
          ? vocab.poses
          : Object.fromEntries(
              Object.entries(vocab.products).map(([key, p]) => [key, p.name]),
            );
  return map[v] ?? v;
};

/* ── A library you can question ── */
export function Library({ c, vocab }: { c: Forge["library"]; vocab: AdVocab }) {
  const [fs, setFs] = useState<Filters>({});
  const wallRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let live = true;
    void loadAdFont(adTexts(vocab)).then(() => {
      if (!live) return;
      wallRef.current?.querySelectorAll("canvas").forEach((cv, i) => {
        const s = LIB[i];
        if (s) drawAd(cv, s, "4:5", 1.5, vocab);
      });
    });
    return () => {
      live = false;
    };
  }, [vocab]);
  const ok = matches(LIB, fs);
  const n = ok.filter(Boolean).length;
  const total = LIB.length;
  return (
    <>
      <h2 className="h3">{c.heading}</h2>
      <p>{c.text}</p>
      <div className="lab">
        <div className="opt">
          {FILTER_OPTS.map(([k, v]) => (
            <button
              key={`${k}-${v}`}
              type="button"
              aria-pressed={fs[k] === v}
              onClick={() => setFs((f) => toggleFilter(f, k, v))}
            >
              {nameOf(vocab, k, v)}
            </button>
          ))}
        </div>
        <div className="wall" ref={wallRef}>
          {LIB.map((s, i) => (
            <button
              key={s.seed}
              type="button"
              className={ok[i] ? undefined : "off"}
              aria-label={fill(c.adLabel, {
                n: i + 1,
                product: vocab.products[s.product].name,
                hook: vocab.hooks[s.hook],
              })}
              onClick={() => setFs(moreLike(s))}
            >
              <canvas width={202} height={253} />
            </button>
          ))}
        </div>
        <p className="note" role="status">
          {n ? fill(c.count, { n, total }) : fill(c.empty, { total })}
        </p>
      </div>
    </>
  );
}

/* ── Before and after ── */
type Card = Forge["beforeAfter"]["cards"][number];

function SwapCard({ card, c }: { card: Card; c: Forge["beforeAfter"] }) {
  const [on, setOn] = useState(false);
  const cvRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const x = ctxOf(cvRef.current);
    if (!x) return;
    const sc = card.scale;
    if (sc.kind === "bar") {
      const scope = createScope();
      const ms = (on ? sc.afterSeconds : sc.beforeSeconds) * 1000;
      anim(scope, ms, (p) => {
        x.clearRect(0, 0, 200, 80);
        x.fillStyle = "#2f5a57";
        x.fillRect(0, 30, 200, 20);
        x.fillStyle = on ? "#25f4f4" : "#ff7566";
        x.fillRect(0, 30, (200 * p) | 0, 20);
      });
      return () => scope.destroy();
    }
    x.clearRect(0, 0, 200, 80);
    for (const d of dotGrid(sc.total, sc.before, sc.after, on)) {
      x.fillStyle = d.color;
      x.fillRect(d.x, d.y, d.w, d.h);
    }
  }, [on, card]);
  const side = on ? card.after : card.before;
  return (
    <button type="button" aria-pressed={on} onClick={() => setOn((v) => !v)}>
      <span className="w">{card.label}</span>
      <span className="v">{side.value}</span>
      <canvas ref={cvRef} width={200} height={80} aria-hidden="true" />
      <span className="w">
        {fill(c.captionFormat, {
          state: on ? c.after : c.before,
          caption: side.caption,
        })}
      </span>
    </button>
  );
}

export function BeforeAfter({ c }: { c: Forge["beforeAfter"] }) {
  return (
    <>
      <h2 className="h3">{c.heading}</h2>
      <p>{c.text}</p>
      <div className="swap" style={{ marginTop: 12 }}>
        {c.cards.map((card) => (
          <SwapCard key={card.key} card={card} c={c} />
        ))}
      </div>
    </>
  );
}

/* ── Ads get tired ── */
export function Fatigue({ c }: { c: Forge["fatigue"] }) {
  const id = useId();
  const [day, setDay] = useState(1);
  const [reset, setReset] = useState(0);
  const cvRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ctxOf(cvRef.current);
    if (!g) return;
    g.clearRect(0, 0, 800, 240);
    g.strokeStyle = "#1c3838";
    g.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      g.beginPath();
      g.moveTo(0, i * 40);
      g.lineTo(800, i * 40);
      g.stroke();
    }
    for (let i = 1; i <= 30; i++) {
      const { v, color } = fatigueBar(i, day, reset);
      g.fillStyle = color;
      g.fillRect((i - 1) * 26.6 + 3, 230 - v * 200, 20, v * 200);
    }
  }, [day, reset]);
  const [pre, post] = c.day.split("{n}");
  return (
    <>
      <h2 className="h3">{c.heading}</h2>
      <p>{c.text}</p>
      <div className="lab">
        <canvas
          ref={cvRef}
          className="curve"
          width={800}
          height={240}
          role="img"
          aria-label={c.label}
        />
        <label htmlFor={id}>
          {pre}
          <b data-day="">{day}</b>
          {post}
        </label>
        <input
          id={id}
          type="range"
          min={1}
          max={30}
          value={day}
          onChange={(e) => {
            const d = Number(e.currentTarget.value);
            if (d < reset) setReset(0);
            setDay(d);
          }}
        />
        <p role="status" data-fat="">
          {c[fatigueState(day, reset)]}
        </p>
        <div className="row" style={{ marginTop: 8 }}>
          <button type="button" className="btn" onClick={() => setReset(day)}>
            {c.swap}
          </button>
        </div>
        <p className="note">{c.note}</p>
      </div>
    </>
  );
}

/* ── One ad, three front doors ── */
export function Platforms({
  c,
  vocab,
}: {
  c: Forge["platforms"];
  vocab: AdVocab;
}) {
  const [shown, setShown] = useState(() => c.items.map(() => true));
  const homesRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let live = true;
    void loadAdFont(adTexts(vocab)).then(() => {
      const s = LIB[HOMES_AD];
      if (!live || !s) return;
      homesRef.current?.querySelectorAll("canvas").forEach((cv, i) => {
        const it = c.items[i];
        if (it) drawAd(cv, s, it.format, 2, vocab);
      });
    });
    return () => {
      live = false;
    };
  }, [vocab, c.items]);
  return (
    <>
      <h2 className="h3">{c.heading}</h2>
      <p>{c.text}</p>
      <div className="lab">
        <div className="opt">
          {c.items.map((it, i) => (
            <button
              key={it.name}
              type="button"
              aria-pressed={shown[i] ?? true}
              onClick={() =>
                setShown((v) => v.map((x, j) => (j === i ? !x : x)))
              }
            >
              {it.name}
            </button>
          ))}
        </div>
        <div className="homes" ref={homesRef} style={{ marginTop: 16 }}>
          {c.items.map((it, i) => (
            <figure key={it.name} className={shown[i] ? undefined : "off"}>
              <canvas
                role="img"
                aria-label={fill(c.label, { format: it.format })}
              />
              <figcaption>
                {it.name} <span className="meta">{it.format}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </>
  );
}
