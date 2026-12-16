"use client";
/**
 * `:cmd[…]` in a post (P-POST-12): the command as inline code with a cyan
 * ▸, a button that opens the terminal and runs it there (`/` opens the
 * palette). Contract: features/terminal/model/run.ts (engine-api §12).
 */
import type { ReactNode } from "react";
import { runInTerminal } from "@/features/terminal/model/run";

export function RunInTerminal({
  cmd,
  title,
  href,
  children,
}: {
  cmd?: string;
  /** "Run it in the terminal". */
  title?: string;
  /** The post's locale-less address (terminal: "Back to the post"). */
  href?: string;
  /** The post's title (set by the pipeline; the terminal doesn't need it). */
  origin?: string;
  children?: ReactNode;
}) {
  if (!cmd) return <code>{children}</code>;
  return (
    <button
      type="button"
      className="cmd"
      title={title}
      data-run={cmd}
      onClick={() => runInTerminal(cmd, href)}
    >
      <code>{children ?? cmd}</code>
    </button>
  );
}
