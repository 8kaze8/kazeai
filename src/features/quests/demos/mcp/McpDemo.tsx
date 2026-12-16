"use client";
/**
 * The Summoning Circle (quests2.js `V.mcp`, P-QM-02…06): five MCP servers
 * around a chat. Call one, or make a whole ad with all five while the
 * Mordor bar walks one fifth per server.
 */
import { useRef, useState, type KeyboardEvent } from "react";
import { fill } from "@/content/fill";
import type { DemoContent } from "@/content/demo";
import { reducedMotion } from "@/engine/signals";
import { MordorBar, type MordorHandle } from "@/features/mordor/ui/MordorBar";
import type { DemoProps } from "../registry";
import { useDemoScope, wait } from "../shared";
import { linkPath, serverPoint, starPath, wholeSteps } from "./model";

type Content = DemoContent<"mcp">;

export function McpDemo({ demo }: DemoProps) {
  if (demo.demoKey !== "mcp") return null;
  return <Mcp content={demo.content} />;
}

const NONE = [0, 0, 0, 0, 0];

function Mcp({ content }: { content: Content }) {
  const { servers, console: say } = content;
  const busy = useRef(false);
  const road = useRef<MordorHandle | null>(null);
  const rings = useRef<Array<SVGCircleElement | null>>([]);
  const [con, setCon] = useState(say.idle);
  const [links, setLinks] = useState<number[]>(NONE);
  const [hot, setHot] = useState<boolean[]>(NONE.map(() => false));
  // a call cut short by the tab being hidden leaves no amber node behind
  const scope = useDemoScope(() => {
    if (!busy.current) return;
    busy.current = false;
    setHot(NONE.map(() => false));
  });

  const set = <T,>(a: T[], i: number, v: T) =>
    a.map((x, j) => (j === i ? v : x));

  /** `call(i)`: light the link, pulse the node, print the spell. */
  const call = async (i: number): Promise<boolean> => {
    const s = scope.current;
    const srv = servers[i];
    if (!s || !srv) return false;
    setLinks((l) => set(l, i, 1));
    setHot((h) => set(h, i, true));
    const ring = rings.current[i];
    if (ring && !reducedMotion.get())
      ring.animate([{ r: "44px" }, { r: "50px" }, { r: "44px" }], {
        duration: 280,
      });
    setCon(
      (c) => `${c}\n${fill(say.line, { name: srv.name, spell: srv.spell })}`,
    );
    const ok = await wait(s, 620);
    if (!ok) return false;
    setLinks((l) => set(l, i, 0.25));
    setHot((h) => set(h, i, false));
    return true;
  };

  const one = async (i: number) => {
    const srv = servers[i];
    if (busy.current || !srv) return;
    busy.current = true;
    setCon(fill(say.ask, { role: srv.role }));
    if (await call(i)) {
      setCon((c) => `${c}\n${say.done}`);
      busy.current = false;
    }
  };

  const whole = async () => {
    if (busy.current) return;
    busy.current = true;
    setCon(say.wholeAsk);
    road.current?.reset();
    for (const step of wholeSteps(content.wholeOrder)) {
      road.current?.set(step.progress);
      if (!(await call(step.server))) return;
    }
    setCon((c) => `${c}\n${say.wholeDone}`);
    busy.current = false;
  };

  const onKey = (e: KeyboardEvent, i: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      void one(i);
    }
  };

  return (
    <>
      <h2 className="h3">{content.heading}</h2>
      <p className="meta">{content.note}</p>
      <div className="lab">
        <svg className="circle" viewBox="0 0 400 400">
          <g fill="none" stroke="var(--line)" strokeWidth="3">
            <circle cx="200" cy="200" r="142" />
            <circle cx="200" cy="200" r="186" strokeDasharray="6 10" />
            <path d={starPath()} />
          </g>
          <g data-links="" stroke="var(--amber)" strokeWidth="5">
            {servers.map((s, i) => (
              <path key={s.name} d={linkPath(i)} opacity={links[i] ?? 0} />
            ))}
          </g>
          <circle
            cx="200"
            cy="200"
            r="46"
            fill="var(--deep)"
            stroke="var(--cyan)"
            strokeWidth="4"
          />
          <text
            x="200"
            y="210"
            textAnchor="middle"
            fontFamily="'Jersey 10'"
            fontSize="32"
            fill="var(--cyan)"
          >
            {content.center}
          </text>
          {servers.map((s, i) => {
            const [x, y] = serverPoint(i);
            return (
              <g
                key={s.name}
                role="button"
                tabIndex={0}
                data-srv={i}
                aria-label={fill(content.callLabel, { name: s.name })}
                onClick={() => void one(i)}
                onKeyDown={(e) => onKey(e, i)}
              >
                <circle
                  ref={(el) => {
                    rings.current[i] = el;
                  }}
                  cx={x}
                  cy={y}
                  r="44"
                  fill="var(--surface)"
                  stroke={
                    hot[i]
                      ? "var(--amber)"
                      : (links[i] ?? 0) > 0
                        ? "var(--cyan)"
                        : "var(--line)"
                  }
                  strokeWidth="4"
                />
                <text
                  x={x}
                  y={y + 7}
                  textAnchor="middle"
                  fontFamily="'Jersey 10'"
                  fontSize="22"
                  fill="var(--ink)"
                >
                  {s.name}
                </text>
              </g>
            );
          })}
        </svg>
        <MordorBar ref={road} camps={5} pct={false} name={content.roadName} />
        <p className="console" role="status">
          {con}
        </p>
        <div className="row" style={{ marginTop: 8 }}>
          <button
            type="button"
            className="btn main"
            onClick={() => void whole()}
          >
            {content.whole}
          </button>
        </div>
      </div>
    </>
  );
}
