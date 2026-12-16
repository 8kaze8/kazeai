"use client";
/**
 * DEV-ONLY engine harness. Rebuilds the prototype's Desk scene (sky, moon
 * D20, motto letters, toys, bowl, Alba, world meter, strip) on top of the P3
 * engines, plus a control panel (hide it with `?bare=1`) and `window.__lab`
 * for CDP scripts. The real shell is P4.
 */
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import {
  bus,
  type CatEventName,
  type Floor,
  type ToyMode,
} from "@/features/os/model/bus";
import { useBusEvent, useSignal } from "@/features/os/ui/hooks";
import { reducedMotion, viewport } from "@/engine/signals";
import { schedulerStats } from "@/engine/scheduler";
import { Sky } from "@/features/sky/ui/Sky";
import { Moon } from "@/features/dice/ui/Moon";
import { DiceLayer } from "@/features/dice/ui/DiceLayer";
import {
  createDiceOutcomes,
  setWindowProbe,
  throwDie,
  useDiceUi,
} from "@/features/dice/model/dice";
import { Alba } from "@/features/alba/ui/Alba";
import type { AlbaStage } from "@/features/alba/engine/stage";
import { feedAlba, getAlba } from "@/features/alba/model/registry";
import { showCoat } from "@/features/alba/model/coat";
import { renderAlbaStill } from "@/features/alba/engine/still";
import { MordorBar, type MordorHandle } from "@/features/mordor/ui/MordorBar";
import { BootOverlay } from "@/features/mordor/ui/BootOverlay";
import { RebootOverlay } from "@/features/mordor/ui/RebootOverlay";
import { mordorPlain, mordorQuip } from "@/features/mordor/model/text";
import { rehydrateGame, useGame } from "@/features/loot/model/game";
import {
  createWorldMeter,
  type WorldMeter,
} from "@/features/loot/model/worldMeter";

/* ── prototype copy (dev only; the real copy comes from the data layer) ── */
const CAT_LINES: Partial<Record<CatEventName, string>> = {
  wake: "One eye. That is all you get for now.",
  pounce: "Physics is doing its best.",
  catch: "She caught it. She has no plan for this.",
  bonk: "The window was always there.",
  topple: "Load-bearing letter. Probably fine.",
  pet: "Approved.",
  angry: "Too much. You were warned.",
};
const WORLD_NAMES = [
  "The world is asleep",
  "Something stirs",
  "The desk fills up",
  "Lights on the hills",
  "There is a door",
  "Wide awake",
];
const TIPS = [
  "",
  "Letters are clickable. So is the moon.",
  "There is a roof. And a basement.",
  "Somebody lives on those hills.",
  "The sealed door is in the basement.",
  "Wide awake. Every torch is lit.",
];
const MOTTO = ["Product Brain,", "Developer", "Hands."];

/* ── a few 12×12 pixel icons (content.js PIX), dev only ── */
const PIX: Record<string, string[]> = {
  laser: [
    "............",
    "....+..+....",
    "............",
    ".+..####..+.",
    "...######...",
    "...######...",
    "...######...",
    ".+..####..+.",
    "............",
    "....+..+....",
    "............",
    "............",
  ],
  yarn: [
    "............",
    "...#####....",
    "..#.+.+.#...",
    ".#.+.+.+.#..",
    ".#+.+.+.+#..",
    ".#.+.+.+.#..",
    ".#+.+.+.+#..",
    "..#.+.+.#...",
    "...######...",
    ".........##.",
    "..#####...#.",
    "......####..",
  ],
  nap: [
    "............",
    ".######.....",
    ".....#......",
    "....#.......",
    "...#........",
    "..#.........",
    ".######.....",
    ".......####.",
    ".........#..",
    "........#...",
    ".......####.",
    "............",
  ],
  bowl: [
    "............",
    "....+.+.....",
    "...+.+.+.+..",
    "..+.+.+.+.+.",
    ".##########.",
    "..########..",
    "..##.##.##..",
    "..########..",
    "...######...",
    "............",
    "............",
    "............",
  ],
  d20: [
    ".....##.....",
    "...##++##...",
    ".##.#..#.##.",
    ".#..#..#..#.",
    ".#.#....#.#.",
    ".##......##.",
    ".#.######.#.",
    ".#..#..#..#.",
    ".#...##...#.",
    ".##..##..##.",
    "...##++##...",
    ".....##.....",
  ],
  adforge: [
    ".##########.",
    ".#........#.",
    ".#...#....#.",
    ".#..###...#.",
    ".#.#####..#.",
    ".#..###...#.",
    ".#...#..+.#.",
    ".#.....+++#.",
    ".#......+.#.",
    ".#........#.",
    ".##########.",
    "............",
  ],
  terminal: [
    "............",
    ".##########.",
    ".#........#.",
    ".#.#......#.",
    ".#..#.....#.",
    ".#...#....#.",
    ".#..#.....#.",
    ".#.#..###.#.",
    ".#........#.",
    ".##########.",
    "............",
    "............",
  ],
  loot: [
    "............",
    "............",
    "..########..",
    ".#++++++++#.",
    ".#++++++++#.",
    ".####..####.",
    ".#..####..#.",
    ".#...##...#.",
    ".#........#.",
    ".#........#.",
    ".##########.",
    "............",
  ],
  quests: [
    "............",
    ".##########.",
    ".#........#.",
    "..#.####.#..",
    "..#......#..",
    "..#.###..#..",
    "..#......#..",
    "..#.####.#..",
    "..#......#..",
    ".#.......##.",
    ".##########.",
    "............",
  ],
  about: [
    "............",
    "...######...",
    "..#......#..",
    "..#.#..#.#..",
    "..#......#..",
    "..#..##..#..",
    "...######...",
    "..##++++##..",
    ".#++++++++#.",
    ".#++++++++#.",
    ".##########.",
    "............",
  ],
  cv: [
    "............",
    "..#######...",
    "..#....###..",
    "..#.##...#..",
    "..#......#..",
    "..#.####.#..",
    "..#......#..",
    "..#.####.#..",
    "..#......#..",
    "..#.##...#..",
    "..########..",
    "............",
  ],
  contact: [
    "............",
    "............",
    ".##########.",
    ".##......##.",
    ".#.#....#.#.",
    ".#..#..#..#.",
    ".#...##...#.",
    ".#.+....+.#.",
    ".#+......+#.",
    ".##########.",
    "............",
    "............",
  ],
  moon: [
    "............",
    "....####....",
    "..####......",
    ".####.......",
    ".###........",
    ".###........",
    ".###........",
    ".####....#..",
    "..########..",
    "....####....",
    "............",
    "............",
  ],
  desk: [
    "............",
    ".##########.",
    ".#........#.",
    ".#........#.",
    ".#........#.",
    ".#........#.",
    ".##########.",
    ".....##.....",
    "...######...",
    "............",
    "............",
    "............",
  ],
  flask: [
    "............",
    "...######...",
    "....#..#....",
    "....#..#....",
    "....#..#....",
    "...#....#...",
    "..#..+...#..",
    "..#++++++#..",
    ".#++++#+++#.",
    ".#++#+++++#.",
    ".##########.",
    "............",
  ],
};
function Pix({ n }: { n: string }) {
  const m = PIX[n] ?? PIX.quests ?? [];
  let a = "";
  let b = "";
  m.forEach((r, y) =>
    [...r].forEach((c, x) => {
      const s = `M${x} ${y}h1v1h-1z`;
      if (c === "#") a += s;
      if (c === "+") b += s;
    }),
  );
  return (
    <svg
      className="od-icon"
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path fill="currentColor" d={a} />
      <path fill="currentColor" opacity=".45" d={b} />
    </svg>
  );
}

const noSub = () => () => {};

declare global {
  interface Window {
    __lab?: Record<string, unknown>;
  }
}

export function EnginesLab() {
  const showPanel = useSyncExternalStore(
    noSub,
    () => !location.search.includes("bare"),
    () => false,
  );
  const vp = useSignal(viewport);
  const small = vp.small;
  const still = useSignal(reducedMotion);
  const [scene, setScene] = useState<Floor>(1);
  const sceneRef = useRef<Floor>(1);
  const [toy, setToy] = useState<ToyMode>("laser");
  const [say, setSay] = useState("Letters are clickable. So is the moon.");
  const [winOpen, setWinOpen] = useState(false);
  const winOpenRef = useRef(false);
  const [clock, setClock] = useState("");
  const world = useGame((s) => s.world);
  const calm = useGame((s) => s.calm);
  const lootN = useGame((s) => s.loot.length);
  const hero = useRef<HTMLDivElement>(null);
  const line1 = useRef<HTMLSpanElement>(null);
  const meter = useRef<WorldMeter | null>(null);
  const stageRef = useRef<AlbaStage | null>(null);
  const winEl = useRef<HTMLElement>(null);
  const road = useRef<MordorHandle>(null);
  const thin = useRef<MordorHandle>(null);
  const [stats, setStats] = useState({
    subscribers: 0,
    frames: 0,
    running: false,
    fps: 0,
  });

  /* geometry (v2-b-wild.html), read live by the engines */
  const [geo] = useState(() => ({
    bot: () => (viewport.get().small ? 126 : 58),
    unit: () => {
      const s = sceneRef.current;
      const { small: sm, h } = viewport.get();
      return sm
        ? s === 2
          ? 1.35
          : 1.6
        : s === 2
          ? Math.min(1.6, Math.max(1.2, h / 600))
          : Math.min(2.2, Math.max(1.7, h / 420));
    },
    floor: () => {
      const s = sceneRef.current;
      const { small: sm, h } = viewport.get();
      return (
        h -
        (sm ? 126 : 58) -
        (s === 0 ? 66 : s > 1 && !sm ? (s === 3 ? 18 : 26) : 0)
      );
    },
    bowlX: () => {
      const { small: sm, w } = viewport.get();
      return sm ? 58 : w * (sceneRef.current === 2 ? 0.5 : 0.56);
    },
  }));

  /* one-time wiring: game, world meter, dice, window probe, __lab */
  useEffect(() => {
    const m = createWorldMeter({
      bus,
      isQuest: (id) => id.startsWith("quest"),
    });
    meter.current = m;
    // Saved progress first, then announce the level (sky, pips).
    void rehydrateGame().then(() => m.set(useGame.getState().world));
    const outcomes = createDiceOutcomes({ bus });
    const offProbe = setWindowProbe(() => winOpenRef.current);
    const tick = () =>
      setClock(
        new Date().toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
    tick();
    const clockId = setInterval(tick, 10000);
    return () => {
      m.destroy();
      outcomes.destroy();
      offProbe();
      clearInterval(clockId);
    };
  }, []);

  /* the motto letters have weight; line 1 is a ledge */
  const onStage = (s: AlbaStage | null) => {
    stageRef.current = s;
    if (!s) return;
    const letters = [
      ...(hero.current?.querySelectorAll<HTMLElement>(".word") ?? []),
    ];
    s.setProps(letters);
    const l1 = line1.current;
    if (l1)
      s.surfaces.addLedge(
        "line1",
        () => {
          if (sceneRef.current !== 1 || viewport.get().small) return null;
          const r = l1.getBoundingClientRect();
          const f = letters[0]?.getBoundingClientRect();
          const y = r.top + r.height * 0.1;
          if (!f || !(y > 84 * s.cat.U + 20)) return null;
          return {
            x1: f.left,
            x2: r.left + Math.min(r.width, l1.scrollWidth),
            y,
          };
        },
        [l1],
      );
  };

  /* self-play demo 1.9 s after load */
  useEffect(() => {
    const t = setTimeout(() => {
      if (
        !useGame.getState().calm &&
        !winOpenRef.current &&
        sceneRef.current === 1
      )
        stageRef.current?.demo();
    }, 1900);
    return () => clearTimeout(t);
  }, []);

  const setToyMode = (m: ToyMode) => {
    setToy(m);
    stageRef.current?.mode(m);
    document.body.classList.toggle("laser", m === "laser");
    bus.emit("toy", { mode: m });
  };

  /* status line + world side effects */
  useBusEvent("say", ({ text }) => setSay(text));
  useBusEvent("cat", ({ name }) => {
    const l = CAT_LINES[name];
    if (l) setSay(l);
  });
  useBusEvent("world", ({ level, was }) => {
    const t = TIPS[level];
    if (t && level > was) setSay(t);
    if (level === 5 && was < 5) bus.emit("alba:trick", {});
  });
  useBusEvent("calm", ({ calm: c }) => setToyMode(c ? "nap" : "laser"));
  useBusEvent("quake", () => {
    const h = hero.current;
    if (h) {
      h.classList.remove("quake");
      void h.offsetWidth;
      h.classList.add("quake");
    }
    if (sceneRef.current === 1) stageRef.current?.kickAll(1.3);
  });

  const closeWin = () => {
    if (!winOpenRef.current) return;
    winOpenRef.current = false;
    setWinOpen(false);
    stageRef.current?.surfaces.setWindow(null);
    bus.emit("close", {});
  };
  const openWin = () => {
    if (winOpenRef.current) return;
    winOpenRef.current = true;
    setWinOpen(true);
    bus.emit("open", { id: "about" });
  };
  /* register the window's top edge as a surface, from its own numbers */
  const frame = (() => {
    const { w: iw, h: ih, small: sm } = vp;
    if (sm) return { left: 0, top: 172, width: iw, height: ih - 172 - 64 };
    const w = Math.min(900, iw - 32);
    const top = ih > 820 ? 200 : ih > 700 ? 150 : 110;
    return {
      left: Math.round((iw - w) * 0.4),
      top,
      width: w,
      height: Math.min(760, ih - top - 16 - 56),
    };
  })();
  useEffect(() => {
    if (!winOpen) return;
    const f = frame;
    stageRef.current?.surfaces.setWindow({
      key: "frame",
      left: f.left,
      right: f.left + f.width,
      top: f.top,
      bottom: f.top + f.height,
      el: winEl.current,
    });
  }, [winOpen, frame.left, frame.top, frame.width, frame.height]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (n: Floor) => {
    const was = sceneRef.current;
    sceneRef.current = n;
    setScene(n);
    document.body.dataset.scene = String(n);
    if (n === was) return;
    closeWin();
    const s = stageRef.current;
    s?.size();
    s?.surfaces.invalidate();
    s?.enter(n > was);
    setTimeout(
      () => {
        s?.layout();
        bus.emit("layout", {});
      },
      still ? 30 : 860,
    );
    bus.emit("floor", { floor: n, was });
  };

  /* diagnostics: scheduler frames per second */
  useEffect(() => {
    let f0 = schedulerStats().frames;
    let t0 = performance.now();
    const id = setInterval(() => {
      const s = schedulerStats();
      const t = performance.now();
      setStats({ ...s, fps: Math.round(((s.frames - f0) * 1000) / (t - t0)) });
      f0 = s.frames;
      t0 = t;
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    window.__lab = {
      bus,
      stage: () => getAlba(),
      throwDie,
      feed: feedAlba,
      stats: schedulerStats,
      game: () => useGame.getState(),
      dice: () => useDiceUi.getState(),
      go,
      openWin,
      closeWin,
      toy: setToyMode,
      coat: (k: "black" | "tabby") => {
        const s = getAlba();
        if (s) showCoat(s, k);
      },
      world: () => meter.current,
      road: () => road.current,
      thin: () => thin.current,
      mordorPlain,
      mordorQuip,
      still: renderAlbaStill,
    };
  });

  const worldEl = (
    <div className="world" data-quiet="">
      <span className="pips" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <i key={i} className={i < world ? "on" : undefined} />
        ))}
      </span>
      <span className="st" role="status">
        {WORLD_NAMES[world]}
      </span>
      <button
        type="button"
        hidden={world === 5}
        onClick={() => meter.current?.wakeAll()}
      >
        Wake the whole world
      </button>
      <button
        type="button"
        aria-pressed={calm}
        onClick={() => meter.current?.toggleCalm()}
      >
        {calm ? "Let it wake up" : "Keep the world asleep"}
      </button>
    </div>
  );

  return (
    <>
      <header className="topbar">
        <span className="logo">KazeOS</span>
        <nav aria-label="Main">
          {[
            ["quests", "Quests"],
            ["about", "About"],
            ["cv", "CV"],
            ["contact", "Contact"],
          ].map(([id, n]) => (
            <button key={id} type="button" onClick={openWin}>
              <Pix n={id ?? ""} />
              <span>{n}</span>
            </button>
          ))}
        </nav>
        <button
          type="button"
          className="clock"
          aria-label="Clock. Switch to hobbit time"
        >
          {clock}
        </button>
      </header>
      <Sky
        moon={false}
        moonX={0.74}
        horizon={0.8875}
        clear={() => hero.current?.getBoundingClientRect() ?? null}
      />
      <Moon active={scene <= 1} />
      <main className="tower">
        <section className="floor f0" aria-label="Roof" inert={scene !== 0}>
          <div className="sign">
            <h2>The moon is a D20.</h2>
            <p className="lead" style={{ marginBottom: 20 }}>
              Go on, throw it. It always lands on something true, except when it
              lands on a one.
            </p>
            <div className="row">
              <button
                type="button"
                className="btn main"
                onClick={() => void throwDie()}
              >
                Throw the moon
              </button>
              <button type="button" className="btn">
                Project an ad on it
              </button>
            </div>
          </div>
          <div className="roof" />
        </section>
        <section className="floor f1" aria-label="Desk" inert={scene !== 1}>
          <div className="hero" ref={hero}>
            <h1 aria-label="Product Brain, Developer Hands.">
              {MOTTO.map((l, i) => (
                <span
                  key={l}
                  className="line"
                  aria-hidden="true"
                  ref={i === 0 ? line1 : undefined}
                >
                  {[...l].map((c, j) =>
                    c === " " ? (
                      " "
                    ) : (
                      <span
                        key={j}
                        className="word"
                        onClick={(e) =>
                          stageRef.current?.kick(
                            e.currentTarget,
                            (Math.random() - 0.5) * 600,
                            700,
                          )
                        }
                      >
                        {c}
                      </span>
                    ),
                  )}
                </span>
              ))}
            </h1>
            <p className="who">Kadir Zeyrek (Kaze)</p>
            <p className="role">
              Creative Technologist &amp; MarTech AI Engineer. I build AI
              pipelines that run from ad creative to campaign launch. The cat is
              Alba. She was here first.
            </p>
            <div
              className="toys seg"
              data-quiet=""
              role="group"
              aria-label="Alba’s toy"
            >
              {(
                [
                  ["laser", "Laser"],
                  ["yarn", "Yarn"],
                  ["nap", "Nap"],
                ] as const
              ).map(([m, n]) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={toy === m}
                  onClick={() => setToyMode(m)}
                >
                  <Pix n={m} />
                  {n}
                </button>
              ))}
            </div>
            {small ? worldEl : null}
          </div>
          <p className="side" role="status">
            {say}
          </p>
        </section>
        <section
          className="floor f2"
          aria-label="Dungeon of quests"
          inert={scene !== 2}
        />
        <section
          className="floor f3"
          aria-label="Research Lab"
          inert={scene !== 3}
        />
      </main>
      <nav className="lift" aria-label="Floors" data-quiet="">
        {(
          [
            ["Roof", "moon"],
            ["Desk", "desk"],
            ["Dungeon", "quests"],
            ["Lab", "flask"],
          ] as const
        ).map(([n, i], k) => (
          <button
            key={n}
            type="button"
            aria-label={n}
            aria-current={scene === k}
            onClick={() => go(k as Floor)}
          >
            <Pix n={i} />
            <span>{n}</span>
          </button>
        ))}
      </nav>
      <nav className="botnav" aria-label="Main">
        {["Quests", "About", "CV", "Contact"].map((n) => (
          <button key={n} type="button" onClick={openWin}>
            <Pix n={n.toLowerCase()} />
            <span>{n}</span>
          </button>
        ))}
      </nav>
      <footer className="strip">
        {small ? null : worldEl}
        <div className="tools" role="toolbar" aria-label="Tools">
          <button type="button" onClick={() => void feedAlba()}>
            <Pix n="bowl" />
            <span>
              Feed<span className="lg"> Alba</span>
            </span>
          </button>
          <button type="button" onClick={() => void throwDie()}>
            <Pix n="d20" />
            <span>
              Roll<span className="lg"> D20</span>
            </span>
          </button>
          <button type="button">
            <Pix n="adforge" />
            <span>
              <span className="lg">Ad </span>Forge
            </span>
          </button>
          <button type="button">
            <Pix n="terminal" />
            <span>
              <span className="lg">Terminal</span>
              <span className="smx">Shell</span>
            </span>
          </button>
          <button type="button">
            <Pix n="loot" />
            <span>Loot</span>
            <b>{lootN}/18</b>
          </button>
        </div>
      </footer>
      <Alba
        unit={geo.unit}
        floor={geo.floor}
        bowlX={geo.bowlX}
        bowlShow={() => sceneRef.current === 1}
        low={() => sceneRef.current === 2}
        at={0.62}
        dir={-1}
        onStage={onStage}
      />
      {winOpen ? (
        <section
          ref={winEl}
          className="win frame"
          role="dialog"
          aria-label="About"
          style={
            {
              left: frame.left,
              top: frame.top,
              width: frame.width,
              height: frame.height,
            } as CSSProperties
          }
        >
          <button type="button" className="btn" onClick={closeWin}>
            Close window
          </button>
        </section>
      ) : null}
      <DiceLayer />
      <RebootOverlay />
      <BootOverlay />
      <div className="crt" />
      {showPanel ? (
        <aside className="lab-panel" data-quiet="" aria-label="Engine controls">
          <b>engines · {still ? "reduced motion" : "motion"}</b>
          <span>
            rAF subs {stats.subscribers} · fps {stats.fps} ·{" "}
            {stats.running ? "running" : "paused"}
          </span>
          <div className="btns">
            <button type="button" onClick={() => void feedAlba()}>
              feed
            </button>
            <button type="button" onClick={() => void throwDie()}>
              roll
            </button>
            <button type="button" onClick={() => void throwDie(1)}>
              roll 1
            </button>
            <button type="button" onClick={() => void throwDie(20)}>
              roll 20
            </button>
            <button
              type="button"
              onClick={() => (winOpen ? closeWin() : openWin())}
            >
              {winOpen ? "close" : "open"} window
            </button>
            <button type="button" onClick={() => getAlba()?.trick()}>
              trick
            </button>
            <button type="button" onClick={() => getAlba()?.pet()}>
              pet
            </button>
            <button type="button" onClick={() => getAlba()?.demo()}>
              demo
            </button>
            <button
              type="button"
              onClick={() => {
                const s = getAlba();
                if (s) showCoat(s, "black");
              }}
            >
              black coat
            </button>
            <button
              type="button"
              onClick={() => {
                const s = getAlba();
                if (s) showCoat(s, "tabby");
              }}
            >
              tabby
            </button>
            <button
              type="button"
              onClick={() => meter.current?.bump(`k${Date.now()}`)}
            >
              bump
            </button>
            <button type="button" onClick={() => useGame.getState().reset()}>
              reset
            </button>
          </div>
          <MordorBar
            ref={road}
            size="full"
            camps={5}
            name="Walking to Mordor"
          />
          <div className="btns">
            <button
              type="button"
              onClick={() => road.current?.set(0.5, "Halfway")}
            >
              ½
            </button>
            <button
              type="button"
              onClick={() => road.current?.set(1, "Delivered")}
            >
              100%
            </button>
            <button
              type="button"
              onClick={() => road.current?.fly(1, "Eagles")}
            >
              eagles
            </button>
            <button type="button" onClick={() => road.current?.down(true)}>
              down
            </button>
            <button type="button" onClick={() => road.current?.down(false)}>
              up
            </button>
            <button type="button" onClick={() => road.current?.reset("")}>
              reset
            </button>
          </div>
          <MordorBar
            ref={thin}
            size="thin"
            pct={false}
            name="Reading progress"
            label="7 min left to Mordor"
          />
          <code>{mordorPlain(0.62)}</code>
        </aside>
      ) : null}
    </>
  );
}
