"use client";
/**
 * The leave request: send it from Slack, then be the manager and HR while
 * a token rides the wires of a six-node sketch of the real flow. A clock
 * runs beside the real median.
 */
import { useRef, useState } from "react";
import type { DemoContent } from "@/content/demo";
import { fill } from "@/content/fill";
import { formatPercent } from "@/lib/format";
import { anim, useDemoScope } from "../shared";
import s from "./guild.module.css";
import {
  LEAVE0,
  NODES,
  NODE_H,
  NODE_W,
  VIEW_H,
  VIEW_W,
  WIRES,
  hms,
  legs,
  moving,
  nodeState,
  num,
  pointAt,
  settled,
  step,
  wirePath,
  type Leave as LeaveState,
  type LeaveEvent,
  type Phase,
} from "./model";

type Content = DemoContent<"guild">["leave"];

const TOKEN = 8;
const LEG_MS = 700;
const FAN_MS = 1100;

/** Which wire is lit (its far end has been reached). */
function litWire(l: LeaveState, i: number): boolean {
  if (i === 0) return nodeState(l, "manager") !== "idle";
  if (i === 1) return nodeState(l, "hr") !== "idle";
  return l.phase === "approved";
}

export function Leave({ c, locale }: { c: Content; locale: string }) {
  const [leave, setLeaveState] = useState<LeaveState>(LEAVE0);
  const [elapsed, setElapsed] = useState(0);
  const cur = useRef<LeaveState>(LEAVE0);
  const t0 = useRef(0);
  const clockOff = useRef<(() => void) | null>(null);
  const tokens = useRef<Array<SVGRectElement | null>>([]);
  const primary = useRef<HTMLButtonElement>(null);

  const set = (l: LeaveState) => {
    cur.current = l;
    setLeaveState(l);
  };
  const stopClock = () => {
    clockOff.current?.();
    clockOff.current = null;
    if (t0.current) setElapsed((performance.now() - t0.current) / 1000);
  };
  const hideTokens = () =>
    tokens.current.forEach((t) => t?.setAttribute("visibility", "hidden"));

  const arrive = () => {
    const next = step(cur.current, "arrive");
    set(next);
    if (settled(next.phase)) stopClock();
  };

  // a hidden tab cuts the ride short: land the token where it was going
  const scope = useDemoScope(() => {
    clockOff.current = null;
    hideTokens();
    if (moving(cur.current.phase)) arrive();
  });

  const ride = (phase: Phase) => {
    const sc = scope.current;
    const wires = legs(phase);
    if (!sc) return arrive();
    wires.forEach((_, i) =>
      tokens.current[i]?.setAttribute("visibility", "visible"),
    );
    anim(
      sc,
      wires.length > 1 ? FAN_MS : LEG_MS,
      (p) =>
        wires.forEach((w, i) => {
          const [x, y] = pointAt(w, p);
          tokens.current[i]?.setAttribute("x", String(x - TOKEN / 2));
          tokens.current[i]?.setAttribute("y", String(y - TOKEN / 2));
        }),
      () => {
        hideTokens();
        arrive();
      },
    );
  };

  const fire = (e: LeaveEvent) => {
    const sc = scope.current;
    if (!sc || moving(cur.current.phase)) return;
    if (e === "send") t0.current = performance.now();
    if (e === "reset") t0.current = 0;
    if (e === "send" || e === "reset") setElapsed(0);
    // (re)start the clock; it stops with the scope when the tab is hidden
    if (t0.current && !clockOff.current)
      clockOff.current = sc.interval(
        () => setElapsed((performance.now() - t0.current) / 1000),
        250,
      );
    const next = step(cur.current, e);
    set(next);
    if (moving(next.phase)) ride(next.phase);
    if (settled(next.phase)) {
      stopClock();
      primary.current?.focus();
    }
  };

  const { phase } = leave;
  const time = hms(elapsed);
  const status =
    phase === "approved"
      ? fill(c.status.approved, { time })
      : phase === "declined"
        ? fill(
            leave.declinedBy === "hr"
              ? c.status.declinedHr
              : c.status.declinedManager,
            { time },
          )
        : c.status[phase];
  const deciding = phase === "manager" || phase === "hr";
  const role =
    phase === "toManager" || phase === "manager"
      ? c.asManager
      : phase === "toHr" || phase === "hr"
        ? c.asHr
        : null;
  const primaryLabel =
    phase === "idle" ? c.send : settled(phase) ? c.again : c.approve;
  const primaryEvent: LeaveEvent =
    phase === "idle" ? "send" : settled(phase) ? "reset" : "approve";
  const busy = moving(phase);

  return (
    <>
      <h2 className="h3">{c.heading}</h2>
      <div className="lab">
        <p>{c.text}</p>
        <svg
          className={s.graph}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          role="img"
          aria-label={c.graphLabel}
        >
          {WIRES.map((w, i) => (
            <path
              key={wirePath(w)}
              d={wirePath(w)}
              className={`${s.wire} ${litWire(leave, i) ? s.lit : ""}`}
            />
          ))}
          {NODES.map((n) => (
            <g
              key={n.key}
              className={`${s.node} ${s[nodeState(leave, n.key)] ?? ""}`}
            >
              <rect x={n.x} y={n.y} width={NODE_W} height={NODE_H} />
              <text x={n.x + NODE_W / 2} y={n.y + NODE_H / 2}>
                {c.nodes[n.key]}
              </text>
            </g>
          ))}
          {[0, 1, 2].map((i) => (
            <rect
              key={i}
              ref={(el) => {
                tokens.current[i] = el;
              }}
              className={s.token}
              width={TOKEN}
              height={TOKEN}
              visibility="hidden"
            />
          ))}
        </svg>
        <p className={s.caption}>
          {fill(c.graphCaption, { n: num(c.nodeCount, locale) })}
        </p>
        {phase !== "idle" ? <p className={s.bubble}>{c.request}</p> : null}
        <div className={s.controls}>
          {role ? <span className={s.role}>{role}</span> : null}
          <button
            ref={primary}
            type="button"
            className="btn main"
            aria-disabled={busy || undefined}
            onClick={() => fire(primaryEvent)}
          >
            {primaryLabel}
          </button>
          {role ? (
            <button
              type="button"
              className="btn"
              aria-disabled={!deciding || undefined}
              onClick={() => fire("decline")}
            >
              {c.decline}
            </button>
          ) : null}
        </div>
        <div className={s.clock}>
          <div>{fill(c.yourTime, { time })}</div>
          <div>{fill(c.realMedian, { time: hms(c.medianMinutes * 60) })}</div>
        </div>
        <p className={s.status} role="status">
          {status}
        </p>
        <p className={s.caption}>
          {fill(c.realStats, {
            requests: num(c.requests, locale),
            approved: formatPercent(c.approvedPct, locale),
            within: formatPercent(c.within24Pct, locale),
          })}
        </p>
        <p className="note">{c.note}</p>
      </div>
    </>
  );
}
