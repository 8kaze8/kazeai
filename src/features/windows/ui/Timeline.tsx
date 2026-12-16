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

/**
 * Work first, then the talks under their own heading (B-11): a stage is
 * not a job, so it is not listed as one.
 */
export function TimelineWithTalks({
  entries,
  talks,
}: {
  entries: readonly TimelineEntry[];
  /** "Talks" heading. */
  talks: string;
}) {
  const stage = entries.filter((e) => e.kind === "stage");
  return (
    <>
      <Timeline entries={entries.filter((e) => e.kind !== "stage")} />
      {stage.length ? (
        <>
          <h2 className="h3">{talks}</h2>
          <Timeline entries={stage} />
        </>
      ) : null}
    </>
  );
}
