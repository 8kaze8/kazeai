"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import type { ActionResult } from "../model/result";
import { Button } from "./primitives";
import { useToast } from "./providers";

/**
 * A destructive action behind a native modal dialog (focus is trapped and
 * Escape cancels; nothing to re-implement).
 */
export function ConfirmButton<T>({
  label,
  title,
  body,
  confirmLabel = "Delete",
  run,
  onDone,
  small = true,
  success = "Deleted.",
}: {
  label: ReactNode;
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  run(): Promise<ActionResult<T>>;
  onDone?(data: T): void;
  small?: boolean;
  success?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [pending, setPending] = useState(false);
  const toast = useToast();

  const confirm = async () => {
    setPending(true);
    try {
      const result = await run();
      if (result.ok) {
        dialog.current?.close();
        toast.ok(success);
        onDone?.(result.data);
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("The request did not reach the server. Try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <Button
        variant="danger"
        small={small}
        onClick={() => dialog.current?.showModal()}
      >
        {label}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg border border-line bg-surface p-0 text-ink"
      >
        <div className="flex flex-col gap-3 p-4">
          <h2 id={titleId} className="text-base font-semibold">
            {title}
          </h2>
          <div className="text-sm text-muted">{body}</div>
          <div className="flex justify-end gap-2">
            <Button
              autoFocus
              onClick={() => dialog.current?.close()}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={confirm} disabled={pending}>
              {pending ? "Working…" : confirmLabel}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
