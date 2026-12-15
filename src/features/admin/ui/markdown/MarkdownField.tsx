"use client";

import { useDeferredValue, useState, type ReactNode } from "react";
import { useWatch } from "react-hook-form";
import { TextField } from "../form/fields";
import { cx } from "../primitives";
import { renderSimpleMarkdown } from "./simpleMarkdown";

/**
 * The preview seam. Today: the admin's simple, safe renderer. When P7's
 * `renderMarkdown` (src/server/markdown) exists, render through it here
 * (e.g. a debounced server action returning its React output) so the
 * preview matches the site exactly. Nothing else needs to change.
 */
export function MarkdownPreview({ source }: { source: string }) {
  const deferred = useDeferredValue(source);
  return (
    <div className="admin-prose flex flex-col gap-3 text-sm leading-relaxed text-ink">
      {deferred.trim() ? (
        renderSimpleMarkdown(deferred)
      ) : (
        <p className="text-muted">Nothing to preview.</p>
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
}: {
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  max?: number;
  empty?: "string" | "null";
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
            <MarkdownPreview source={source} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
