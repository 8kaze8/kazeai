"use client";
/**
 * `:::play` in a post: one small game about the section it sits in. No
 * score, clock, sound or motion. `children` is the same content as text,
 * answers included: shown on request, and instead of the game when there
 * is no JavaScript (`@media (scripting: none)`, styles/play.css).
 */
import { useId, useState, type ReactNode } from "react";
import type { PlayGame, PlayLabels } from "@/features/research/model/play";
import { Fit } from "./Fit";
import { Order } from "./Order";
import { Sort } from "./Sort";
import { Spot } from "./Spot";
import { Tally } from "./Tally";

function Board({ game, t }: { game: PlayGame; t: PlayLabels }) {
  switch (game.kind) {
    case "spot":
      return <Spot game={game} t={t} />;
    case "sort":
      return <Sort game={game} t={t} />;
    case "order":
      return <Order game={game} t={t} />;
    case "fit":
      return <Fit game={game} t={t} />;
    case "tally":
      return <Tally game={game} t={t} />;
  }
}

export function Play({
  ask,
  game,
  labels,
  children,
}: {
  ask?: string;
  /** `PlayGame` and `PlayLabels` as JSON (hast properties are strings). */
  game: string;
  labels: string;
  children?: ReactNode;
}) {
  const id = useId();
  const [round, setRound] = useState(0);
  const [open, setOpen] = useState(false);
  const t = JSON.parse(labels) as PlayLabels;
  return (
    <div className="play" role="group" aria-labelledby={id}>
      <div className="play-tag">{t.tag}</div>
      <div className="play-ask" id={id}>
        {ask}
      </div>
      <div className="play-ui">
        <Board key={round} game={JSON.parse(game) as PlayGame} t={t} />
        <div className="play-foot">
          <button type="button" onClick={() => setRound(round + 1)}>
            {t.again}
          </button>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? t.hide : t.show}
          </button>
        </div>
      </div>
      <div className="play-text" data-open={open || undefined}>
        {children}
      </div>
    </div>
  );
}
