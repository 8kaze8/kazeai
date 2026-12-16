"use client";
/**
 * "Make one, step by step" (quests2.js `V.forge.mount`, pipeline part):
 * six stages, a Mordor road, a toy ad built on a canvas step by step, and a
 * plug you can pull. Durable workflows resume from their last checkpoint.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { fill } from "@/content/fill";
import type { DemoContent } from "@/content/demo";
import {
  AD_FONT,
  EMPTY,
  adPlan,
  adSpec,
  adTags,
  adTexts,
  drawAd,
  loadAdFont,
  type AdSpec,
  type AdSteps,
  type AdTag,
  type AdVocab,
} from "@/features/ad-forge/engine/ad";
import { MordorBar, type MordorHandle } from "@/features/mordor/ui/MordorBar";
import { bus } from "@/features/os/model/bus";
import { useLocale } from "@/i18n/link";
import { anim, ctxOf, useDemoScope } from "../shared";
import {
  AUTO_GAP_MS,
  KILL_RERUN_MS,
  KILL_WAKE_MS,
  STEP_MS,
  STEPS,
} from "./model";

type PipelineCopy = DemoContent<"forge">["pipeline"];

interface Machine {
  at: number;
  busy: boolean;
  auto: boolean;
  /** Pull-the-plug recovery: every control waits. */
  hold: boolean;
  tok: number;
  run: number;
  dead: number;
  sp: AdSpec;
  st: AdSteps;
  drawn: boolean;
  cancel: (() => void) | null;
  tags: { sp: AdSpec; list: AdTag[] } | null;
}

interface Ui {
  at: number;
  busy: boolean;
  hold: boolean;
  run: number;
  dead: number;
}

const S = 2;
const STAGE_STYLE = { "--step": `${STEP_MS}ms` } as CSSProperties;

export function Pipeline({ c, vocab }: { c: PipelineCopy; vocab: AdVocab }) {
  const locale = useLocale();
  const cvRef = useRef<HTMLCanvasElement>(null);
  const roadRef = useRef<MordorHandle | null>(null);
  const mRef = useRef<Machine | null>(null);
  const [ui, setUi] = useState<Ui>({
    at: 0,
    busy: false,
    hold: false,
    run: -1,
    dead: -1,
  });
  const [sel, setSel] = useState(0);
  const [log, setLog] = useState(c.log.ready);

  const mach = (): Machine =>
    (mRef.current ??= {
      at: 0,
      busy: false,
      auto: false,
      hold: false,
      tok: 0,
      run: -1,
      dead: -1,
      sp: adSpec({ pal: 1, layout: "loud" }),
      st: { ...EMPTY },
      drawn: false,
      cancel: null,
      tags: null,
    });

  const sync = () => {
    const m = mach();
    setUi({ at: m.at, busy: m.busy, hold: m.hold, run: m.run, dead: m.dead });
  };

  const scope = useDemoScope(() => {
    const m = mRef.current;
    if (!m) return;
    m.tok++;
    m.cancel = null;
    m.busy = false;
    m.auto = false;
    m.hold = false;
    m.run = -1;
    sync();
  });

  /* the road comes back where the pipeline is (a hidden tab drops it) */
  useEffect(() => {
    const m = mRef.current;
    if (m?.at) roadRef.current?.set(m.at / STEPS);
  }, []);

  const brief = (sp: AdSpec) => [
    c.canvas.briefTitle,
    fill(c.canvas.briefProduct, { product: vocab.products[sp.product].name }),
    fill(c.canvas.briefHook, { hook: vocab.hooks[sp.hook] }),
    c.canvas.briefTalent,
    c.canvas.briefMood,
  ];

  /* first draw once the font is in */
  useEffect(() => {
    let live = true;
    void loadAdFont([
      ...adTexts(vocab),
      ...Object.values(vocab.hooks),
      ...Object.values(vocab.layouts),
      ...Object.values(vocab.poses),
      ...Object.values(vocab.backdrops),
      ...vocab.palettes,
      c.canvas.briefTitle,
      c.canvas.briefProduct,
      c.canvas.briefHook,
      c.canvas.briefTalent,
      c.canvas.briefMood,
      c.canvas.noSignal,
      ...c.canvas.platforms,
    ]).then(() => {
      const m = mach();
      const cv = cvRef.current;
      if (!live || !cv || m.drawn) return;
      m.drawn = true;
      drawAd(cv, m.sp, "4:5", S, vocab, m.st);
    });
    return () => {
      live = false;
    };
    // the machine and the copy are stable for the demo's life
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vocab]);

  const tagsOf = (sp: AdSpec): AdTag[] => {
    const m = mach();
    if (m.tags?.sp === sp) return m.tags.list;
    const info = drawAd(document.createElement("canvas"), sp, "4:5", 1, vocab);
    const list = adTags(sp, info, vocab, locale);
    m.tags = { sp, list };
    return list;
  };

  /* what each step adds on top of the ad (`over`) */
  const over = (x: CanvasRenderingContext2D, p: number, i: number) => {
    const sp = mach().sp;
    const f = adPlan(sp, "4:5");
    x.setTransform(S, 0, 0, S, 0, 0);
    x.font = `11px ${AD_FONT}`;
    x.textBaseline = "alphabetic";
    if (i === 0) {
      x.fillStyle = "#25f4f4";
      const t = brief(sp);
      let n = Math.ceil(t.join("").length * p);
      t.forEach((l, k) => {
        x.fillText(l.slice(0, Math.max(0, n)), 12, 26 + k * 16);
        n -= l.length;
      });
    }
    if (i === 2) {
      x.strokeStyle = "#25f4f4";
      x.lineWidth = 1.5;
      x.setLineDash([4, 3]);
      x.strokeRect(6, 6, f.w - 12, f.h - 12);
      x.setLineDash([]);
      x.fillStyle = "#25f4f4";
      x.fillRect(0, f.h * p, f.w, 2);
    }
    if (i === 3) {
      tagsOf(sp)
        .slice(0, Math.ceil(p * 6))
        .forEach((t, k) => {
          const w = x.measureText(t.v).width + 8;
          x.fillStyle = "#0a1717";
          x.fillRect(f.w - w - 4, 10 + k * 17, w, 14);
          x.fillStyle = "#bda0ff";
          x.fillText(t.v, f.w - w, 20 + k * 17);
        });
    }
    if (i === 4) {
      c.canvas.platforms.forEach((l, k) => {
        if (p < (k + 1) / 3.2) return;
        x.fillStyle = "#0a1717";
        x.fillRect(8, 40 + k * 20, 52, 16);
        x.fillStyle = "#7ee6a1";
        x.fillText(`✓ ${l}`, 12, 51 + k * 20);
      });
    }
    if (i === 5) {
      x.fillStyle = "#0a1717e6";
      x.fillRect(8, f.h * 0.36, f.w - 16, 56);
      x.strokeStyle = "#ffc061";
      x.lineWidth = 2;
      x.beginPath();
      for (let k = 0; k <= 30 * p; k++) {
        const X = 14 + k * 3.5;
        const y =
          f.h * 0.36 +
          46 -
          Math.sin(Math.min(1.6, k / 11)) * 34 +
          Math.max(0, k - 18) * 1.3;
        if (k) x.lineTo(X, y);
        else x.moveTo(X, y);
      }
      x.stroke();
    }
    x.setTransform(1, 0, 0, 1, 0, 0);
  };

  const paint = (p: number, i: number) => {
    const m = mach();
    const cv = cvRef.current;
    if (!cv) return;
    if (i === 1) {
      const st = m.st;
      st.bg = Math.min(1, p * 3);
      st.prod = Math.max(0, Math.min(1, p * 3 - 0.7));
      st.cat = Math.max(0, Math.min(1, p * 3 - 1.2));
      st.copy = Math.max(0, Math.min(1, p * 2.4 - 1.3));
      st.cta = Math.max(0, Math.min(1, p * 4 - 3));
    }
    drawAd(cv, m.sp, "4:5", S, vocab, m.st);
    const x = ctxOf(cv);
    if (x) over(x, p, i);
  };

  const run = () => {
    const m = mach();
    const sc = scope.current;
    if (!sc) return;
    if (m.at >= STEPS) {
      m.at = 0;
      m.st = { ...EMPTY };
      m.sp = adSpec();
      m.dead = -1;
      roadRef.current?.reset();
      sync();
      setSel(0);
      setLog(c.log.newBrief);
      const cv = cvRef.current;
      if (cv) drawAd(cv, m.sp, "4:5", S, vocab, m.st);
      return;
    }
    m.busy = true;
    m.dead = -1;
    const me = ++m.tok;
    const i = m.at;
    m.run = i;
    sync();
    setSel(i);
    const stage = c.stages[i];
    setLog(
      fill(c.log.running, {
        n: i + 1,
        total: STEPS,
        stage: (stage?.name ?? "").toLocaleLowerCase(locale),
      }),
    );
    m.cancel = anim(
      sc,
      STEP_MS,
      (p) => {
        if (me !== m.tok) return;
        paint(p, i);
        roadRef.current?.set((i + p) / STEPS);
      },
      () => {
        if (me !== m.tok) return;
        m.cancel = null;
        m.at++;
        m.busy = false;
        m.run = -1;
        sync();
        setLog(fill(c.log.done, { result: stage?.result ?? "", n: m.at }));
        if (m.at === STEPS) {
          bus.emit("ship", {});
          m.auto = false;
        }
        if (m.auto)
          sc.timeout(() => {
            if (!m.busy && m.auto) run();
          }, AUTO_GAP_MS);
      },
    );
  };

  const kill = () => {
    const m = mach();
    const sc = scope.current;
    if (!sc || !m.busy || m.hold) return;
    m.tok++;
    m.cancel?.();
    m.cancel = null;
    m.hold = true;
    m.run = -1;
    m.dead = m.at;
    sync();
    roadRef.current?.down(true);
    const cv = cvRef.current;
    const x = ctxOf(cv);
    if (cv && x) {
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.fillStyle = "#0a1717d9";
      x.fillRect(0, 0, cv.width, cv.height);
      x.fillStyle = "#ff7566";
      x.font = `44px ${AD_FONT}`;
      x.textBaseline = "alphabetic";
      x.fillText(c.canvas.noSignal, 54, 170);
    }
    setLog(fill(c.log.killed, { n: m.at + 1 }));
    sc.timeout(() => {
      m.busy = false;
      roadRef.current?.down(false).set(m.at / STEPS);
      setLog(m.at ? fill(c.log.resumed, { n: m.at }) : c.log.resumedFresh);
      sc.timeout(() => {
        if (m.busy) return;
        m.hold = false;
        run();
      }, KILL_RERUN_MS);
    }, KILL_WAKE_MS);
  };

  const locked = ui.busy || ui.hold;
  const stageClass = (i: number) =>
    i === ui.dead ? "dead" : i === ui.run ? "run" : i < ui.at ? "ok" : "";

  return (
    <>
      <h2 className="h3">{c.heading}</h2>
      <div className="duo">
        <div>
          <ol className="pipe pipe-3">
            {c.stages.map((s, i) => (
              <li key={s.name}>
                <button
                  type="button"
                  aria-pressed={sel === i}
                  className={stageClass(i) || undefined}
                  style={STAGE_STYLE}
                  onClick={() => setSel(i)}
                >
                  <span className="n">{i + 1}</span>
                  <span className="nm">{s.name}</span>
                </button>
              </li>
            ))}
          </ol>
          <p className="pipe-say" aria-live="polite">
            {c.stages[sel]?.description}
          </p>
          <div className="pipe-md">
            <MordorBar
              ref={roadRef}
              camps={STEPS}
              pct={false}
              name={c.roadName}
            />
          </div>
          <p className="pipe-log" role="status">
            {log}
          </p>
          <div className="row" style={{ marginTop: 0 }}>
            <button
              type="button"
              className="btn main"
              disabled={locked}
              onClick={() => {
                mach().auto = false;
                run();
              }}
            >
              {ui.at < STEPS
                ? fill(c.controls.run, { n: ui.at + 1 })
                : c.controls.startOver}
            </button>
            <button
              type="button"
              className="btn"
              disabled={locked}
              hidden={ui.at >= 5}
              onClick={() => {
                mach().auto = true;
                run();
              }}
            >
              {c.controls.runRest}
            </button>
            <button
              type="button"
              className="btn bad"
              disabled={!ui.busy || ui.hold}
              onClick={kill}
            >
              {c.controls.pull}
            </button>
          </div>
        </div>
        <canvas
          ref={cvRef}
          width={270}
          height={338}
          role="img"
          aria-label={c.canvas.label}
        />
      </div>
    </>
  );
}
