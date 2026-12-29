"use client";
/**
 * The one window (wm.js): a cat head with ears, eyes that follow the
 * pointer, ear-coloured tabs and a paw-print reading meter. Route content
 * (the current page, rendered on the server) is the body of its tab; app
 * tabs (terminal, Ad Forge, …) render their own panes next to it.
 *
 * Non-modal on purpose (`role="dialog"`, no `aria-modal`): the prototype's
 * nav, lift, tool strip, moon and Alba all stay usable while a window is
 * open, and Alba must be able to sit on top of it (z 1050), which the
 * `<dialog>` top layer would not allow.
 */
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { fill } from "@/content/fill";
import { reducedMotion, viewport } from "@/engine/signals";
import { useSignal } from "@/features/os/ui/hooks";
import { PixelIcon } from "@/features/os/ui/PixelIcon";
import { clampDrag, clampResize, LOW_MAX, MOBILE_RISE } from "../model/frame";
import { activeTab, cycleTab, type Tab } from "../model/tabs";
import { isAppId, viewForHref, type ViewMeta } from "../model/views";
import { useWindows, useWindowsApi } from "./context";

/** The ear (wm.js `EAR`). */
function Ear({ side }: { side: "l" | "r" }) {
  return (
    <svg className={`ear ${side}`} viewBox="0 0 44 28" aria-hidden="true">
      <path d="M0 28V20H4V12H8V6H12V0H20V4H26V8H32V14H38V20H44V28Z" />
      <path d="M12 28V20H16V14H22V18H26V22H30V28Z" />
    </svg>
  );
}

/** Alba's striped arm and paw pushing the window in (v2-b-wild.html). */
function Arm() {
  return (
    <svg
      className="arm"
      viewBox="0 0 310 52"
      preserveAspectRatio="xMinYMid slice"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path fill="#25f4f4" d="M10 4h16V0h284v52H26v-4H10v-4H4v-8H0V16h4V8h6z" />
      <path
        fill="#05090a"
        d="M12 6h16V2h282v48H28v-4H12v-4H6v-8H2V18h4v-8h6z"
      />
      <path fill="#7b5c34" d="M60 5h250v42H60z" />
      <path
        fill="#1c130c"
        d="M96 5h12v30H96zM130 5h12v22h-12zM164 5h12v34h-12zM198 5h12v24h-12zM232 5h12v34h-12zM266 5h12v26h-12z"
      />
      <path
        fill="#f4fbf6"
        d="M14 9h16V5h42v10h6v22h-6v10H30v-4H14v-4H8v-8H5V20h3v-8h6z"
      />
      <path fill="#1c130c" d="M8 19h14v2H8zM8 31h14v2H8z" />
      <path fill="#1fbfae" d="M30 43h280v4H30z" />
    </svg>
  );
}

const PAWS = 14;

/** The visible pane for a view id (hidden routes stay in the DOM). */
export function findPane(id: string): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>(
    `.fr-body [data-pane="${CSS.escape(id)}"]`,
  );
  for (const el of all) {
    if (el.checkVisibility ? el.checkVisibility() : el.offsetParent) return el;
  }
  return null;
}

export interface WindowHostProps {
  /** The current route's content (a `<Pane>`, or nothing on floor routes). */
  children: ReactNode;
  /** Panes of the app tabs, by app id. */
  renderApp: (id: string) => ReactNode;
  labels: { tabs: string; close: string; closeTab: string };
  /** Ref to the frame element (Alba bonks into it). */
  frameRef: React.RefObject<HTMLElement | null>;
  /** Phones: how far (px) a post's window has risen with the reading. */
  onRise: (px: number) => void;
}

export function WindowHost({
  children,
  renderApp,
  labels,
  frameRef,
  onRise,
}: WindowHostProps) {
  const api = useWindowsApi();
  const { views } = api;
  const tabs = useWindows((s) => s.tabs);
  const activeId = useWindows((s) => s.activeId);
  const closing = useWindows((s) => s.closing);
  const pawIn = useWindows((s) => s.pawIn);
  const pos = useWindows((s) => s.pos);
  const vp = useSignal(viewport);
  const still = useSignal(reducedMotion);
  const tabsEl = useRef<HTMLDivElement>(null);
  const [paws, setPaws] = useState(PAWS);
  const [armDone, setArmDone] = useState(0);
  const arm = !still && pawIn > 0 && pawIn !== armDone;

  const metaOf = (t: Tab): ViewMeta =>
    t.kind === "app" && t.app
      ? views.apps[t.app]
      : viewForHref(views, t.href ?? "");
  const current = tabs.find((t) => t.id === activeId) ?? null;
  const meta = current ? metaOf(current) : null;
  const open = tabs.length > 0;

  /* the paw-print meter follows the active pane's scroll; on phones a post's
     window rises with it (.frame.read in shell.css) */
  const measurePaws = () => {
    const p = activeId ? findPane(activeId) : null;
    const up =
      p && meta?.read && vp.small
        ? Math.max(0, Math.min(MOBILE_RISE, p.scrollTop))
        : 0;
    frameRef.current?.style.setProperty("--up", `${up}px`);
    // no room above a post on a phone on its side: Alba leaves at once
    const low = !!meta?.read && !vp.small && vp.h <= LOW_MAX;
    onRise(low ? MOBILE_RISE : up);
    if (!p) return;
    const m = p.scrollHeight - p.clientHeight;
    setPaws(m < 8 ? PAWS : Math.round((p.scrollTop / m) * PAWS));
  };
  useEffect(() => {
    const id = requestAnimationFrame(measurePaws);
    return () => cancelAnimationFrame(id);
  });
  useEffect(() => {
    const f = frameRef.current;
    if (!f) return;
    const onScroll = () => measurePaws();
    f.addEventListener("scroll", onScroll, { capture: true, passive: true });
    addEventListener("resize", onScroll);
    /* a pane shown again keeps its scroll without a scroll event */
    const body = f.querySelector(".fr-body");
    const shown = new ResizeObserver(onScroll);
    const watch = () => {
      for (const el of body?.children ?? []) shown.observe(el);
    };
    const added = new MutationObserver(watch);
    if (body) added.observe(body, { childList: true });
    watch();
    return () => {
      added.disconnect();
      shown.disconnect();
      f.removeEventListener("scroll", onScroll, { capture: true });
      removeEventListener("resize", onScroll);
    };
  });

  /* the active tab scrolls into view (wm.js show) */
  useLayoutEffect(() => {
    const list = tabsEl.current;
    const el = activeId
      ? list?.querySelector<HTMLElement>(`[data-tab="${CSS.escape(activeId)}"]`)
      : null;
    if (list && el) list.scrollLeft = el.offsetLeft - 40;
  }, [activeId, tabs.length]);

  /* Alba pushes a new window in (not under reduced motion) */
  useEffect(() => {
    if (!arm) return;
    const t = setTimeout(() => setArmDone(pawIn), 920);
    return () => clearTimeout(t);
  }, [arm, pawIn]);

  /* the eyes follow the pointer anywhere on the page */
  useEffect(() => {
    if (!open) return;
    const onMove = (e: PointerEvent) => {
      const f = frameRef.current;
      const eyes = f?.querySelector(".eyes");
      if (!f || !eyes) return;
      const i = eyes.getBoundingClientRect();
      const dx = e.clientX - i.left - i.width / 2;
      const dy = e.clientY - i.top - 10;
      const l = Math.max(60, Math.hypot(dx, dy));
      f.style.setProperty("--ex", (dx / l).toFixed(2));
      f.style.setProperty("--ey", (dy / l).toFixed(2));
    };
    addEventListener("pointermove", onMove, { passive: true });
    return () => removeEventListener("pointermove", onMove);
  }, [open, frameRef]);

  /* a dragged window is re-clamped when the viewport changes */
  useEffect(() => {
    const s = api.store.getState();
    if (!s.pos || vp.small) return;
    const f = frameRef.current;
    const width = f?.offsetWidth ?? 0;
    const next = clampResize(s.pos.left, s.pos.top, width, vp.w, vp.h);
    if (next.left !== s.pos.left || next.top !== s.pos.top)
      api.store.setState({ pos: next });
  }, [vp.w, vp.h, vp.small, api.store, frameRef]);

  /* drag by the top bar (desktop, not from buttons) */
  const onBarDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const f = frameRef.current;
    if (!f || viewport.get().small) return;
    if ((e.target as Element).closest("button")) return;
    const bar = e.currentTarget;
    const r = f.getBoundingClientRect();
    const dx = e.clientX - r.left;
    const dy = e.clientY - r.top;
    bar.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const { w, h } = viewport.get();
      api.store.setState({
        pos: clampDrag(ev.clientX - dx, ev.clientY - dy, r.width, w, h),
      });
    };
    const up = () => {
      bar.removeEventListener("pointermove", move);
      bar.removeEventListener("pointerup", up);
      bar.removeEventListener("pointercancel", up);
    };
    bar.addEventListener("pointermove", move);
    bar.addEventListener("pointerup", up);
    bar.addEventListener("pointercancel", up);
  };

  /* roving tablist: arrows cycle (wrapping), Delete closes the current tab */
  const onTabsKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const s = api.store.getState();
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (d) {
      e.preventDefault();
      const t = cycleTab(s, d);
      if (!t) return;
      api.activate(t.id, false);
      tabsEl.current
        ?.querySelector<HTMLElement>(`#tab-${CSS.escape(t.id)}`)
        ?.focus();
    }
    if (e.key === "Delete") {
      const cur = activeTab(s);
      if (cur) api.closeTab(cur.id);
    }
  };

  const style = {
    "--acc": `var(--${meta?.accent ?? "cyan"})`,
    ...(pos && !vp.small ? { left: pos.left, top: pos.top } : null),
  } as CSSProperties;

  const cls = [
    "win",
    "top",
    "frame",
    meta?.read ? "read" : "",
    closing ? "bye" : "",
    arm ? "paw-in" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      ref={frameRef}
      className={cls}
      role="dialog"
      aria-label={meta?.title}
      data-id={current?.id}
      data-app={current?.kind === "app" ? "" : undefined}
      hidden={!open}
      style={style}
    >
      <Ear side="l" />
      <Ear side="r" />
      <div className="fr-top" onPointerDown={onBarDown}>
        <div
          ref={tabsEl}
          className="tabs"
          role="tablist"
          aria-label={labels.tabs}
          onKeyDown={onTabsKey}
        >
          {tabs.map((t) => {
            const m = metaOf(t);
            const on = t.id === activeId;
            return (
              <div
                key={t.id}
                className={on ? "tab on" : "tab"}
                role="presentation"
                data-tab={t.id}
                style={{ "--acc": `var(--${m.accent})` } as CSSProperties}
              >
                <button
                  type="button"
                  role="tab"
                  id={`tab-${t.id}`}
                  aria-controls={`pane-${t.id}`}
                  aria-selected={on}
                  tabIndex={on ? 0 : -1}
                  onClick={() => api.activate(t.id)}
                >
                  <PixelIcon name={m.icon} />
                  <span className="tl-n">{m.title}</span>
                </button>
                <button
                  type="button"
                  className="tx"
                  tabIndex={-1}
                  aria-label={fill(labels.closeTab, { title: m.title })}
                  onClick={() => api.closeTab(t.id)}
                >
                  <PixelIcon name="x" />
                </button>
              </div>
            );
          })}
        </div>
        <span className="eyes" aria-hidden="true">
          <i />
          <i />
        </span>
        <button
          type="button"
          className="fr-x"
          aria-label={labels.close}
          onClick={() => api.closeAll()}
        >
          <PixelIcon name="x" />
        </button>
      </div>
      <div className="fr-body">
        {children}
        {tabs
          .filter((t) => t.kind === "app" && t.app && isAppId(t.app))
          .map((t) => (
            <div
              key={t.id}
              className={`win-body pane pane-${t.id}`}
              id={`pane-${t.id}`}
              data-pane={t.id}
              role="tabpanel"
              aria-labelledby={`tab-${t.id}`}
              tabIndex={-1}
              hidden={t.id !== activeId}
            >
              {renderApp(t.id)}
            </div>
          ))}
      </div>
      <div className="fr-paws" aria-hidden="true">
        {Array.from({ length: PAWS }, (_, i) => (
          <PixelIcon key={i} name="paw" className={i < paws ? "on" : ""} />
        ))}
      </div>
      {arm ? <Arm /> : null}
    </section>
  );
}
