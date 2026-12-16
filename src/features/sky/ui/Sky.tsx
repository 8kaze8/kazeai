"use client";
/**
 * The pixel sky (`#sky`): follows the world level through the bus
 * (`world` → `SKY_FOR_WORLD`). B: no painted moon (the moon is the D20).
 */
import { useEngine, useBusEvent } from "@/features/os/ui/hooks";
import { skyForWorld } from "@/features/loot/model/world";
import {
  createSky,
  type Sky as SkyEngine,
  type SkyOptions,
} from "../engine/sky";

export interface SkyProps extends Omit<SkyOptions, "level"> {
  /** Initial world level (0…5). */
  world?: number;
}

export function Sky({ world = 0, ...opts }: SkyProps) {
  const { hostRef, engineRef } = useEngine<HTMLCanvasElement, null, SkyEngine>(
    (canvas) => createSky(canvas, { ...opts, level: skyForWorld(world) }),
    null,
  );
  useBusEvent("world", ({ level }) =>
    engineRef.current?.setLevel(skyForWorld(level)),
  );
  useBusEvent("shout", ({ x, y, dir }) => engineRef.current?.push(x, y, dir));
  useBusEvent("moon", ({ image }) => {
    if (opts.moon !== false && image instanceof HTMLCanvasElement)
      engineRef.current?.project(image);
  });
  return <canvas ref={hostRef} id="sky" aria-hidden="true" />;
}
