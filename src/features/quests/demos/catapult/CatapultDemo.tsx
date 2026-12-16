"use client";
/**
 * The Catapult: a toy launch goes Plan → seven gates → Verify → Open →
 * Link, and the catapult throws its ads onto the chosen platform. The
 * "break it" switches show where the real system stops (or repairs).
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { DemoContent } from "@/content/demo";
import { fill } from "@/content/fill";
import type { DemoProps } from "../registry";
import { anim, ctxOf, useDemoScope, wait } from "../shared";
import css from "./catapult.module.css";
import {
  armAt,
  GROUND,
  H,
  launched,
  launchSteps,
  makeCode,
  MISSING_AD,
  NO_FAULTS,
  PAD_W,
  PADS,
  PIVOT,
  TILE,
  tileAt,
  tip,
  unverifiedAd,
  view,
  W,
  type Faults,
  type Step,
} from "./model";

type Content = DemoContent<"catapult">;
type Pt = { x: number; y: number };

const FONT = '24px "Jersey 10",monospace';
const COLORS = ["#25f4f4", "#ffc061", "#bda0ff", "#7ee6a1", "#ff9ec4"];
const color = (i: number) => COLORS[i % COLORS.length] ?? "#25f4f4";
const FAULTS = ["expired", "missing", "unverified"] as const;

export function CatapultDemo({ demo }: DemoProps) {
  if (demo.demoKey !== "catapult") return null;
  return <Catapult content={demo.content} />;
}

/** A chunky pixel line from `a` to `b`. */
function px(x: CanvasRenderingContext2D, a: Pt, b: Pt) {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4));
  for (let i = 0; i <= n; i++) {
    const X = Math.round((a.x + ((b.x - a.x) * i) / n) / 4) * 4;
    const Y = Math.round((a.y + ((b.y - a.y) * i) / n) / 4) * 4;
    x.fillRect(X - 3, Y - 3, 6, 6);
  }
}

/** One frame: pads, the catapult at progress `p`, and every ad tile. */
function draw(
  x: CanvasRenderingContext2D,
  p: number,
  to: 0 | 1,
  names: readonly string[],
  ads: number,
) {
  x.clearRect(0, 0, W, H);
  x.fillStyle = "#2f5a57";
  x.fillRect(0, GROUND, W, 4);
  x.font = FONT;
  x.textAlign = "center";
  PADS.forEach((left, i) => {
    const on = i === to;
    x.fillStyle = on ? "#25f4f4" : "#2f5a57";
    x.fillRect(left, GROUND - 4, PAD_W, 4);
    x.fillRect(left, GROUND - 56, 4, 56);
    x.fillRect(left + PAD_W - 4, GROUND - 56, 4, 56);
    x.fillStyle = on ? "#e8f6f3" : "#a3c4bf";
    x.fillText(names[i] ?? "", left + PAD_W / 2, GROUND - 66);
  });
  /* the frame: beam, wheels, A-frame */
  x.fillStyle = "#a3c4bf";
  x.fillRect(PIVOT.x - 52, GROUND - 16, 104, 8);
  px(x, { x: PIVOT.x - 20, y: GROUND - 14 }, PIVOT);
  px(x, { x: PIVOT.x + 20, y: GROUND - 14 }, PIVOT);
  x.fillStyle = "#2f5a57";
  x.fillRect(PIVOT.x - 46, GROUND - 10, 12, 12);
  x.fillRect(PIVOT.x + 34, GROUND - 10, 12, 12);
  /* the arm and its bucket */
  const end = tip(armAt(p, ads));
  x.fillStyle = "#ffc061";
  px(x, PIVOT, end);
  x.fillRect(end.x - 8, end.y - 8, 16, 16);
  /* the ads: piled behind the catapult, in the air, on the pad */
  for (let i = 0; i < ads; i++) {
    const t = tileAt(i, ads, p, to);
    x.fillStyle = color(i);
    if (t.at === "wait") {
      const X = 12 + (i % 2) * (TILE + 4);
      const Y = GROUND - TILE - 4 - Math.floor(i / 2) * (TILE + 4);
      x.fillRect(X, Y, TILE, TILE);
    } else {
      x.fillRect(Math.round(t.x), Math.round(t.y), TILE, TILE);
    }
  }
}

function Catapult({ content }: { content: Content }) {
  const { plan, gates: g, say: sayText } = content;
  const ads = plan.ads.length;
  const cv = useRef<HTMLCanvasElement>(null);
  /** Progress of the last frame drawn (a hidden tab repaints it). */
  const shown = useRef(0);
  const [pad, setPad] = useState<0 | 1>(0);
  const [faults, setFaults] = useState<Faults>(NO_FAULTS);
  const [code, setCode] = useState<string | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [done, setDone] = useState(0);
  const [running, setRunning] = useState(false);
  const [ended, setEnded] = useState(false);
  const [say, setSay] = useState(sayText.idle);

  const paint = (p: number) => {
    const x = ctxOf(cv.current);
    if (!x) return;
    shown.current = p;
    draw(x, p, pad, plan.platforms, ads);
  };

  const reset = () => {
    setCode(null);
    setSteps([]);
    setDone(0);
    setRunning(false);
    setEnded(false);
    setSay(sayText.idle);
    paint(0);
  };
  /* a tab hidden mid-launch comes back to a fresh plan */
  const scope = useDemoScope(() => {
    if (running) reset();
  });

  useEffect(() => {
    paint(shown.current);
    if (!document.fonts) return;
    let live = true;
    void document.fonts
      .load(FONT, plan.platforms.join(""))
      .then(() => {
        if (live) paint(shown.current);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
    // repaint when the pad or the copy changes; a hidden tab keeps the frame
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pad, plan.platforms, ads]);

  const tell = (s: Step) => {
    if (s.kind === "gate") {
      return s.ok
        ? fill(sayText.gate, { n: s.n })
        : fill(sayText.expired, { n: s.n, gate: g.code.name });
    }
    if (s.kind === "verify") {
      if (!s.made) return sayText.verified;
      const ad = plan.ads[MISSING_AD] ?? "";
      return fill(sayText.made, { ad, size: plan.tall });
    }
    if (s.kind === "open") return sayText.opened;
    if (!s.ok) {
      const ad = plan.ads[unverifiedAd(ads)] ?? "";
      return fill(sayText.unverified, { ad });
    }
    return fill(sayText.launched, { n: ads, platform: plan.platforms[pad] });
  };

  const approve = () => {
    setCode(makeCode(Math.random));
    setSay(sayText.approved);
  };

  const launch = async () => {
    const s = scope.current;
    if (!s || code === null || running) return;
    const all = launchSteps(g.total, g.code.at, faults);
    setSteps(all);
    setDone(0);
    setRunning(true);
    /* the code is one-time: whatever happens, it is spent */
    const finish = (st: Step) => {
      setSay(tell(st));
      setRunning(false);
      setEnded(true);
      setCode(null);
    };
    for (const [i, st] of all.entries()) {
      if (!(await wait(s, st.kind === "gate" ? 280 : 650))) return;
      setDone(i + 1);
      if (i < all.length - 1) setSay(tell(st));
      else if (launched(all)) anim(s, 2400, paint, () => finish(st));
      else finish(st);
    }
  };

  const v = view(steps, done, g.total, code !== null || ended, running);
  const last = steps.at(-1);
  const linkStopped = ended && last?.kind === "link" && !last.ok;
  const made = steps.slice(0, done).some((s) => s.kind === "verify" && s.made);
  const named = [g.permission, g.signature, g.code].sort((a, b) => a.at - b.at);
  const locked = running || ended;

  return (
    <>
      <h2 className="h3">{content.heading}</h2>
      <p>{content.intro}</p>
      <div className="lab">
        <div className={css.plan}>
          <div>
            <h3>{plan.heading}</h3>
            <div className={css.plat}>
              <span>{plan.platformLabel}</span>
              <div className="seg">
                {plan.platforms.map((name, i) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={pad === i}
                    disabled={locked}
                    onClick={() => setPad(i === 0 ? 0 : 1)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
            <p className={css.lines}>
              {plan.campaign}
              <br />
              {plan.adset}
              <br />
              {plan.budget}
            </p>
            <ul className={css.ads}>
              {plan.ads.map((ad, i) => {
                const gone = faults.missing && i === MISSING_AD;
                const bad = linkStopped && i === unverifiedAd(ads);
                const tall = gone ? (made ? css.made : css.missing) : "";
                return (
                  <li
                    key={ad}
                    className={bad ? css.bad : undefined}
                    style={{ "--c": color(i) } as CSSProperties}
                  >
                    <i className={css.sw} aria-hidden="true" />
                    <span className={css.nm}>{ad}</span>
                    <span className={css.size}>{plan.square}</span>
                    <span className={`${css.size} ${tall}`}>{plan.tall}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className={`${css.code} ${code === null ? "" : css.on}`}>
            <span>{content.code.label}</span>
            <output>{code}</output>
            <small>{content.code.hint}</small>
          </div>
        </div>

        <ol className={css.board}>
          {content.stages.map((st, i) => (
            <li key={st.name} data-m={v.stages[i]}>
              <h3>{st.name}</h3>
              <p>{st.hint}</p>
              {i === 1 ? (
                <>
                  <ol className={css.gates} aria-hidden="true">
                    {v.gates.map((m, n) => (
                      <li key={n} data-m={m}>
                        {n + 1}
                      </li>
                    ))}
                  </ol>
                  <p className={css.legend}>
                    {named.map((x) => (
                      <span key={x.at}>
                        <b>{x.at}</b>
                        {x.name}
                      </span>
                    ))}
                  </p>
                </>
              ) : null}
            </li>
          ))}
        </ol>

        <canvas
          ref={cv}
          className={css.canvas}
          width={W}
          height={H}
          role="img"
          aria-label={content.canvasLabel}
        />
        <p className={`console ${css.say}`} role="status" aria-live="polite">
          {say}
        </p>
        <div className="row" style={{ marginTop: 8 }}>
          {ended ? (
            <button type="button" className="btn main" onClick={reset}>
              {content.buttons.again}
            </button>
          ) : (
            <>
              <button
                type="button"
                className={code === null ? "btn main" : "btn"}
                disabled={code !== null}
                onClick={approve}
              >
                {content.buttons.approve}
              </button>
              <button
                type="button"
                className={code === null ? "btn" : "btn main"}
                disabled={code === null || running}
                onClick={() => void launch()}
              >
                {content.buttons.launch}
              </button>
            </>
          )}
        </div>

        <fieldset className={css.breaks}>
          <legend>{content.breaks.heading}</legend>
          <div className="opt">
            {FAULTS.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={faults[f]}
                disabled={running}
                onClick={() => setFaults((o) => ({ ...o, [f]: !o[f] }))}
              >
                {content.breaks[f]}
              </button>
            ))}
          </div>
        </fieldset>
        <p className="note">{content.note}</p>
      </div>
    </>
  );
}
