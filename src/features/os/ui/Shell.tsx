"use client";
/**
 * The persistent desktop shell (v2-b-wild.html + os.js + wm.js + play.js):
 * one tall tower of four floors with a camera, the top bar, lift, tool
 * strip, world meter, status line, Alba, the one window and the dice.
 *
 * Window = route (architecture §4):
 * - The URL always names the active window (P-DEC-09). A window route's
 *   page is the body of its tab; floor routes ("/", "/quests",
 *   "/research") mean "no window, this floor".
 * - App tabs (terminal, Ad Forge, …) have no route: while one is in front
 *   the URL is the current floor's URL.
 * - In-site navigation keeps the floor the visitor is on; a direct visit
 *   lands where the content lives (quests downstairs, posts in the Lab).
 * - Opening or switching windows pushes history; moving floors without a
 *   window replaces it, so the wheel does not flood Back.
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { usePathname, useRouter } from "@/i18n/link";
import type { Locale } from "@/i18n/locales";
import { reducedMotion, viewport } from "@/engine/signals";
import type { AlbaStage } from "@/features/alba/engine/stage";
import { feedAlba, getAlba } from "@/features/alba/model/registry";
import {
  createDiceOutcomes,
  setWindowProbe,
  throwDie,
} from "@/features/dice/model/dice";
import { rehydrateGame, useGame } from "@/features/loot/model/game";
import { grantTrigger, type LootRef } from "@/features/loot/model/loot";
import {
  createWorldMeter,
  type WorldMeter as Meter,
} from "@/features/loot/model/worldMeter";
import { LootToast } from "@/features/loot/ui/LootToast";
import { BootOverlay } from "@/features/mordor/ui/BootOverlay";
import { frameRect } from "@/features/windows/model/frame";
import {
  activeTab,
  closeTab as closeTabState,
  EMPTY_TABS,
  openTab,
  tabLimit,
  type Tab,
  type TabsState,
} from "@/features/windows/model/tabs";
import {
  viewForHref,
  type AppId,
  type ViewRegistry,
} from "@/features/windows/model/views";
import { APP_PANES } from "@/features/windows/ui/apps/registry";
import {
  createWindowsStore,
  WindowsContext,
  type WindowsApi,
} from "@/features/windows/ui/context";
import { findPane, WindowHost } from "@/features/windows/ui/WindowHost";
import { TourHost } from "@/features/tour/ui/TourHost";
import { useStore } from "zustand";
import { bus, type Floor, type ToyMode } from "../model/bus";
import type { LootCard, Room, ShellCopy } from "../model/copy";
import {
  classifyPath,
  floorHref,
  initialFloor,
  normalizePath,
} from "../model/routes";
import { setShellBridge } from "../model/shell-bridge";
import {
  LazyAlba,
  LazyDiceLayer,
  LazyMoon,
  LazyReboot,
  LazySky,
} from "./engines";
import { Desk, Dungeon, Roof } from "./Floors";
import { useBusEvent, useSignal } from "./hooks";
import { PixelIcon } from "./PixelIcon";
import { ShellContext, type ShellApi } from "./shell-context";
import { MoreSheet } from "./MoreSheet";
import { Strip } from "./Strip";
import { BotNav, TopBar } from "./TopBar";
import { WorldMeter } from "./WorldMeter";

const LIFT: ReadonlyArray<{
  key: "roof" | "desk" | "dungeon" | "lab";
  icon: string;
}> = [
  { key: "roof", icon: "moon" },
  { key: "desk", icon: "desk" },
  { key: "dungeon", icon: "quests" },
  { key: "lab", icon: "flask" },
];

export interface ShellProps {
  locale: Locale;
  copy: ShellCopy;
  views: ViewRegistry;
  rooms: Room[];
  loot: LootCard[];
  localeLinks: Record<string, Partial<Record<Locale, string>>>;
  /** The Research Lab floor's content (server-rendered list). */
  lab: ReactNode;
  /** The current route's window content. */
  children: ReactNode;
}

function initialTabs(path: string, views: ViewRegistry): TabsState {
  const r = classifyPath(path);
  if (r.kind !== "window") return EMPTY_TABS;
  const id = viewForHref(views, r.href).id;
  return { tabs: [{ id, kind: "route", href: r.href }], activeId: id };
}

/** Focus without scrolling the page (os.js `focus({preventScroll})`). */
const focusEl = (el: Element | null | undefined) =>
  (el as HTMLElement | null | undefined)?.focus?.({ preventScroll: true });

const visible = (el: Element) => el.isConnected && el.getClientRects().length;

/** The least gap Alba fits in, in px. */
const CAT_W = 200;

/** A phone on its side: Alba has the Desk right of its words. */
function besideWords(floor: number): number {
  const { small, w, h } = viewport.get();
  return small && w > h && floor === 1 ? w * 0.56 : 0;
}

/** The empty stretch of the top bar, or null when there is no room in it. */
function barGap(): { left: number; right: number } | null {
  const boxes = [
    ...document.querySelectorAll(".topbar :is(a, button), .lift button"),
  ]
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width)
    .sort((a, b) => a.left - b.left);
  let best: { left: number; right: number } | null = null;
  let end = boxes[0]?.right ?? 0;
  for (const r of boxes) {
    if (r.left - end > (best ? best.right - best.left : CAT_W))
      best = { left: end, right: r.left };
    end = Math.max(end, r.right);
  }
  return best;
}

export function Shell({
  copy,
  views,
  rooms,
  loot,
  localeLinks,
  lab,
  children,
}: ShellProps) {
  const pathname = normalizePath(usePathname());
  const router = useRouter();

  const [boot] = useState(() => ({
    path: pathname,
    // Deep links into the Lab skip the boot walk (P-BOOT-06).
    skip: pathname === "/research" || pathname.startsWith("/research/"),
  }));
  const [store] = useState(() =>
    createWindowsStore(initialTabs(pathname, views)),
  );
  const [floor, setFloor] = useState<Floor>(() => initialFloor(pathname));
  const [toy, setToyState] = useState<ToyMode>("laser");
  /** Phones: Alba's toys are out (she was tapped). */
  const [playing, setPlaying] = useState(false);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const [say, setSay] = useState(copy.status.initial);
  const [lit, setLit] = useState<ReadonlySet<string>>(() => new Set());
  /** Alba's stage once her (lazy) engine has mounted. */
  const [stage, setStage] = useState<AlbaStage | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  /** DOM queries stay inside this shell. */
  const q = <E extends Element = Element>(sel: string) =>
    rootRef.current?.querySelector<E>(sel) ?? null;
  const qa = <E extends Element = Element>(sel: string) => [
    ...(rootRef.current?.querySelectorAll<E>(sel) ?? []),
  ];
  const heroRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLSpanElement>(null);
  const frameRef = useRef<HTMLElement | null>(null);
  const floorRef = useRef<Floor>(floor);
  const pathRef = useRef(pathname);
  const meterRef = useRef<Meter | null>(null);
  const stageRef = useRef<AlbaStage | null>(null);
  /** A URL we navigated to ourselves (floor URL for app tabs / camera). */
  const expectRef = useRef<string | null>(null);
  /** A floor link the visitor clicked (Quests nav, Back to the pile). */
  const navIntentRef = useRef<string | null>(null);
  const openerRef = useRef<Element | null>(null);
  const focusRef = useRef<string | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Resolves once saved progress is back (rehydrateGame) and the meter
   *  has announced the level. Created up front: effects that run before the
   *  one that starts rehydration can still wait for it. */
  const [ready] = useState(() => {
    let resolve: () => void = () => {};
    const promise = new Promise<void>((r) => (resolve = r));
    return { promise, resolve };
  });

  const catalog = useMemo<LootRef[]>(
    () =>
      loot.map((l) => ({
        id: l.key,
        quest: l.trigger === "quest" ? (l.questKey ?? "") : l.trigger,
      })),
    [loot],
  );
  const questIds = useMemo(
    () => new Set(rooms.filter((r) => r.href).map((r) => r.key)),
    [rooms],
  );

  /* ── helpers ── */
  const nav = useCallback(
    (href: string, mode: "push" | "replace") => {
      if (href === pathRef.current) return;
      if (mode === "push") router.push(href, { scroll: false });
      else router.replace(href, { scroll: false });
    },
    [router],
  );

  const tryFocus = useCallback(() => {
    const id = focusRef.current;
    if (!id) return;
    const pane = findPane(id);
    if (!pane) return;
    focusRef.current = null;
    focusEl(pane);
  }, []);

  /** A view came to the front: world bump, lit room, quest loot. */
  const announce = useCallback(
    (id: string) => {
      bus.emit("open", { id });
      if (questIds.has(id)) grantTrigger(bus, id, catalog);
    },
    [catalog, questIds],
  );

  const finishClose = useCallback(
    (navigate: boolean) => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
      closeTimer.current = null;
      store.setState({ ...EMPTY_TABS, closing: false, pos: null });
      if (navigate && classifyPath(pathRef.current).kind === "window") {
        const target = floorHref(floorRef.current);
        expectRef.current = target;
        nav(target, "push");
      }
    },
    [nav, store],
  );

  /** Close the window and every tab (wm.js `KOS.close`). */
  const closeAll = useCallback(
    (navigate = true) => {
      const s = store.getState();
      if (!s.tabs.length || s.closing) return;
      store.setState({ closing: true });
      const o = openerRef.current;
      openerRef.current = null;
      if (o && visible(o)) focusEl(o);
      else focusEl(qa('[data-nav="quests"]').find(visible));
      bus.emit("close", {});
      closeTimer.current = setTimeout(
        () => finishClose(navigate),
        reducedMotion.get() ? 0 : 150,
      );
    },
    [finishClose, store],
  );

  /** Bring a tab's content forward: route tabs by URL, apps by state. */
  const reveal = useCallback(
    (t: Tab) => {
      if (t.kind === "route" && t.href) nav(t.href, "push");
      else {
        const target = floorHref(floorRef.current);
        if (classifyPath(pathRef.current).kind === "window") {
          expectRef.current = target;
          nav(target, "push");
        }
      }
    },
    [nav],
  );

  const activate = useCallback(
    (id: string, focus = true) => {
      const t = store.getState().tabs.find((x) => x.id === id);
      if (!t) return;
      store.setState({ activeId: id });
      focusRef.current = focus ? id : null;
      reveal(t);
      if (focus) queueMicrotask(tryFocus);
    },
    [reveal, store, tryFocus],
  );

  const closeTab = useCallback(
    (id: string) => {
      const s = store.getState();
      const { state, next } = closeTabState(s, id);
      if (!next) return closeAll();
      const wasActive = s.activeId === id;
      store.setState(state);
      if (wasActive) {
        focusRef.current = next.id;
        reveal(next);
        queueMicrotask(tryFocus);
      }
    },
    [closeAll, reveal, store, tryFocus],
  );

  const openApp = useCallback(
    (app: AppId, opener?: Element | null) => {
      let s = store.getState();
      if (s.closing) {
        finishClose(false);
        s = store.getState();
      }
      const fresh = s.tabs.length === 0;
      if (fresh) {
        openerRef.current =
          opener && !opener.closest(".win") ? opener : document.activeElement;
      }
      const next = openTab(
        s,
        { id: app, kind: "app", app },
        tabLimit(viewport.get().small),
      );
      store.setState({ ...next, pawIn: fresh ? s.pawIn + 1 : s.pawIn });
      focusRef.current = app;
      announce(app);
      reveal({ id: app, kind: "app", app });
      queueMicrotask(tryFocus);
    },
    [announce, finishClose, reveal, store, tryFocus],
  );

  /* ── the camera (v2-b-wild.html `go`) ── */
  const go = useCallback(
    (n: Floor, opts: { quiet?: boolean; navigate?: boolean } = {}) => {
      const was = floorRef.current;
      if (n === was) return;
      floorRef.current = n;
      setFloor(n);
      const s = store.getState();
      const hadWindow = s.tabs.length > 0 && !s.closing;
      if (!opts.quiet && hadWindow) closeAll(false);
      const st = stageRef.current;
      const rm = reducedMotion.get();
      if (st) {
        st.size();
        st.surfaces.invalidate();
        if (n === 3) {
          // She lands on the pile once the floor has stopped moving.
          setTimeout(
            () => {
              const stage = stageRef.current;
              if (floorRef.current !== 3 || !stage) return;
              const pile = q(".pile");
              if (pile) {
                const r = pile.getBoundingClientRect();
                stage.cat.x = r.left + r.width * 0.78;
              }
              stage.enter(true);
            },
            rm ? 0 : 700,
          );
        } else st.enter(n > was);
      }
      setTimeout(
        () => {
          stageRef.current?.layout();
          bus.emit("layout", {});
        },
        rm ? 30 : 860,
      );
      bus.emit("floor", { floor: n, was });
      if (opts.navigate !== false && !(opts.quiet && hadWindow)) {
        const target = floorHref(n);
        if (target !== pathRef.current) {
          expectRef.current = target;
          nav(target, hadWindow ? "push" : "replace");
        }
      }
    },
    [closeAll, nav, store],
  );

  const setToy = useCallback((m: ToyMode) => {
    setToyState(m);
    stageRef.current?.mode(m);
    bus.emit("toy", { mode: m });
  }, []);

  /* ── URL → windows and floors ── */
  const lastPath = useRef<string | null>(null);
  useEffect(() => {
    const path = pathname;
    const first = lastPath.current === null;
    if (lastPath.current === path) return;
    lastPath.current = path;
    pathRef.current = path;
    const r = classifyPath(path);
    const s = store.getState();

    if (r.kind === "window") {
      expectRef.current = null;
      navIntentRef.current = null;
      const meta = viewForHref(views, r.href);
      if (first) {
        // The server already rendered this tab; announce once saved
        // progress is back (world bumps and loot must not hit defaults).
        void ready.promise.then(() => announce(meta.id));
        return;
      }
      const cur = activeTab(s);
      if (!s.closing && cur?.kind === "route" && cur.href === r.href) {
        tryFocus();
        return;
      }
      if (s.closing) finishClose(false);
      const now = store.getState();
      const fresh = now.tabs.length === 0;
      const next = openTab(
        now,
        { id: meta.id, kind: "route", href: r.href },
        tabLimit(viewport.get().small),
      );
      store.setState({ ...next, pawIn: fresh ? now.pawIn + 1 : now.pawIn });
      focusRef.current = meta.id;
      tryFocus();
      announce(meta.id);
      return;
    }

    // A floor route: no window.
    if (first) return;
    if (expectRef.current === path) {
      expectRef.current = null;
      return;
    }
    expectRef.current = null;
    const clicked = navIntentRef.current === path;
    navIntentRef.current = null;
    if (floorHref(floorRef.current) !== path) {
      go(r.floor, { navigate: false });
    } else if (s.tabs.length && !s.closing) {
      // Same floor (Back/Forward): an app tab that was in front comes back,
      // otherwise the window closes.
      const app = clicked
        ? null
        : [...s.tabs].reverse().find((t) => t.kind === "app");
      if (app) store.setState({ activeId: app.id });
      else closeAll(false);
    }
    if (clicked) {
      // quests → first room, lab → first post (os.js route hooks)
      setTimeout(() => {
        const sel =
          r.floor === 2
            ? ".f2 .room .enter"
            : r.floor === 3
              ? ".f3 .pile li:not(.off) a, .f3 .none:not([hidden]) .btn"
              : null;
        if (sel) focusEl(q(sel));
      }, 60);
    }
  }, [
    pathname,
    views,
    store,
    ready,
    announce,
    finishClose,
    tryFocus,
    go,
    closeAll,
  ]);

  /* the opener of a window (focus returns there on close) + nav intents */
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || a.origin !== location.origin)
        return;
      const parts = a.pathname.split("/").filter(Boolean);
      const path = normalizePath(`/${parts.slice(1).join("/")}`);
      const r = classifyPath(path);
      if (r.kind === "floor") navIntentRef.current = path;
      else if (!store.getState().tabs.length && !a.closest(".win"))
        openerRef.current = a;
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [store]);

  /* ── engines and game state, once ── */
  useEffect(() => {
    const meter = createWorldMeter({ bus, isQuest: (id) => questIds.has(id) });
    meterRef.current = meter;
    // Saved progress first, then announce the level (sky, pips, rooms).
    void rehydrateGame().then(() => {
      meter.set(useGame.getState().world);
      ready.resolve();
    });
    const outcomes = createDiceOutcomes({ bus, catalog });
    const offProbe = setWindowProbe(() => store.getState().tabs.length > 0);
    return () => {
      meter.destroy();
      outcomes.destroy();
      offProbe();
      meterRef.current = null;
    };
  }, [catalog, questIds, store, ready]);

  /* the calm state persists: the toy follows it after rehydration. On a phone
     she rests until somebody taps her. */
  const vp = useSignal(viewport);
  const phone = vp.small;
  useEffect(() => {
    void ready.promise.then(() => {
      if (phone || useGame.getState().calm) setToy("nap");
    });
  }, [ready, phone, setToy]);

  /* self-play: the laser wakes her even for visitors who do not move */
  useEffect(() => {
    const t = setTimeout(() => {
      if (
        !useGame.getState().calm &&
        !viewport.get().small &&
        !store.getState().tabs.length &&
        floorRef.current === 1
      )
        stageRef.current?.demo();
    }, 1900);
    return () => clearTimeout(t);
  }, [store]);

  /* wheel, PageUp/PageDown, Esc, swipe (P-LAY-05/06/07, P-DEC-06) */
  const wheelAt = useRef(0);
  useEffect(() => {
    const scroller = () =>
      rootRef.current?.querySelector<HTMLElement>(
        `.f${floorRef.current} .scroll`,
      ) ?? null;
    const canScroll = (s: HTMLElement | null, d: number) =>
      !!s &&
      s.scrollHeight > s.clientHeight + 4 &&
      !(d < 0 && s.scrollTop < 4) &&
      !(d > 0 && s.scrollTop + s.clientHeight > s.scrollHeight - 4);
    const onWheel = (e: WheelEvent) => {
      if ((e.target as Element | null)?.closest?.(".win,.panic,.dice,.more"))
        return;
      const t = performance.now();
      const d = Math.sign(e.deltaY);
      if (Math.abs(e.deltaY) < 12 || t - wheelAt.current < 1000) return;
      if (canScroll(scroller(), d)) return;
      // an inner scroller (the Lab's bench) scrolls before the floor moves
      const inner = (e.target as Element | null)?.closest?.<HTMLElement>(
        "[data-scroll]",
      );
      if (inner && canScroll(inner, d)) return;
      const n = floorRef.current + d;
      if (n < 0 || n > 3) return;
      wheelAt.current = t;
      go(n as Floor);
    };
    const onKey = (e: KeyboardEvent) => {
      // the sheet has its own Esc, and the floors wait behind it
      if (sheetRef.current?.open) return;
      const open = store.getState().tabs.length > 0;
      if (e.key === "Escape" && open) {
        closeAll();
        return;
      }
      if (open || (e.key !== "PageDown" && e.key !== "PageUp")) return;
      const n = floorRef.current + (e.key === "PageDown" ? 1 : -1);
      if (n < 0 || n > 3) return;
      e.preventDefault();
      go(n as Floor);
    };
    let touch: {
      x: number;
      y: number;
      t: number;
      top: boolean;
      bottom: boolean;
    } | null = null;
    const onTouchStart = (e: TouchEvent) => {
      const p = e.touches[0];
      const el = e.target as Element | null;
      if (
        e.touches.length !== 1 ||
        !p ||
        el?.closest?.(
          ".win,.panic,.dice,.more,.eclipse,.moon,.bowl,.md-boot,.boot",
        )
      ) {
        touch = null;
        return;
      }
      const s = scroller();
      touch = {
        x: p.clientX,
        y: p.clientY,
        t: performance.now(),
        top: !canScroll(s, -1),
        bottom: !canScroll(s, 1),
      };
    };
    const onTouchEnd = (e: TouchEvent) => {
      const s = touch;
      touch = null;
      const p = e.changedTouches[0];
      if (!s || !p || getAlba()?.cat.state === "held") return;
      const dx = p.clientX - s.x;
      const dy = p.clientY - s.y;
      if (performance.now() - s.t > 700) return;
      if (Math.abs(dy) < 60 || Math.abs(dy) < Math.abs(dx) * 1.5) return;
      // Swipe up = move down a floor (like scrolling), unless the floor's
      // own list still had room to scroll that way when the finger landed.
      const d = dy < 0 ? 1 : -1;
      if ((d > 0 && !s.bottom) || (d < 0 && !s.top)) return;
      if (store.getState().tabs.length) return;
      const n = floorRef.current + d;
      if (n < 0 || n > 3) return;
      go(n as Floor);
    };
    addEventListener("wheel", onWheel, { passive: true });
    addEventListener("keydown", onKey);
    addEventListener("touchstart", onTouchStart, { passive: true });
    addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      removeEventListener("wheel", onWheel);
      removeEventListener("keydown", onKey);
      removeEventListener("touchstart", onTouchStart);
      removeEventListener("touchend", onTouchEnd);
    };
  }, [closeAll, go, store]);

  /* someone looked away (play.js visibilitychange) */
  useEffect(() => {
    let saved = document.title;
    const onVis = () => {
      if (document.hidden) {
        saved = document.title;
        document.title = copy.chrome.tabHidden;
      } else document.title = saved;
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [copy.chrome.tabHidden]);

  /* ── Alba's surfaces and the window ── */
  const tabsOpen = useStore(store, (s) => s.tabs.length > 0);
  const pos = useStore(store, (s) => s.pos);
  const pawIn = useStore(store, (s) => s.pawIn);
  const activeRead = useStore(store, (s) => {
    const t = activeTab(s);
    return !!(t?.kind === "route" && t.href && views.routes[t.href]?.read);
  });
  useEffect(() => {
    const st = stage;
    if (!st) return;
    if (!tabsOpen) {
      st.surfaces.setWindow(null);
      return;
    }
    const r = frameRect(vp.w, vp.h, activeRead, vp.small);
    const left = pos && !vp.small ? pos.left : r.left;
    const top = pos && !vp.small ? pos.top : r.top;
    // She sits where the top bar has nothing to press, if the window is there.
    const right = left + r.width;
    const bar = vp.small ? null : barGap();
    const seat = bar && {
      left: Math.max(left, bar.left),
      right: Math.min(right, bar.right),
    };
    st.surfaces.setWindow({
      key: "frame",
      left,
      right,
      seat: seat && seat.right - seat.left >= CAT_W ? seat : undefined,
      top,
      bottom: top + r.height,
      el: frameRef.current,
    });
  }, [stage, tabsOpen, pos, activeRead, vp.w, vp.h, vp.small]);
  useEffect(() => {
    if (!pawIn) return;
    const t = setTimeout(
      () => bus.emit("layout", {}),
      reducedMotion.get() ? 0 : 520,
    );
    return () => clearTimeout(t);
  }, [pawIn]);
  useEffect(() => {
    tryFocus();
  });

  /* ── bus: status line, world, rooms, quake, train, moon ── */
  useBusEvent("say", ({ text }) => setSay(text));
  useBusEvent("cat", ({ name }) => {
    const line = (copy.alba.events as Record<string, string | undefined>)[name];
    if (line) setSay(line);
    if (name === "pet" && viewport.get().small) setPlaying(true);
  });
  useBusEvent("open", ({ id }) => {
    if (questIds.has(id) || id === "friend")
      setLit((l) => (l.has(id) ? l : new Set(l).add(id)));
  });
  useBusEvent("world", ({ level, was }) => {
    const tip = copy.world.tips[level - 1];
    if (tip && level > was) setSay(tip);
    if (level === 5 && was < 5) {
      rooms.forEach((r, i) =>
        setTimeout(
          () => setLit((l) => (l.has(r.key) ? l : new Set(l).add(r.key))),
          i * 90,
        ),
      );
      bus.emit("alba:trick", {});
    } else if (level === 5) setLit(new Set(rooms.map((r) => r.key)));
    if (level === 0) setLit(new Set());
  });
  useBusEvent("calm", ({ calm }) =>
    setToy(calm || viewport.get().small ? "nap" : "laser"),
  );
  /* back (or a link) moved the page under the open sheet */
  useEffect(() => sheetRef.current?.close(), [pathname]);
  const quake = () => {
    qa(".f1 .hero, .pile").forEach((e) => {
      e.classList.remove("quake");
      void (e as HTMLElement).offsetWidth;
      e.classList.add("quake");
    });
    if (floorRef.current === 1) stageRef.current?.kickAll(1.3);
  };
  useBusEvent("quake", quake);
  /* P-DEC-11: Alba's shout shakes the floors a little */
  useBusEvent("shout", () => {
    const t = q<HTMLElement>(".tower");
    if (!t || reducedMotion.get()) return;
    t.classList.remove("shout-shake");
    void t.offsetWidth;
    t.classList.add("shout-shake");
  });
  useBusEvent("router", quake);
  useBusEvent("rmrf", quake);
  const trainHit = useRef({ hit: new Set<Element>(), flip: false });
  useBusEvent("train", (t) => {
    const s = trainHit.current;
    if (t.x > innerWidth - 20) {
      s.hit.clear();
      s.flip = false;
    }
    const st = stageRef.current;
    if (!st) return;
    if (floorRef.current === 1) {
      qa<HTMLElement>(".f1 .word").forEach((l) => {
        if (s.hit.has(l)) return;
        const r = l.getBoundingClientRect();
        if (r.left < t.x + 40 && r.right > t.x - 30 && t.x < innerWidth) {
          s.hit.add(l);
          if (r.bottom > t.y - 60 || Math.random() < 0.4) st.kick(l, -420, 620);
        }
      });
    }
    if (!s.flip && t.x < st.cat.x + 90) {
      s.flip = true;
      st.cat.trick();
    }
  });
  useBusEvent("moon", () => {
    go(0);
    setSay(copy.status.adOnMoon);
  });
  useBusEvent("lab-run", ({ cmd }) => {
    if (cmd === "sl") go(1, { quiet: true });
  });

  /* ── Alba (geometry from v2-b-wild.html, read live) ── */
  /** The bottom nav's top edge (it grows by the phone's safe area). */
  const navRef = useRef({ h: 0, y: 0 });
  const navTop = (h: number) => {
    const m = navRef.current;
    if (m.h !== h) {
      const y = q(".botnav")?.getBoundingClientRect().top;
      navRef.current = { h: y ? h : 0, y: y || h - 64 };
    }
    return navRef.current.y;
  };
  const [geo] = useState(() => ({
    unit: () => {
      const s = floorRef.current;
      const { small, h } = viewport.get();
      // phones: small enough to sleep under the Desk's words
      return small
        ? Math.min(1.6, Math.max(1, h / 530))
        : s === 2
          ? Math.min(1.6, Math.max(1.2, h / 600))
          : Math.min(2.2, Math.max(1.7, h / 420));
    },
    floor: () => {
      const s = floorRef.current;
      const { small, h } = viewport.get();
      if (small) return navTop(h) - (s === 0 ? 66 : 0);
      return h - 58 - (s === 0 ? 66 : s > 1 ? (s === 3 ? 18 : 26) : 0);
    },
    floorX: () => besideWords(floorRef.current),
    bowlX: () => {
      const { small, w } = viewport.get();
      // beside the words she sleeps where they end: the bowl goes to the edge
      if (small) return besideWords(floorRef.current) ? w - 56 : 48;
      return w * (floorRef.current === 2 ? 0.5 : 0.56);
    },
    bowlShow: () => floorRef.current === 1,
    low: () => floorRef.current === 2,
  }));

  const onStage = (s: AlbaStage | null) => {
    stageRef.current = s;
    setStage(s);
    if (!s) return;
    s.mode(toy);
    const letters = [
      ...(heroRef.current?.querySelectorAll<HTMLElement>(".word") ?? []),
    ];
    s.setProps(letters);
    const l1 = line1Ref.current;
    if (l1)
      s.surfaces.addLedge(
        "line1",
        () => {
          if (floorRef.current !== 1 || viewport.get().small) return null;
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
    // only the far side of each room: the near side has words on it
    qa<HTMLElement>(".f2 .room").forEach((el) => {
      s.surfaces.addLedge(
        `room-${el.dataset.room ?? ""}`,
        () => {
          if (floorRef.current !== 2) return null;
          const r = el.getBoundingClientRect();
          return { x1: r.left + r.width * 0.42, x2: r.right, y: r.bottom - 10 };
        },
        [el],
      );
    });
    s.surfaces.addLedge("pile", () => {
      if (floorRef.current !== 3) return null;
      const t = q(".f3 .pile li:not(.off)");
      if (!t) return null;
      const r = t.getBoundingClientRect();
      const small = viewport.get().small;
      return {
        x1: r.left + r.width * (small ? 0.3 : 0.5),
        x2: r.right - 10,
        y: r.top + 4,
      };
    });
    if (floorRef.current === 3) {
      setTimeout(
        () => {
          const pile = q(".pile");
          if (!pile || floorRef.current !== 3) return;
          const r = pile.getBoundingClientRect();
          s.cat.x = r.left + r.width * 0.78;
          s.enter(true);
        },
        reducedMotion.get() ? 0 : 700,
      );
    }
  };

  /* ── what views and P5/P6 code can reach ── */
  const wm = useMemo<WindowsApi>(
    () => ({
      store,
      views,
      activate,
      closeTab,
      closeAll: () => closeAll(),
      openApp,
    }),
    [store, views, activate, closeTab, closeAll, openApp],
  );
  const shellApi = useMemo<ShellApi>(
    () => ({
      copy,
      catalog,
      loot,
      go: (n, o) => go(n, { quiet: o?.quiet }),
      printCv: () => {
        const root = rootRef.current;
        root?.classList.add("print-cv");
        print();
        setTimeout(() => root?.classList.remove("print-cv"), 500);
      },
      resetProgress: () => {
        meterRef.current?.reset();
        useGame.getState().reset();
        bus.emit("calm", { calm: false });
        getAlba()?.recoat("tabby");
      },
    }),
    [copy, catalog, loot, go],
  );
  useEffect(() => {
    setShellBridge({
      openRoute: (href) => nav(href, "push"),
      openApp: (app) => openApp(app),
      closeWindow: () => closeAll(),
      go: (n, o) => go(n, { quiet: o?.quiet, navigate: o?.navigate }),
      floor: () => floorRef.current,
      world: () => meterRef.current,
      setToy,
    });
    return () => setShellBridge(null);
  }, [nav, openApp, closeAll, go, setToy]);

  const activeNav = useStore(store, (s) => {
    const t = activeTab(s);
    if (!t || s.closing || t.kind !== "route" || !t.href) return null;
    return views.routes[t.href]?.nav ?? null;
  });

  const { chrome } = copy;
  const meterFn = () => meterRef.current;
  /* phones: Alba lives on the Roof and the Desk. Over a window or the rooms
     she would only sit on words, as she would on the Lab's posts at any size. */
  const albaAway =
    (phone && (tabsOpen || floor > 1)) || (floor === 3 && !tabsOpen);
  useEffect(() => stage?.away(albaAway), [stage, albaAway]);
  /** Phones: her meal is served where she is. */
  const feedHere = () => {
    if (store.getState().tabs.length) closeAll();
    go(1);
    void feedAlba();
  };
  const openLoot = () => {
    if (!store.getState().tabs.length)
      openerRef.current = document.activeElement;
    nav("/inventory", "push");
  };
  const windowOpen = useCallback(() => {
    const s = store.getState();
    return s.tabs.length > 0 && !s.closing;
  }, [store]);

  return (
    <ShellContext value={shellApi}>
      <WindowsContext value={wm}>
        <div
          ref={rootRef}
          className={toy === "laser" ? "os laser" : "os"}
          data-scene={floor}
        >
          <TopBar
            chrome={chrome}
            current={activeNav}
            language={copy.ui.language}
            localeLinks={localeLinks}
          />
          <LazySky
            moon={false}
            moonX={0.74}
            horizon={0.8875}
            clear={() => heroRef.current?.getBoundingClientRect() ?? null}
          />
          <LazyMoon active={floor <= 1} copy={copy.dice} />
          {/* The window comes first in the document and in <main>, so on a
              reading route the article is the page's main content and is
              read before the rooms. Window and tower are both fixed, and
              the window's z-index sets their stacking, so the order changes
              nothing on screen. */}
          <main className="os-main">
            <WindowHost
              frameRef={frameRef}
              labels={{
                tabs: chrome.window.tabsLabel,
                close: chrome.window.close,
                closeTab: chrome.window.closeTab,
                short: copy.ui.phone.close,
              }}
              renderApp={(id) => {
                const App = APP_PANES[id as AppId];
                return App ? <App /> : null;
              }}
            >
              {children}
            </WindowHost>
            <div className="tower">
              <section
                className="floor f0"
                aria-label={chrome.floors.roof.section}
                inert={floor !== 0}
              >
                <Roof
                  copy={copy.roof}
                  wall={copy.wall}
                  casper={copy.casper}
                  onThrow={() => void throwDie()}
                  onProject={(el) => openApp("adforge", el)}
                />
              </section>
              <section
                className="floor f1"
                aria-label={chrome.floors.desk.section}
                inert={floor !== 1}
              >
                <Desk
                  copy={copy}
                  toy={toy}
                  onToy={(m) => {
                    setToy(m);
                    // phones: back to her nap, and the toys go away
                    if (phone && m === "nap") {
                      flushSync(() => setPlaying(false));
                      rootRef.current
                        ?.querySelector<HTMLElement>(".alba-toys")
                        ?.focus();
                    }
                  }}
                  heroRef={heroRef}
                  line1Ref={line1Ref}
                  say={say}
                  playing={playing}
                  onPlay={() => {
                    // the button gives way to the toys, and so does focus
                    flushSync(() => setPlaying(true));
                    rootRef.current
                      ?.querySelector<HTMLElement>(
                        '#alba-toys [aria-pressed="true"]',
                      )
                      ?.focus();
                  }}
                />
              </section>
              <section
                className="floor f2"
                aria-label={chrome.floors.dungeon.section}
                inert={floor !== 2}
              >
                <Dungeon
                  rooms={rooms}
                  lit={lit}
                  heading={copy.dungeonHeading}
                  onDoor={(el) => openApp("friend", el)}
                />
              </section>
              <section
                className="floor f3"
                aria-label={chrome.floors.lab.section}
                inert={floor !== 3}
              >
                <div className="scroll">{lab}</div>
              </section>
            </div>
          </main>
          <nav className="lift" aria-label={chrome.floorsLabel} data-quiet="">
            {LIFT.map((f, k) => (
              <button
                key={f.key}
                type="button"
                aria-label={chrome.floors[f.key].lift}
                aria-current={floor === k}
                onClick={() => go(k as Floor)}
              >
                <PixelIcon name={f.icon} />
                <span>{chrome.floors[f.key].lift}</span>
              </button>
            ))}
          </nav>
          <BotNav
            chrome={chrome}
            current={activeNav}
            more={copy.ui.phone.more}
            onMore={() => sheetRef.current?.showModal()}
          />
          <MoreSheet
            sheetRef={sheetRef}
            copy={copy}
            floor={tabsOpen ? null : floor}
            total={loot.length}
            onFloor={(n) => {
              if (n !== floorRef.current) go(n);
              else if (store.getState().tabs.length) closeAll();
            }}
            tools={[
              {
                icon: "bowl",
                label: chrome.strip.feed.full,
                onClick: feedHere,
              },
              {
                icon: "d20",
                label: chrome.strip.roll.full,
                onClick: () => void throwDie(),
              },
              {
                icon: "adforge",
                label: chrome.strip.forge.full,
                onClick: () => openApp("adforge"),
              },
              {
                icon: "terminal",
                label: chrome.strip.terminal.full,
                onClick: () => openApp("terminal"),
              },
              {
                icon: "loot",
                label: chrome.strip.loot.full,
                onClick: openLoot,
              },
              {
                icon: "paw",
                label: copy.tour.restart,
                onClick: () => bus.emit("tour", {}),
              },
            ]}
            world={
              <WorldMeter
                copy={copy.world}
                hints={copy.ui.world}
                meter={meterFn}
                className="w-sheet"
              />
            }
          />
          <div className="crt" />
          <Strip
            copy={chrome.strip}
            total={loot.length}
            world={
              <WorldMeter
                copy={copy.world}
                hints={copy.ui.world}
                meter={meterFn}
                className="w-strip"
              />
            }
            onFeed={() => void feedAlba()}
            onRoll={() => void throwDie()}
            onForge={(el) => openApp("adforge", el)}
            onTerminal={(el) => openApp("terminal", el)}
            onLoot={openLoot}
            tourLabel={copy.tour.restart}
            onTour={() => bus.emit("tour", {})}
          />
          <LazyAlba
            unit={geo.unit}
            floor={geo.floor}
            floorX={geo.floorX}
            bowlX={geo.bowlX}
            bowlShow={geo.bowlShow}
            low={geo.low}
            at={0.62}
            dir={-1}
            onStage={onStage}
            bowlLabel={copy.alba.feeding.bowlLabel}
            feedingCopy={copy.feeding}
            mrrowText={copy.alba.classic.doubleClick}
            hissText={copy.alba.classic.angry}
            puffs={{
              z: copy.alba.puffs.sleep,
              prrr: copy.alba.puffs.purr[0],
              mrrp: copy.alba.puffs.purr[1] ?? copy.alba.puffs.purr[0],
              hss: copy.alba.puffs.hiss,
              nom: copy.alba.puffs.nom,
              bonk: copy.alba.puffs.bonk,
              "•": copy.alba.puffs.kibble,
            }}
          />
          <LootToast loot={loot} copy={copy.loot} />
          <TourHost
            copy={copy.tour}
            arrived={classifyPath(boot.path).kind === "floor"}
            ready={ready.promise}
            windowOpen={windowOpen}
            puff={copy.alba.puffs.purr[1] ?? copy.alba.puffs.purr[0] ?? ""}
          />
          <LazyDiceLayer copy={copy.dice} />
          <LazyReboot
            line1={copy.reboot.line1}
            line2={copy.reboot.line2}
            name={copy.reboot.name}
          />
          <BootOverlay
            skip={boot.skip}
            name={copy.boot.barName}
            label={copy.boot.label}
          />
        </div>
      </WindowsContext>
    </ShellContext>
  );
}
