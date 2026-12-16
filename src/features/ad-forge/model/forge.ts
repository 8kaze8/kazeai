/**
 * The Ad Forge pipeline (ad.js `forge`): five drawing steps and the check,
 * 3510 ms in all. Each step reveals layers of the ad (`AdSteps` keys).
 */
import type { AdSteps } from "../engine/ad";

export interface ForgeStep {
  /** Layers this step brings in (0 → 1). */
  keys: ReadonlyArray<keyof AdSteps>;
  ms: number;
  /** The contrast and safe-area check (draws nothing). */
  check?: true;
}

export const FORGE_STEPS: readonly ForgeStep[] = [
  { keys: ["bg"], ms: 650 },
  { keys: ["prod"], ms: 480 },
  { keys: ["cat"], ms: 520 },
  { keys: ["copy"], ms: 700 },
  { keys: ["cta"], ms: 360 },
  { keys: [], ms: 800, check: true },
];

/** The whole pipeline's length (the Mordor bar walks it). */
export const forgeTotal = (): number =>
  FORGE_STEPS.reduce((n, s) => n + s.ms, 0);
