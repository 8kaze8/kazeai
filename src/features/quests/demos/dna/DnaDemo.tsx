"use client";
/**
 * Creative DNA (quests2.js `V.dna`, P-QD-02…05): scan a toy ad into tags
 * with evidence boxes, a heat map with one square per tag in the taxonomy,
 * and the cost of reading a whole ad library.
 */
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { fill } from "@/content/fill";
import type { DemoContent } from "@/content/demo";
import { onFrame } from "@/engine/scheduler";
import { reducedMotion } from "@/engine/signals";
import {
  adSpec,
  adTags,
  adTexts,
  drawAd,
  loadAdFont,
  type AdInfo,
  type AdSpec,
  type AdTag,
} from "@/features/ad-forge/engine/ad";
import { useShell } from "@/features/os/ui/shell-context";
import { useLocale } from "@/i18n/link";
import type { DemoProps } from "../registry";
import { anim, ctxOf, useDemoScope } from "../shared";
import {
  cool,
  evidence,
  HEAT_COLS,
  HEAT_SIZE,
  heatColor,
  heatRows,
  tagCost,
  formatCount,
  warm,
} from "./model";

type Content = DemoContent<"dna">;

export function DnaDemo({ demo }: DemoProps) {
  if (demo.demoKey !== "dna") return null;
  return <Dna content={demo.content} />;
}

/** "Videos to tag: {n}" with the number in bold, as in the prototype. */
function Bolded({ tpl, n }: { tpl: string; n: string }) {
  const at = tpl.indexOf("{n}");
  if (at < 0) return <>{tpl}</>;
  return (
    <>
      {tpl.slice(0, at)}
      <b>{n}</b>
      {tpl.slice(at + 3)}
    </>
  );
}

function Dna({ content }: { content: Content }) {
  const vocab = useShell().copy.adforge;
  const locale = useLocale();
  const cv = useRef<HTMLCanvasElement>(null);
  const spec = useRef<AdSpec>(adSpec({ seed: 21, pal: 4 }));
  const busy = useRef(false);
  const [tags, setTags] = useState<AdTag[] | null>(null);
  const [on, setOn] = useState<number | null>(null);
  const [hl, setHl] = useState<CSSProperties | null>(null);
  const scope = useDemoScope(() => {
    busy.current = false;
  });

  const put = (): AdInfo | null => {
    const c = cv.current;
    return c ? drawAd(c, spec.current, "4:5", 2, vocab) : null;
  };
  const show = (b: AdTag["box"], ad: { w: number; h: number } | null) => {
    if (!b || !ad) return setHl(null);
    const e = evidence(b, ad);
    setHl({
      left: `${e.left}%`,
      top: `${e.top}%`,
      width: `${e.width}%`,
      height: `${e.height}%`,
    });
  };

  useEffect(() => {
    let live = true;
    void loadAdFont(adTexts(vocab)).then(() => {
      if (live && !busy.current) put();
    });
    return () => {
      live = false;
    };
    // drawn once the font is in; later draws come from the buttons
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vocab]);

  const another = () => {
    if (busy.current) return;
    spec.current = adSpec();
    put();
    show(null, null);
    setOn(null);
    setTags(null);
  };

  const scan = () => {
    const s = scope.current;
    if (busy.current || !s) return;
    busy.current = true;
    show(null, null);
    setOn(null);
    setTags([]);
    const info = put();
    if (!info) {
      busy.current = false;
      return;
    }
    const T = adTags(spec.current, info, vocab, locale);
    let n = 0;
    anim(
      s,
      1900,
      (p) => {
        put();
        const c = cv.current;
        const x = ctxOf(c);
        if (!c || !x) return;
        const y = c.height * p;
        x.fillStyle = "#bda0ff55";
        x.fillRect(0, y - 24, c.width, 24);
        x.fillStyle = "#bda0ff";
        x.fillRect(0, y, c.width, 4);
        const k = Math.floor(p * T.length + 0.001);
        if (k > n) {
          n = k;
          setTags(T.slice(0, n));
        }
      },
      () => {
        put();
        busy.current = false;
      },
    );
  };

  const tap = (i: number, t: AdTag) => {
    const was = on === i;
    setOn(was ? null : i);
    // the ad's size in art px (drawn at 2 screen px per art px)
    const c = cv.current;
    show(was ? null : t.box, c ? { w: c.width / 2, h: c.height / 2 } : null);
  };

  /* ── heat map ── */
  const squares = content.heatmap.squares;
  const rows = heatRows(squares);
  const dots = useRef<HTMLCanvasElement>(null);
  const heat = useRef<Float32Array>(new Float32Array(squares));
  const paint = () => {
    const c = dots.current;
    const x = ctxOf(c);
    if (!c || !x) return;
    const h = heat.current;
    x.clearRect(0, 0, c.width, c.height);
    for (let i = 0; i < squares; i++) {
      const v = h[i] ?? 0;
      const z = HEAT_SIZE - 2 + v * 3;
      x.fillStyle = v > 0.25 ? "#f1fffb" : heatColor(i);
      x.fillRect(
        (i % HEAT_COLS) * HEAT_SIZE + 1 - v * 1.5,
        ((i / HEAT_COLS) | 0) * HEAT_SIZE + 1 - v * 1.5,
        z,
        z,
      );
    }
  };
  const loopOff = useRef<(() => void) | null>(null);
  useEffect(() => {
    heat.current = new Float32Array(squares);
    paint();
    return () => {
      loopOff.current?.();
      loopOff.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [squares]);
  const onHeat = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (reducedMotion.get()) return;
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    warm(
      heat.current,
      ((e.clientX - r.left) / r.width) * HEAT_COLS,
      ((e.clientY - r.top) / r.height) * rows,
    );
    if (loopOff.current) return;
    loopOff.current = onFrame(() => {
      const any = cool(heat.current);
      paint();
      if (!any) {
        loopOff.current?.();
        loopOff.current = null;
      }
    });
  };

  /* ── cost ── */
  const id = useId();
  const [videos, setVideos] = useState(content.cost.initial);

  return (
    <>
      <h2 className="h3">{content.scan.heading}</h2>
      <div className="duo">
        <div>
          <p>{content.scan.text}</p>
          <div className="row" style={{ margin: "12px 0" }}>
            <button type="button" className="btn main" onClick={scan}>
              {content.scan.scan}
            </button>
            <button type="button" className="btn" onClick={another}>
              {content.scan.another}
            </button>
          </div>
          <div className="tags">
            {tags === null ? (
              <p className="meta">{content.scan.empty}</p>
            ) : (
              tags.map((t, i) => (
                <button
                  key={`${t.k}-${i}`}
                  type="button"
                  aria-pressed={on === i}
                  onClick={() => tap(i, t)}
                >
                  <small>{t.k}</small>
                  <b>{t.v}</b>
                </button>
              ))
            )}
          </div>
        </div>
        <div style={{ position: "relative", lineHeight: 0 }} data-box="">
          <canvas ref={cv} role="img" aria-label={content.scan.canvasLabel} />
          <span className="hl" hidden={!hl} style={hl ?? undefined} />
        </div>
      </div>
      <h2 className="h3">{content.heatmap.heading}</h2>
      <p className="meta">{content.heatmap.caption}</p>
      <canvas
        ref={dots}
        className="dots"
        width={HEAT_COLS * HEAT_SIZE}
        height={rows * HEAT_SIZE}
        role="img"
        aria-label={content.heatmap.label}
        onPointerMove={onHeat}
      />
      <h2 className="h3">{content.cost.heading}</h2>
      <div className="slide">
        <label htmlFor={id}>
          <Bolded tpl={content.cost.label} n={formatCount(videos, locale)} />
        </label>
        <input
          id={id}
          type="range"
          min={content.cost.min}
          max={content.cost.max}
          step={content.cost.step}
          value={videos}
          onChange={(e) => setVideos(Number(e.currentTarget.value))}
        />
        <output htmlFor={id}>
          {fill(content.cost.output, {
            cost: formatCount(
              tagCost(videos, content.cost.perVideoUsd),
              locale,
            ),
          })}
        </output>
        <p className="meta">{content.cost.note}</p>
      </div>
    </>
  );
}
