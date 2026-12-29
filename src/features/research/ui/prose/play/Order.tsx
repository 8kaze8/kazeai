import { useState } from "react";
import {
  mixed,
  type PlayGame,
  type PlayLabels,
} from "@/features/research/model/play";

/** Tap the steps in order; a step tapped too early only says so. */
export function Order({
  game,
  t,
}: {
  game: Extract<PlayGame, { kind: "order" }>;
  t: PlayLabels;
}) {
  const [next, setNext] = useState(0);
  const [early, setEarly] = useState(false);
  const last = game.items[next - 1];
  const tap = (i: number) => {
    if (i < next) return;
    setEarly(i > next);
    if (i === next) setNext(next + 1);
  };
  return (
    <>
      <div className="play-list">
        {mixed(game.items.length).map((i) => (
          <button
            key={i}
            type="button"
            aria-disabled={i < next}
            data-mark={i < next ? "right" : undefined}
            data-n={i < next ? i + 1 : undefined}
            onClick={() => tap(i)}
          >
            {i < next && <span className="sr">{i + 1}. </span>}
            {game.items[i]?.label}
          </button>
        ))}
      </div>
      <div className="play-say" role="status">
        {early ? (
          <strong>{t.notYet}</strong>
        ) : (
          last && (
            <>
              <strong>{next}.</strong> {last.why}
            </>
          )
        )}
      </div>
    </>
  );
}
