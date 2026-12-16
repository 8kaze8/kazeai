"use client";

import { useDeferredValue, useEffect, useState, type ReactNode } from "react";
import { useWatch } from "react-hook-form";
import type { ContentLocale } from "@/content/common";
import { previewMarkdown } from "@/server/actions/markdown";
import { TextField } from "../form/fields";
import { cx } from "../primitives";

type Shown = { source: string; body: ReactNode; note: string };

/**
 * The live preview, rendered by the site's own markdown pipeline on the
 * server (server/markdown via the `previewMarkdown` action), so what the
 * admin sees is what the reading view will show: same sanitizer, same
 * directives, same code colours. Requests are debounced; a stale answer
 * never replaces a newer one.
 */
export function MarkdownPreview({
  source,
  locale = "en",
}: {
  source: string;
  locale?: ContentLocale;
}) {
  const deferred = useDeferredValue(source);
  const [shown, setShown] = useState<Shown | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!deferred.trim()) return;
    let live = true;
    const id = setTimeout(() => {
      previewMarkdown({ source: deferred, locale }).then(
        (r) => {
          if (!live) return;
          if (!r.ok) {
            setError(r.error);
            return;
          }
          setError(null);
          setShown({
            source: deferred,
            body: r.body,
            note: `${r.words} words, about ${r.minutes} min, ${r.chapters} chapters`,
          });
        },
        () => {
          if (live) setError("The preview could not be rendered.");
        },
      );
    }, 250);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [deferred, locale]);

  if (!deferred.trim()) {
    return <p className="text-sm text-muted">Nothing to preview.</p>;
  }
  return (
    <div className="flex flex-col gap-2" aria-busy={shown?.source !== deferred}>
      {error ? (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      ) : null}
      {shown ? (
        <>
          <div className="admin-prose text-sm leading-relaxed text-ink">
            {shown.body}
          </div>
          <p className="text-[11px] text-muted">{shown.note}</p>
        </>
      ) : (
        <p className="text-sm text-muted">Rendering…</p>
      )}
    </div>
  );
}

type Mode = "write" | "split" | "preview";

/** Markdown textarea with a live preview (side by side on wide screens). */
export function MarkdownField({
  name,
  label,
  hint,
  max,
  empty = "string",
  locale,
}: {
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  max?: number;
  empty?: "string" | "null";
  /** The language being edited (directive labels, chart numbers). */
  locale?: ContentLocale;
}) {
  const [mode, setMode] = useState<Mode>("split");
  const value: unknown = useWatch({ name });
  const source = typeof value === "string" ? value : "";
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div
        role="group"
        aria-label="Editor layout"
        className="flex gap-1 self-end text-[11px]"
      >
        {(["write", "split", "preview"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={cx(
              "rounded px-2 py-0.5 capitalize",
              mode === m
                ? "bg-raised text-accent"
                : "text-muted hover:text-ink",
            )}
          >
            {m}
          </button>
        ))}
      </div>
      <div
        className={cx(
          "grid min-w-0 gap-3",
          mode === "split" && "lg:grid-cols-2",
        )}
      >
        <div className={cx("min-w-0", mode === "preview" && "hidden")}>
          <TextField
            name={name}
            label={label}
            hint={hint}
            max={max}
            multiline
            rows={14}
            mono
            empty={empty}
          />
        </div>
        {mode !== "write" ? (
          <div
            aria-label="Preview"
            className="min-w-0 max-h-[32rem] overflow-y-auto rounded-md border border-line bg-bg/50 p-3"
          >
            <MarkdownPreview source={source} locale={locale} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
