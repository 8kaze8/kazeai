/**
 * May this page measure at all? Only with a public project key, and only on
 * the production domain. NEXT_PUBLIC_POSTHOG_TEST=1 is the deliberate way to
 * try it elsewhere (local, e2e). Without a yes there is no banner either:
 * nothing to consent to.
 */
export const LIVE_HOST = "kazeai.dev";

export interface AnalyticsConfig {
  apiKey: string;
  /** Measure on any host, not just the live one. */
  test: boolean;
}

export function mayMeasure(
  config: AnalyticsConfig | null,
  hostname: string,
): config is AnalyticsConfig {
  if (!config || !config.apiKey.startsWith("phc_")) return false;
  return config.test || hostname === LIVE_HOST;
}
