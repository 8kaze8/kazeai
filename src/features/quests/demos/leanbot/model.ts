/**
 * LeanBot's two timers (quests2.js `V.leanbot.mount`): the "Before" side
 * counts down from twelve hours, the LeanBot side from three seconds, both
 * at true speed.
 */
import { fill } from "@/content/fill";
import type { DemoContent } from "@/content/demo";
import { formatDecimal } from "@/lib/format";

type Timer = DemoContent<"leanbot">["timer"];

/** Seconds → `HH:MM:SS` (never negative). */
export function hms(total: number): string {
  const r = Math.max(0, Math.floor(total));
  return [(r / 3600) | 0, ((r % 3600) / 60) | 0, r % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}

export interface TimerView {
  left: string;
  right: string;
  answered: boolean;
}

/** What both timers say before any question was asked. */
export function initialTimers(t: Timer, locale = "en"): TimerView {
  return {
    left: hms(t.beforeSeconds),
    right: fill(t.seconds, { s: formatDecimal(t.afterSeconds, locale) }),
    answered: false,
  };
}

/** What both timers say `s` seconds after the question. */
export function timersAt(t: Timer, s: number, locale = "en"): TimerView {
  const answered = s >= t.afterSeconds;
  return {
    left: fill(t.left, { time: hms(t.beforeSeconds - Math.floor(s)) }),
    right: answered
      ? t.done
      : fill(t.seconds, { s: formatDecimal(t.afterSeconds - s, locale) }),
    answered,
  };
}
