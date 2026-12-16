/**
 * The one pixel-icon renderer (`KOS.pix`, architecture §0): the art is
 * code-owned path data drawn through JSX, so no string of markup is ever
 * injected. Unknown names fall back to `quests`, as in the prototype.
 * Server- and client-safe (no hooks).
 */
import { isPixelName, PIX_PATHS } from "./pixels";

export interface PixelIconProps {
  name: string;
  /** Extra class (the prototype's `KOS.pix(name, 'art')`). */
  className?: string;
}

export function PixelIcon({ name, className }: PixelIconProps) {
  const [solid, tone] = PIX_PATHS[isPixelName(name) ? name : "quests"];
  return (
    <svg
      className={className ? `od-icon ${className}` : "od-icon"}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <path fill="currentColor" d={solid} />
      <path fill="currentColor" opacity=".45" d={tone} />
    </svg>
  );
}
