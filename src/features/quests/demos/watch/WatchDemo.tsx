"use client";
/**
 * The Watchtower (quests2.js `V.watch`, P-QW-02/03): the triage agent
 * sorts a night of incidents into jobs, and the dashboard race runs both
 * load times at true speed (content.js `mountRace`).
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { DemoContent } from "@/content/demo";
import type { DemoProps } from "../registry";
import { anim, ctxOf, useDemoScope } from "../shared";
import { COLORS, dotAt, H, jobCenter, scatter, W, type Dot } from "./model";

type Content = DemoContent<"watch">;

const FONT = '30px "Jersey 10",monospace';

export function WatchDemo({ demo }: DemoProps) {
  if (demo.demoKey !== "watch") return null;
  return <Watch content={demo.content} />;
}

function Watch({ content }: { content: Content }) {
  const { triage, race } = content;
  const cv = useRef<HTMLCanvasElement>(null);
  const dots = useRef<Dot[]>([]);
  /** Progress of the last frame drawn (a hidden tab repaints it). */
  const shown = useRef(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [say, setSay] = useState(triage.idle);
  const scope = useDemoScope(() => setBusy(false));

  const paint = (p: number) => {
    const x = ctxOf(cv.current);
    if (!x) return;
    shown.current = p;
    x.clearRect(0, 0, W, H);
    for (const q of dots.current) {
      const at = dotAt(q, p);
      x.fillStyle = at.on ? (COLORS[q.j % 6] ?? COLORS[0]) : "#ff7566";
      x.fillRect(at.x - 4, at.y - 4, 8, 8);
    }
    if (p < 1) return;
    x.font = FONT;
    x.textAlign = "center";
    for (let j = 0; j < triage.jobs; j++) {
      const [X, y] = jobCenter(j);
      x.fillStyle = "#081212";
      x.fillRect(X - 20, y - 18, 40, 36);
      x.fillStyle = COLORS[j % 6] ?? COLORS[0];
      x.fillText(String(j + 1), X, y + 10);
    }
  };

  useEffect(() => {
    if (dots.current.length !== triage.incidents) {
      dots.current = scatter(triage.incidents, triage.jobs);
      shown.current = 0;
    }
    paint(shown.current);
    if (!document.fonts) return;
    let live = true;
    void document.fonts
      .load(FONT, "0123456789")
      .then(() => {
        if (live && shown.current >= 1) paint(1);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
    // the night survives a hidden tab; new counts mean a new night
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triage.incidents, triage.jobs]);

  const send = () => {
    if (done) {
      dots.current = scatter(triage.incidents, triage.jobs);
      setDone(false);
      paint(0);
      setSay(triage.again);
      return;
    }
    const s = scope.current;
    if (!s || busy) return;
    setBusy(true);
    setSay(triage.working);
    anim(s, 2200, paint, () => {
      setBusy(false);
      setDone(true);
      setSay(triage.done);
    });
  };

  /* the race restarts both bars at true speed */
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
      <h2 className="h3">{triage.heading}</h2>
      <p>{triage.text}</p>
      <div className="lab">
        <canvas
          ref={cv}
          className="curve"
          width={W}
          height={H}
          role="img"
          aria-label={triage.canvasLabel}
        />
        <p className="console" role="status" style={{ minHeight: 48 }}>
          {say}
        </p>
        <div className="row" style={{ marginTop: 8 }}>
          <button
            type="button"
            className="btn main"
            disabled={busy}
            onClick={send}
          >
            {done ? triage.another : triage.send}
          </button>
        </div>
        <p className="note">{triage.note}</p>
      </div>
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
