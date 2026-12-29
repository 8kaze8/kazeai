import { useState } from "react";
import {
  lengthOf,
  type PlayGame,
  type PlayLabels,
} from "@/features/research/model/play";

/** One box width for every text: widen it until nothing spills. */
export function Fit({
  game,
  t,
}: {
  game: Extract<PlayGame, { kind: "fit" }>;
  t: PlayLabels;
}) {
  const sizes = game.items.map((i) => lengthOf(i.text));
  const min = sizes[0] ?? 1;
  const max = Math.max(...sizes);
  const [width, setWidth] = useState(min);
  return (
    <>
      <label className="play-range">
        <span>
          {t.width}: {width}
        </span>
        <input
          type="range"
          min={min}
          max={max + 2}
          value={width}
          onChange={(e) => setWidth(Number(e.target.value))}
        />
      </label>
      <div className="play-fit">
        {game.items.map((item, i) => {
          const over = (sizes[i] ?? 0) - width;
          return (
            <div key={item.label} data-mark={over > 0 ? "wrong" : "right"}>
              <span>{item.label}</span>
              <b style={{ width: `calc(${width}ch + 4px)` }}>{item.text}</b>
              <em>{over > 0 ? `+${over} ${t.over}` : t.fits}</em>
            </div>
          );
        })}
      </div>
      <div className="play-say" role="status">
        {width >= max && <strong>{t.allFit}</strong>}
      </div>
    </>
  );
}
