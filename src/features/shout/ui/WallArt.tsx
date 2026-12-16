/**
 * The Word Wall drawn from its path data (`wallPixels.ts`): stone, the light
 * edges, mortar, and three runes, lit (cyan) once Alba knows the word.
 */
import type { Ref } from "react";
import { WALL_H, WALL_PATHS, WALL_W } from "./wallPixels";

export function WallArt({
  lit,
  ref,
}: {
  /** How many runes are lit (0…3). */
  lit: number;
  ref?: Ref<SVGSVGElement>;
}) {
  const { stone, light, mortar, runes } = WALL_PATHS;
  return (
    <svg
      ref={ref}
      className="ww-art"
      viewBox={`0 0 ${WALL_W} ${WALL_H}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <path className="w-stone" d={stone} />
      <path className="w-light" d={light} />
      <path className="w-mortar" d={mortar} />
      {runes.map((d, i) => (
        <path key={i} className={i < lit ? "w-rune on" : "w-rune"} d={d} />
      ))}
    </svg>
  );
}
