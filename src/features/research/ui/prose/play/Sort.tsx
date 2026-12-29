import { useState } from "react";
import {
  mixed,
  type PlayGame,
  type PlayLabels,
} from "@/features/research/model/play";

/** One card at a time; the bins stay in place, answers stack below. */
export function Sort({
  game,
  t,
}: {
  game: Extract<PlayGame, { kind: "sort" }>;
  t: PlayLabels;
}) {
  const [put, setPut] = useState<number[]>([]);
  const cards = mixed(game.items.length).flatMap((i) => game.items[i] ?? []);
  const now = cards[put.length];
  const done = put.flatMap((bin, i) => {
    const card = cards[i];
    return card ? [{ ...card, ok: bin === card.bin }] : [];
  });
  return (
    <>
      <div className="play-card">
        <span>
          {Math.min(put.length + 1, cards.length)}/{cards.length}
        </span>{" "}
        {now?.label ?? "✓"}
      </div>
      <div className="play-bins">
        {game.bins.map((bin, i) => (
          <button
            key={bin}
            type="button"
            aria-disabled={!now}
            onClick={() => now && setPut([...put, i])}
          >
            {bin}
          </button>
        ))}
      </div>
      <div className="play-done" role="log">
        {done.toReversed().map((c) => (
          <div key={c.label} data-mark={c.ok ? "right" : "wrong"}>
            <strong>
              {c.label}: {c.ok ? "" : `${t.belongs} `}
              {game.bins[c.bin]}
            </strong>{" "}
            {c.why}
          </div>
        ))}
      </div>
    </>
  );
}
