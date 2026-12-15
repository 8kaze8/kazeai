"use client";
import type { Ref } from "react";

/**
 * Alba's bowl (play.js `makeBowl`): pixel SVG, teal bowl, cyan rim, four
 * kibble layers shown by `data-fill` (0…4). Positioned by the stage.
 */
export function Bowl({
  label,
  onFeed,
  ref,
}: {
  label: string;
  onFeed: () => void;
  ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={ref}
      type="button"
      className="bowl"
      data-fill="0"
      data-quiet=""
      aria-label={label}
      onClick={onFeed}
    >
      <svg viewBox="0 0 42 24" shapeRendering="crispEdges" aria-hidden="true">
        <g fill="#a5682f">
          <path className="k k1" d="M8 10h26v2H8z" />
          <path
            className="k k2"
            d="M10 8h4v2h-4zM16 8h5v2h-5zM23 8h4v2h-4zM29 8h4v2h-4z"
          />
        </g>
        <g fill="#c98f4c">
          <path className="k k3" d="M12 6h4v2h-4zM19 6h4v2h-4zM26 6h4v2h-4z" />
          <path className="k k4" d="M16 3h4v3h-4zM22 4h4v2h-4z" />
        </g>
        <path className="rim" fill="#8ff6ec" d="M2 11h38v3H2z" />
        <path fill="#118c86" d="M4 14h34v3h-2v4h-2v2H8v-2H6v-4H4z" />
        <path fill="#8ff6ec" d="M18 16h2v2h-2zM22 16h2v2h-2zM17 18h8v2h-8z" />
      </svg>
    </button>
  );
}
