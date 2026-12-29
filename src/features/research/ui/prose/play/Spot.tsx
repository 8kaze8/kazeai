import { useState } from "react";
import type { PlayGame, PlayLabels } from "@/features/research/model/play";

/** Tap the one that fits the question; every tap says why. */
export function Spot({
  game,
  t,
}: {
  game: Extract<PlayGame, { kind: "spot" }>;
  t: PlayLabels;
}) {
  const [tried, setTried] = useState<number[]>([]);
  const last = game.items[tried.at(-1) ?? -1];
  return (
    <>
      <div className="play-list">
        {game.items.map((item, i) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={tried.includes(i)}
            data-mark={
              tried.includes(i) ? (item.right ? "right" : "wrong") : undefined
            }
            onClick={() => setTried([...tried.filter((x) => x !== i), i])}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="play-say" role="status">
        {last && (
          <>
            <strong>{last.right ? t.right : t.wrong}</strong> {last.why}
          </>
        )}
      </div>
    </>
  );
}
