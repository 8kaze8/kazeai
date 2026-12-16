/** The timeline list (content.js `timeline()`, P-VIEW-05). */
import type { TimelineEntry } from "@/content/timeline";

export function Timeline({ entries }: { entries: readonly TimelineEntry[] }) {
  return (
    <ol className="tl">
      {entries.map((e) => (
        <li key={e.key}>
          <span className="when">{e.whenLabel}</span>
          <div>
            <b>{e.title}</b>
            {e.detail ? <p className="meta">{e.detail}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
