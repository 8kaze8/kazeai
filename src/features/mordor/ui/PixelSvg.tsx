import type { CSSProperties } from "react";
import type { PixelArt } from "../engine/art";

/** A typed pixel picture as crisp SVG paths (one per colour). */
export function PixelSvg({
  art,
  className,
}: {
  art: PixelArt;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox={`0 0 ${art.w} ${art.h}`}
      style={{ "--w": art.w, "--h": art.h } as CSSProperties}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {art.layers.map((l) => (
        <path key={l.ch} className={`p-${l.ch}`} fill={l.fill} d={l.d} />
      ))}
    </svg>
  );
}
