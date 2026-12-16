"use client";
/**
 * The Scrying Pool: touch the water (or press Scry) and a toy rival ad
 * rises out of it. Gemini's read of its visual DNA drops in layer by
 * layer, three variation strategies follow, and the picture is outpainted
 * from 4:5 to 9:16. The ads are invented; the counter's totals are real.
 */
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";
import { fill } from "@/content/fill";
import type { DemoContent } from "@/content/demo";
import { onFrame } from "@/engine/scheduler";
import { reducedMotion } from "@/engine/signals";
import { useSignal } from "@/features/os/ui/hooks";
import { useLocale } from "@/i18n/link";
import type { DemoProps } from "../registry";
import { anim, ctxOf, useDemoScope, wait } from "../shared";
import { FONT, fitCanvas, paintOutpaint, paintPool, renderAd } from "./draw";
import {
  addRipple,
  adSpot,
  formatCount,
  H,
  nextAd,
  OUT_H,
  OUT_W,
  paletteOf,
  W,
  type Ripple,
} from "./model";
import css from "./scrying.module.css";

type Content = DemoContent<"scrying">;
type Phase =
  "idle" | "rising" | "reading" | "drafting" | "outpainting" | "done";

/** Seconds the ad takes to surface. */
const RISE = 1.1;

export function ScryingDemo({ demo }: DemoProps) {
  if (demo.demoKey !== "scrying") return null;
  return <Scrying content={demo.content} />;
}

function Scrying({ content }: { content: Content }) {
  const { ads, dna, status, outpaint, platforms } = content;
  const locale = useLocale();
  const reduced = useSignal(reducedMotion);
  const pool = useRef<HTMLCanvasElement>(null);
  const out = useRef<HTMLCanvasElement>(null);
  const ripples = useRef<Ripple[]>([]);
  const spot = useRef({ x: W / 2, y: H / 2 });
  /** When the current ad started rising (seconds). */
  const riseT0 = useRef(0);
  const idx = useRef(-1);
  const outP = useRef(0);
  const inflight = useRef(false);
  const k = useRef(1);
  const arts = useRef(new Map<number, HTMLCanvasElement>());
  const [adIdx, setAdIdx] = useState(-1);
  const [phase, setPhase] = useState<Phase>("idle");
  const [tags, setTags] = useState(0);
  const [seen, setSeen] = useState(0);
  const [fontGen, setFontGen] = useState(0);

  /** Lands the current read in full (also when the tab hid mid-way). */
  const finish = () => {
    inflight.current = false;
    outP.current = 1;
    setTags(dna.layers.length);
    setPhase("done");
    setSeen((n) => n + 1);
  };
  const scope = useDemoScope(() => {
    if (inflight.current) finish();
  });

  const artOf = (i: number) => {
    const ad = ads[i];
    if (!ad) return null;
    let a = arts.current.get(i);
    if (!a) {
      a = renderAd(ad, paletteOf(i), k.current);
      arts.current.set(i, a);
    }
    return a;
  };

  const paintOut = (withArt: boolean) => {
    const x = ctxOf(out.current);
    if (!x) return;
    const art = withArt ? artOf(idx.current) : null;
    paintOutpaint(x, art, paletteOf(idx.current), outP.current);
  };

  const frame = (now: number) => {
    const x = ctxOf(pool.current);
    if (!x) return;
    const t = now / 1000;
    const art = idx.current >= 0 ? artOf(idx.current) : null;
    const p = reduced ? 1 : (t - riseT0.current) / RISE;
    const bob = reduced || p < 1 ? 0 : Math.round(Math.sin(t * 1.6) * 1.5);
    paintPool(
      x,
      reduced ? 0 : t,
      reduced ? [] : ripples.current,
      art ? { art, ...spot.current, p } : null,
      bob,
    );
  };

  /* size both canvases once (DPR ≤ 2), and load the pixel font */
  useEffect(() => {
    if (pool.current) k.current = fitCanvas(pool.current, W, H);
    if (out.current) fitCanvas(out.current, OUT_W, OUT_H);
    arts.current.clear();
    if (!document.fonts) return;
    let live = true;
    void document.fonts
      .load(`22px ${FONT}`, "Aa")
      .then(() => {
        if (live) setFontGen((g) => g + 1);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  /* new words or a loaded font: redraw the ads */
  useEffect(() => {
    arts.current.clear();
  }, [content, fontGen]);

  /* the pool: a live surface, or one still frame under reduced motion */
  useEffect(() => {
    if (reduced) {
      frame(performance.now());
      return;
    }
    const el = pool.current ?? undefined;
    return onFrame((_dt, now) => frame(now), { element: el });
    // frame reads refs; these are the inputs that change what it draws
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, adIdx, phase, content, fontGen]);

  useEffect(() => {
    paintOut(phase === "outpainting" || phase === "done");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, adIdx, content, fontGen]);

  const busy = phase !== "idle" && phase !== "done";

  const scry = async (px?: number, py?: number) => {
    const s = scope.current;
    if (!s) return;
    const t = performance.now() / 1000;
    const x = px ?? W / 2 + (Math.random() - 0.5) * 160;
    const y = py ?? H / 2;
    ripples.current = addRipple(ripples.current, x, y, t);
    if (busy) return;
    const i = nextAd(idx.current, ads.length);
    idx.current = i;
    spot.current = adSpot(x, y);
    riseT0.current = t;
    outP.current = 0;
    inflight.current = true;
    setAdIdx(i);
    setTags(0);
    setPhase("rising");
    if (!(await wait(s, RISE * 1000 + 200))) return;
    setPhase("reading");
    for (let n = 1; n <= dna.layers.length; n++) {
      setTags(n);
      if (!(await wait(s, 550))) return;
    }
    setPhase("drafting");
    if (!(await wait(s, 1200))) return;
    setPhase("outpainting");
    anim(
      s,
      1400,
      (p) => {
        outP.current = p;
        paintOut(true);
      },
      finish,
    );
  };

  const touch = (e: MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (!r.width || !r.height) return;
    void scry(
      ((e.clientX - r.left) / r.width) * W,
      ((e.clientY - r.top) / r.height) * H,
    );
  };

  const ad = adIdx >= 0 ? ads[adIdx] : undefined;
  const brand = ad?.brand ?? "";
  const platform = ad ? (platforms[ad.platform] ?? "") : "";
  const say = !ad
    ? status.idle
    : {
        idle: status.idle,
        rising: fill(status.rising, { brand, platform }),
        reading: status.reading,
        drafting: status.drafting,
        outpainting: status.outpainting,
        done: fill(status.done, { brand }),
      }[phase];
  const cards =
    phase === "outpainting" || phase === "done" || phase === "drafting";
  const outpainted = phase === "outpainting" || phase === "done";
  const n = (v: number) => formatCount(v, locale);

  return (
    <div className={css.root}>
      <h2 className="h3">{content.heading}</h2>
      <p>{content.text}</p>
      <div className="lab">
        <p className={css.counter}>
          {fill(content.counter, {
            rivals: n(content.rivals),
            ads: n(content.adsCollected),
            scans: n(content.scans),
          })}
        </p>
        <canvas
          ref={pool}
          className={css.pool}
          width={W}
          height={H}
          role="img"
          aria-label={
            ad
              ? fill(content.adLabel, {
                  brand,
                  platform,
                  headline: ad.headline,
                  cta: ad.cta,
                })
              : content.poolLabel
          }
          onClick={touch}
        />
        <div className={css.bar}>
          <button
            type="button"
            className="btn main"
            disabled={busy}
            onClick={() => void scry()}
          >
            {ad ? content.again : content.scry}
          </button>
          <p className={css.status} role="status" aria-live="polite">
            {say}
          </p>
        </div>
        <div className={css.read}>
          <section>
            <h3 className={css.sub}>{dna.heading}</h3>
            <ol className={css.dna}>
              {dna.layers.map((layer, i) => {
                const value = ad && i < tags ? ad.dna[i] : undefined;
                return (
                  <li key={layer} data-on={value ? "" : undefined}>
                    <small>{layer}</small>
                    {value ? <b key={`${adIdx}-${i}`}>{value}</b> : <i />}
                  </li>
                );
              })}
            </ol>
          </section>
          <figure className={css.frame}>
            <h3 className={css.sub}>{outpaint.heading}</h3>
            <canvas
              ref={out}
              width={OUT_W}
              height={OUT_H}
              role="img"
              aria-label={
                ad && outpainted
                  ? fill(outpaint.label, { brand })
                  : outpaint.heading
              }
            />
            <figcaption>{outpaint.ratio}</figcaption>
          </figure>
        </div>
        {ad && cards ? (
          <>
            <h3 className={css.sub}>{content.strategiesHeading}</h3>
            <ol className={css.cards}>
              {ad.strategies.map((st, i) => (
                <li
                  key={`${adIdx}-${st.name}`}
                  style={{ "--i": i } as CSSProperties}
                >
                  <b>{st.name}</b>
                  <span>{st.line}</span>
                </li>
              ))}
            </ol>
          </>
        ) : null}
        {seen > 0 ? (
          <p className={css.counter}>{fill(content.seen, { n: n(seen) })}</p>
        ) : null}
        <p className="note">{content.note}</p>
      </div>
    </div>
  );
}
