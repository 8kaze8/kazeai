"use client";
/**
 * Alba's tour, the always-mounted part (tiny): when to offer it, the
 * restart (Strip button, terminal `tour`, both through the bus), the tour's
 * state, the screen-reader announcements and where focus goes back to. The
 * coach itself is loaded on the first offer or restart.
 *
 * The offer comes once, only to a visitor who arrived on a floor (never on
 * a deep link into a window), after saved progress is back, and only after
 * 5 s without any input (idle-triggered offers beat fixed timers), with no
 * window open and the boot walk gone. A no is remembered for good.
 */
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { fill } from "@/content/fill";
import { trackPlay } from "@/features/analytics/model/client";
import { useGame } from "@/features/loot/model/game";
import { useBusEvent } from "@/features/os/ui/hooks";
import {
  offerTour,
  progressOf,
  startTour,
  stopOf,
  tourStep,
  type TourAction,
  type TourCopy,
  type TourState,
  type TourStep,
} from "../model/tour";

const TourCoach = dynamic(
  () => import("./TourCoach").then((m) => m.TourCoach),
  { ssr: false },
);

/**
 * The offer comes this long after arriving on a floor, whatever the visitor
 * is doing (Kaze: waiting for "idle" made it come far too late). It still
 * waits while a window is open or the boot walk is on.
 */
export const OFFER_MS = 5000;
const RETRY_MS = 1000;

export interface TourHostProps {
  copy: TourCopy;
  /** The first URL of this visit was a floor (not a window deep link). */
  arrived: boolean;
  /** Saved progress is back (the shell's `ready`). */
  ready: Promise<void>;
  windowOpen: () => boolean;
  /** Alba's short puff at each stop ("mrrp"). */
  puff: string;
}

export function TourHost({
  copy,
  arrived,
  ready,
  windowOpen,
  puff,
}: TourHostProps) {
  const status = useGame((s) => s.tour);
  const [hydrated, setHydrated] = useState(false);
  /** `key` changes on every transition (the coach acts once per key). */
  const [tour, setTour] = useState<{ state: TourState; key: number } | null>(
    null,
  );
  const [said, setSaid] = useState("");
  const keyRef = useRef(0);
  const returnTo = useRef<Element | null>(null);
  const sizes = { main: copy.stops.length, bonus: copy.bonus.stops.length };

  useEffect(() => {
    let live = true;
    void ready.then(() => {
      if (live) setHydrated(true);
    });
    return () => {
      live = false;
    };
  }, [ready]);

  const announce = (s: TourState | null) => {
    if (!s) return setSaid("");
    const p = progressOf(s, sizes);
    const stop = stopOf(s, copy);
    if (p && stop) setSaid(`${fill(copy.step, p)}: ${stop.title}`);
    else if (s.phase === "offer") setSaid(copy.offer.text);
    else if (s.phase === "bonusOffer") setSaid(copy.bonus.offer);
    else setSaid(copy.done);
  };

  const apply = (step: TourStep) => {
    if (step.save) useGame.getState().setTour(step.save);
    announce(step.state);
    if (step.state) {
      keyRef.current += 1;
      setTour({ state: step.state, key: keyRef.current });
      return;
    }
    setTour(null);
    // Focus goes back where it was when the tour began (or into the window
    // the tour left open), unless the visitor already moved it elsewhere.
    // After the coach is gone: while it is mounted it keeps focus home.
    const was = returnTo.current as HTMLElement | null;
    returnTo.current = null;
    setTimeout(() => {
      const now = document.activeElement;
      if (now && now !== document.body && !now.closest(".tour")) return;
      const usable = (el: HTMLElement | null | undefined) =>
        !!el && el.isConnected && el.getClientRects().length > 0;
      const pane = [
        ...document.querySelectorAll<HTMLElement>(".win .pane"),
      ].find(usable);
      (usable(was) ? was : pane)?.focus({ preventScroll: true });
    }, 0);
  };

  const begin = (step: TourStep) => {
    const a = document.activeElement;
    if (!tour && a && a !== document.body && !a.closest(".tour"))
      returnTo.current = a;
    apply(step);
  };

  /* the first-visit offer */
  const offering = arrived && hydrated && !tour && status === "new";
  useEffect(() => {
    if (!offering) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const fire = () => {
      if (
        document.hidden ||
        windowOpen() ||
        document.querySelector(".md-boot")
      ) {
        timer = setTimeout(fire, RETRY_MS);
        return;
      }
      if (useGame.getState().tour !== "new") return;
      begin(offerTour());
    };
    timer = setTimeout(fire, OFFER_MS);
    return () => clearTimeout(timer);
    // `begin` is a fresh closure each render; the offer only cares about
    // `offering` (and the probe, which is stable).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offering, windowOpen]);

  /* restart: works whatever was answered before */
  useBusEvent("tour", () => begin(startTour()));

  const act = (a: TourAction) => {
    if (!tour) return;
    const step = tourStep(tour.state, a, sizes);
    // the offer was taken (a restart is counted from the bus)
    if (tour.state.phase === "offer" && step.state) trackPlay("tour");
    apply(step);
  };

  return (
    <>
      <p className="tour-live" aria-live="polite">
        {said}
      </p>
      {tour ? (
        <TourCoach
          copy={copy}
          state={tour.state}
          stepKey={tour.key}
          puff={puff}
          onAction={act}
        />
      ) : null}
    </>
  );
}
