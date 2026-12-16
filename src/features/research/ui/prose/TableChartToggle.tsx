"use client";
/**
 * `:::chart` in a post (P-POST-13): the table and its bars, both rendered
 * on the server; this only switches between them (Table / Bars). The bars
 * grow in each time they are shown (CSS, none under reduced motion).
 */
import { useState, type ReactNode } from "react";

export function TableChartToggle({
  label,
  table,
  bars,
  children,
}: {
  /** "Show sizes as". */
  label?: string;
  table?: string;
  bars?: string;
  children?: ReactNode;
}) {
  const [show, setShow] = useState<"table" | "bars">("table");
  return (
    <figure className="tbl" data-show={show}>
      <div className="seg" role="group" aria-label={label}>
        <button
          type="button"
          aria-pressed={show === "table"}
          onClick={() => setShow("table")}
        >
          {table}
        </button>
        <button
          type="button"
          aria-pressed={show === "bars"}
          onClick={() => setShow("bars")}
        >
          {bars}
        </button>
      </div>
      {children}
    </figure>
  );
}
