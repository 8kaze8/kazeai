"use client";

import { Button } from "@/features/admin/ui/primitives";

/** A failed admin read (database down, a row that no longer validates…). */
export default function AdminError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex max-w-2xl flex-col gap-3 rounded-lg border border-danger/50 bg-surface p-4"
    >
      <h1 className="text-base font-semibold text-danger">
        This page could not load.
      </h1>
      <p className="text-sm text-muted">
        Nothing was changed. The details are in the server log
        {error.digest ? (
          <>
            {" "}
            (digest <code className="font-mono">{error.digest}</code>)
          </>
        ) : null}
        .
      </p>
      <div>
        <Button variant="primary" onClick={() => retry()}>
          Try again
        </Button>
      </div>
    </div>
  );
}
