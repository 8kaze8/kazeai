/**
 * The body of a route window's tab (wm.js `.win-body.pane`). Rendered by
 * each content page on the server, so the window's text is in the HTML.
 * The tab that labels it is rendered by the window manager.
 */
import type { ReactNode } from "react";
import { PrefsLink } from "@/features/analytics/ui/ConsentProvider";

export function Pane({
  id,
  className,
  children,
}: {
  /** View id: the tab is `tab-<id>`, this pane `pane-<id>`. */
  id: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`win-body pane pane-${id}${className ? ` ${className}` : ""}`}
      id={`pane-${id}`}
      data-pane={id}
      data-route=""
      role="tabpanel"
      aria-labelledby={`tab-${id}`}
      tabIndex={-1}
    >
      {children}
      <PrefsLink />
    </div>
  );
}
