"use client";
/** Small client buttons used inside server-rendered windows. */
import { useShell } from "@/features/os/ui/shell-context";
import { useWindowsApi } from "./context";

/** "Turn around" (404) and any `data-close`: closes the whole window. */
export function CloseWindowButton({
  label,
  className = "btn",
}: {
  label: string;
  className?: string;
}) {
  const wm = useWindowsApi();
  return (
    <button type="button" className={className} onClick={() => wm.closeAll()}>
      {label}
    </button>
  );
}

/** "Print this page" on the CV (P-VIEW-09). */
export function PrintButton({ label }: { label: string }) {
  const shell = useShell();
  return (
    <button type="button" className="btn" onClick={() => shell.printCv()}>
      {label}
    </button>
  );
}
