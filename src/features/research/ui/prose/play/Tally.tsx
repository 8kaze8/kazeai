import { useState } from "react";
import type { PlayGame, PlayLabels } from "@/features/research/model/play";

/** Add steps one by one and watch what each counter does. */
export function Tally({
  game,
  t,
}: {
  game: Extract<PlayGame, { kind: "tally" }>;
  t: PlayLabels;
}) {
  const [shown, setShown] = useState(1);
  const rows = game.rows.slice(0, shown);
  const next = game.rows[shown];
  return (
    <>
      <div className="play-bins">
        <button
          type="button"
          aria-disabled={!next}
          onClick={() => next && setShown(shown + 1)}
        >
          {next ? `${t.add}: ${next.label}` : "✓"}
        </button>
      </div>
      <div className="play-sum" role="status">
        {game.units.map((unit, i) => (
          <div key={unit}>
            <b>{rows.reduce((sum, r) => sum + (r.add[i] ?? 0), 0)}</b>
            <span>{unit}</span>
          </div>
        ))}
      </div>
      <div className="play-done">
        {rows.map((r) => (
          <div key={r.label}>
            {r.label}: {r.add.map((n) => `+${n}`).join(" / ")}
          </div>
        ))}
      </div>
    </>
  );
}
