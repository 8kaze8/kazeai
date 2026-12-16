/**
 * Run one show (ascii.js `KOS.playFx`): a session over the terminal (or,
 * for the B page's "wide" `sl` and `matrix`, over the whole desktop), a
 * character screen, the pointer as input, and frames from the app's single
 * scheduler. Under reduced motion the show is simulated for its `still`
 * seconds and drawn once; it then waits for a key like any other.
 */
import { onFrame } from "@/engine/scheduler";
import type { AppBus } from "@/features/os/model/bus";
import { readInk, Screen } from "./screen";
import { createSession, type SessionResult } from "./session";
import { FX, type FxInput, type ShowName, type TrainCar } from "./shows";

export interface PlayCopy {
  /** Footer hints. */
  stop: { desktop: string; mobile: string };
  /** Accessible label with `{name}`. */
  label: (name: string) => string;
  matrixWords: readonly string[];
  trainCars: readonly TrainCar[];
  nyanCaption: (secs: number) => string;
}

export interface PlayOptions {
  /** The terminal's view (the session covers it). */
  host: HTMLElement;
  /** Where a wide show goes (the desktop root). */
  wideHost: HTMLElement;
  rainbow?: boolean;
  /** The page lets `sl` and `matrix` run full screen (B: always). */
  wide: boolean;
  small: boolean;
  /** Touch only: the footer says "tap", not "any key" (D-08). */
  touch: boolean;
  still: boolean;
  bus: AppBus;
  copy: PlayCopy;
  rnd?: () => number;
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

export async function playFx(
  name: ShowName,
  o: PlayOptions,
): Promise<SessionResult> {
  const f = FX[name];
  const wide = o.wide && (name === "sl" || name === "matrix") && !o.still;
  try {
    await document.fonts.load('500 16px "IBM Plex Mono"', "Aa━●");
  } catch {
    /* a missing font only changes the glyph shapes */
  }
  const ses = createSession(wide ? o.wideHost : o.host, {
    cls: `fx-${name}${wide ? " wide" : ""}`,
    label: name,
    foot:
      wide && name === "sl"
        ? ""
        : o.touch
          ? o.copy.stop.mobile
          : o.copy.stop.desktop,
    bus: o.bus,
    still: () => o.still,
  });
  ses.el.setAttribute("role", "img");
  ses.el.setAttribute("aria-label", o.copy.label(name));
  const input: FxInput = { mx: 0.5, my: 0.5, in: false, wide };
  const env = {
    rnd: o.rnd ?? Math.random,
    matrixWords: o.copy.matrixWords,
    trainCars: o.copy.trainCars,
    nyanCaption: o.copy.nyanCaption,
    still: o.still,
    onTrain: (x: number, y: number) => o.bus.emit("train", { x, y }),
  };
  const s = new Screen(
    ses.el,
    wide ? 20 : o.small ? 12.5 : 15,
    !!o.rainbow,
    readInk(),
  );
  let run = f.make(s, input, env);
  const mv = (e: PointerEvent) => {
    const r = s.cv.getBoundingClientRect();
    input.mx = clamp((e.clientX - r.left) / r.width, 0, 1);
    input.my = clamp((e.clientY - r.top) / r.height, 0, 1);
    input.in =
      e.clientX > r.left &&
      e.clientX < r.right &&
      e.clientY > r.top &&
      e.clientY < r.bottom;
  };
  addEventListener("pointermove", mv, { passive: true });
  const frame = () => {
    s.begin();
    run.draw();
  };
  const warm = () => {
    for (let t = 0; t < f.still; t += 1 / 30) run.step(1 / 30);
    frame();
  };
  const rs = () => {
    s.fit();
    run = f.make(s, input, env);
    if (o.still) warm();
  };
  addEventListener("resize", rs);
  let off: (() => void) | null = null;
  if (o.still) warm();
  else
    off = onFrame(
      (dt) => {
        if (ses.over) {
          ses.stop("away");
          return;
        }
        s.t += dt;
        run.step(dt);
        frame();
        if (run.over) ses.stop("end");
      },
      { element: ses.el },
    );
  const r = await ses.done;
  off?.();
  removeEventListener("pointermove", mv);
  removeEventListener("resize", rs);
  return r;
}
