/**
 * The visitor's answer to the cookie banner. Framework-free and pure apart
 * from the storage it is handed, so the rules are unit-tested.
 *
 * Stored as { v, choice, at }. A record of another version, or a broken
 * one, counts as no answer: the banner asks again.
 */

/** Raise it whenever the banner's text or what is measured changes. */
export const CONSENT_VERSION = 1;
export const CONSENT_KEY = "kazeos.consent";

export type ConsentChoice = "accepted" | "rejected";

export interface ConsentRecord {
  v: number;
  choice: ConsentChoice;
  /** ISO time of the answer. */
  at: string;
}

export function parseConsent(raw: string | null): ConsentRecord | null {
  if (!raw) return null;
  try {
    const r: unknown = JSON.parse(raw);
    if (typeof r !== "object" || r === null) return null;
    const { v, choice, at } = r as Record<string, unknown>;
    if (v !== CONSENT_VERSION) return null;
    if (choice !== "accepted" && choice !== "rejected") return null;
    if (typeof at !== "string" || Number.isNaN(Date.parse(at))) return null;
    return { v, choice, at };
  } catch {
    return null;
  }
}

export function consentRecord(
  choice: ConsentChoice,
  now: Date = new Date(),
): ConsentRecord {
  return { v: CONSENT_VERSION, choice, at: now.toISOString() };
}

/** Names PostHog uses for its cookies and web storage entries. */
export function isPosthogEntry(name: string): boolean {
  return /^(__)?ph_/.test(name);
}
