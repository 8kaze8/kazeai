"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cx } from "./primitives";

/* ── admin base path ───────────────────────────────────────────────────── */

/**
 * "" on the admin host (admin.kazeai.dev/quests), "/admin" elsewhere.
 * Computed on the server (adminHref) and handed down once.
 */
const BaseContext = createContext("/admin");

export function useAdminHref() {
  const base = use(BaseContext);
  return useCallback(
    (path: `/admin${string}`) => base + path.slice("/admin".length) || "/",
    [base],
  );
}

/* ── toasts ────────────────────────────────────────────────────────────── */

type Toast = { id: number; tone: "ok" | "error"; text: string };
type ToastApi = { ok(text: string): void; error(text: string): void };

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const api = use(ToastContext);
  if (!api) throw new Error("useToast outside <AdminProviders>");
  return api;
}

function Toaster({
  toasts,
  dismiss,
}: {
  toasts: Toast[];
  dismiss(id: number): void;
}) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-3 md:items-end md:p-4">
      {/* Two live regions: errors interrupt, successes wait their turn. */}
      <div role="status" aria-live="polite" className="contents">
        {toasts
          .filter((t) => t.tone === "ok")
          .map((t) => (
            <ToastItem key={t.id} toast={t} dismiss={dismiss} />
          ))}
      </div>
      <div role="alert" aria-live="assertive" className="contents">
        {toasts
          .filter((t) => t.tone === "error")
          .map((t) => (
            <ToastItem key={t.id} toast={t} dismiss={dismiss} />
          ))}
      </div>
    </div>
  );
}

function ToastItem({
  toast,
  dismiss,
}: {
  toast: Toast;
  dismiss(id: number): void;
}) {
  return (
    <div
      className={cx(
        "pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-md border px-3 py-2 text-sm shadow-lg",
        "bg-raised",
        toast.tone === "ok"
          ? "border-ok/50 text-ink"
          : "border-danger/60 text-ink",
      )}
      data-toast={toast.tone}
    >
      <span
        aria-hidden="true"
        className={toast.tone === "ok" ? "text-ok" : "text-danger"}
      >
        {toast.tone === "ok" ? "✓" : "!"}
      </span>
      <p className="min-w-0 flex-1 break-words">{toast.text}</p>
      <button
        type="button"
        onClick={() => dismiss(toast.id)}
        className="text-muted hover:text-ink"
        aria-label="Dismiss"
      >
        ×
      </button>
    </div>
  );
}

/* ── unsaved changes guard ─────────────────────────────────────────────── */

type DirtyApi = { set(id: string, dirty: boolean): void };
const DirtyContext = createContext<DirtyApi | null>(null);

/** Registers a form's dirty state with the page-wide guard. */
export function useDirtyGuard(id: string, dirty: boolean) {
  const api = use(DirtyContext);
  useEffect(() => {
    api?.set(id, dirty);
    return () => api?.set(id, false);
  }, [api, id, dirty]);
}

export const UNSAVED_MESSAGE =
  "You have unsaved changes. Leave this page and lose them?";

/* ── provider ──────────────────────────────────────────────────────────── */

export function AdminProviders({
  base,
  children,
}: {
  base: string;
  children: ReactNode;
}) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);

  const dismiss = useCallback(
    (id: number) => setToasts((all) => all.filter((t) => t.id !== id)),
    [],
  );
  const push = useCallback(
    (tone: Toast["tone"], text: string) => {
      const id = ++seq.current;
      setToasts((all) => [...all.slice(-3), { id, tone, text }]);
      window.setTimeout(() => dismiss(id), tone === "ok" ? 4000 : 9000);
    },
    [dismiss],
  );
  const toastApi = useMemo<ToastApi>(
    () => ({ ok: (t) => push("ok", t), error: (t) => push("error", t) }),
    [push],
  );

  const dirty = useRef(new Set<string>());
  const dirtyApi = useMemo<DirtyApi>(
    () => ({
      set: (id, isDirty) => {
        if (isDirty) dirty.current.add(id);
        else dirty.current.delete(id);
      },
    }),
    [],
  );

  useEffect(() => {
    const ac = new AbortController();
    // Closing or reloading the tab.
    window.addEventListener(
      "beforeunload",
      (e) => {
        if (dirty.current.size > 0) e.preventDefault();
      },
      { signal: ac.signal },
    );
    // In-app links (client navigation never fires beforeunload).
    document.addEventListener(
      "click",
      (e) => {
        if (dirty.current.size === 0 || e.defaultPrevented) return;
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
        const target = e.target instanceof Element ? e.target : null;
        const a = target?.closest("a[href]");
        if (!(a instanceof HTMLAnchorElement) || a.target === "_blank") return;
        if (a.origin !== window.location.origin) return;
        if (a.pathname === window.location.pathname) return;
        if (!window.confirm(UNSAVED_MESSAGE)) {
          e.preventDefault();
          e.stopPropagation();
        } else {
          dirty.current.clear();
        }
      },
      { capture: true, signal: ac.signal },
    );
    return () => ac.abort();
  }, []);

  return (
    <BaseContext value={base}>
      <ToastContext value={toastApi}>
        <DirtyContext value={dirtyApi}>
          {children}
          <Toaster toasts={toasts} dismiss={dismiss} />
        </DirtyContext>
      </ToastContext>
    </BaseContext>
  );
}
