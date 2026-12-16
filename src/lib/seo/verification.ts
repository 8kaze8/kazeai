import type { Metadata } from "next";

/** The optional ownership tokens (src/lib/env.ts). */
export interface VerificationEnv {
  GOOGLE_SITE_VERIFICATION?: string;
  BING_SITE_VERIFICATION?: string;
  YANDEX_VERIFICATION?: string;
}

/**
 * Search engine ownership meta tags from the environment: Google
 * (`google-site-verification`), Bing (`msvalidate.01`) and Yandex
 * (`yandex-verification`). Unset tokens print nothing; none is hard-coded.
 */
export function siteVerification(
  e: VerificationEnv,
): Metadata["verification"] | undefined {
  const v: NonNullable<Metadata["verification"]> = {};
  if (e.GOOGLE_SITE_VERIFICATION) v.google = e.GOOGLE_SITE_VERIFICATION;
  if (e.YANDEX_VERIFICATION) v.yandex = e.YANDEX_VERIFICATION;
  if (e.BING_SITE_VERIFICATION) {
    v.other = { "msvalidate.01": e.BING_SITE_VERIFICATION };
  }
  return Object.keys(v).length ? v : undefined;
}
