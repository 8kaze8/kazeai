"use client";

import { useEffect } from "react";

/**
 * Vercel Web Analytics + Speed Insights, the only third-party code that
 * runs without consent (PostHog needs it: features/analytics). Both are
 * same-origin scripts on Vercel (/_vercel/…). Neither is in the first-load
 * bundle: both packages are imported when the browser is
 * idle after load, and each injects one deferred script. Page views on
 * client navigations come from the script's own pushState tracking; Web
 * Vitals are read from buffered performance entries, so loading late
 * loses no LCP/CLS/INP sample.
 */
export function VercelInsights() {
  useEffect(() => {
    const load = () => {
      void import("@vercel/analytics").then((m) =>
        m.inject({ framework: "next" }),
      );
      void import("@vercel/speed-insights").then((m) =>
        m.injectSpeedInsights({ framework: "next" }),
      );
    };
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(load, { timeout: 5000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(load, 3000);
    return () => window.clearTimeout(t);
  }, []);
  return null;
}
