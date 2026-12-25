/** The banner's state: may we ask here, what was answered, is it open. */
import { create } from "zustand";
import {
  CONSENT_KEY,
  consentRecord,
  parseConsent,
  type ConsentChoice,
  type ConsentRecord,
} from "./consent";

interface ConsentState {
  /** Measuring is possible here (key and host) and the answer was read. */
  active: boolean;
  record: ConsentRecord | null;
  /** Reopened from "Cookie preferences". */
  reopened: boolean;
}

export const useConsent = create<ConsentState>(() => ({
  active: false,
  record: null,
  reopened: false,
}));

function read() {
  try {
    return parseConsent(localStorage.getItem(CONSENT_KEY));
  } catch {
    return null;
  }
}

/** Reads the answer and follows changes made in other tabs. */
export function activateConsent() {
  useConsent.setState({ active: true, record: read() });
  const onStorage = (e: StorageEvent) => {
    if (e.key === CONSENT_KEY || e.key === null)
      useConsent.setState({ record: read() });
  };
  addEventListener("storage", onStorage);
  return () => removeEventListener("storage", onStorage);
}

export function answer(choice: ConsentChoice) {
  const record = consentRecord(choice);
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
  } catch {
    // storage is blocked: the answer holds until the page is left
  }
  useConsent.setState({ record, reopened: false });
}

export const reopenConsent = () => useConsent.setState({ reopened: true });
export const closeConsent = () => useConsent.setState({ reopened: false });
