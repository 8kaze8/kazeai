"use client";
/**
 * The engines, loaded after the shell has hydrated (architecture §0: heavy
 * engines are lazy). Nothing here is server-rendered: the sky, the moon die,
 * Alba and the dice overlays are pure canvas/animation.
 */
import dynamic from "next/dynamic";

export const LazySky = dynamic(
  () => import("@/features/sky/ui/Sky").then((m) => m.Sky),
  { ssr: false },
);
export const LazyMoon = dynamic(
  () => import("@/features/dice/ui/Moon").then((m) => m.Moon),
  { ssr: false },
);
export const LazyAlba = dynamic(
  () => import("@/features/alba/ui/Alba").then((m) => m.Alba),
  { ssr: false },
);
export const LazyDiceLayer = dynamic(
  () => import("@/features/dice/ui/DiceLayer").then((m) => m.DiceLayer),
  { ssr: false },
);
export const LazyReboot = dynamic(
  () =>
    import("@/features/mordor/ui/RebootOverlay").then((m) => m.RebootOverlay),
  { ssr: false },
);
