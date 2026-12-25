"use client";
/**
 * Consent for the whole public site: the banner, PostHog's on/off, and the
 * labels for the "Cookie preferences" links. The server renders no banner:
 * it appears only once the browser knows there is no answer yet, so a
 * visitor who answered never sees it flash.
 */
import "@/styles/consent.css";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { usePathname as useAddress } from "next/navigation";
import { Link, usePathname } from "@/i18n/link";
import { pageview, start, stop, track, trackPlay } from "../model/client";
import { mayMeasure, type AnalyticsConfig } from "../model/gate";
import { listen } from "../model/signals";
import {
  activateConsent,
  answer,
  closeConsent,
  reopenConsent,
  useConsent,
} from "../model/store";

export interface ConsentCopy {
  title: string;
  body: string;
  more: string;
  accept: string;
  reject: string;
  prefs: string;
  privacy: string;
  accepted: string;
  rejected: string;
}

const Labels = createContext<{ copy: ConsentCopy; keyed: boolean } | null>(
  null,
);

export function ConsentProvider({
  config,
  copy,
  projects,
  children,
}: {
  /** null = no project key: no banner, no PostHog. */
  config: AnalyticsConfig | null;
  copy: ConsentCopy;
  projects: Readonly<Record<string, string>>;
  children: ReactNode;
}) {
  const path = usePathname();
  /** The address as shown, language included. */
  const address = useAddress();
  const active = useConsent((s) => s.active);
  const accepted = useConsent((s) => s.record?.choice === "accepted");
  const showing = useConsent((s) => s.active && (!s.record || s.reopened));

  useEffect(
    () =>
      mayMeasure(config, location.hostname) ? activateConsent() : undefined,
    [config],
  );
  useEffect(() => {
    if (!active || !config) return;
    // Not only on a no: an outdated yes must leave nothing behind either.
    if (!accepted) return stop();
    start(config);
    return listen(projects);
  }, [active, accepted, config, projects]);
  // after `start`, before the page's own events
  useEffect(() => {
    if (accepted) pageview(address);
  }, [accepted, address]);
  useEffect(() => {
    if (!accepted) return;
    if (path === "/cv") track("cv_opened", {});
    if (path === "/inventory") trackPlay("loot");
  }, [accepted, path]);

  return (
    <Labels value={{ copy, keyed: config !== null }}>
      {showing ? <Banner copy={copy} /> : null}
      {children}
    </Labels>
  );
}

function Banner({ copy }: { copy: ConsentCopy }) {
  const record = useConsent((s) => s.record);
  const reopened = useConsent((s) => s.reopened);
  const heading = useRef<HTMLHeadingElement>(null);

  // Asked for: take focus and give it back. Unasked: leave focus alone (the
  // banner is first in the tab order).
  useEffect(() => {
    if (!reopened) return;
    const from = document.activeElement;
    heading.current?.focus();
    return () => {
      if (from instanceof HTMLElement && from.isConnected)
        from.focus({ preventScroll: true });
    };
  }, [reopened]);

  return (
    <section
      className="consent noprint"
      aria-labelledby="consent-title"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !record) return;
        e.stopPropagation();
        closeConsent();
      }}
    >
      <h2 id="consent-title" ref={heading} tabIndex={-1}>
        {copy.title}
      </h2>
      <p>
        {copy.body}{" "}
        <Link href="/privacy" prefetch={false}>
          {copy.more}
        </Link>
      </p>
      {record ? <p className="now">{copy[record.choice]}</p> : null}
      <div className="consent-act">
        <button
          type="button"
          className="btn"
          onClick={() => answer("rejected")}
        >
          {copy.reject}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => answer("accepted")}
        >
          {copy.accept}
        </button>
      </div>
    </section>
  );
}

/**
 * "Cookie preferences": reopens the banner. A real link to the privacy page
 * underneath, for no JavaScript and for hosts that measure nothing; without
 * a key it is simply the "Privacy" link.
 */
export function PrefsLink({ className }: { className?: string }) {
  const labels = useContext(Labels);
  const active = useConsent((s) => s.active);
  if (!labels) return null;
  return (
    <Link
      className={`prefs-link noprint${className ? ` ${className}` : ""}`}
      href="/privacy"
      prefetch={false}
      onClick={(e) => {
        if (!active) return;
        e.preventDefault();
        reopenConsent();
      }}
    >
      {labels.keyed ? labels.copy.prefs : labels.copy.privacy}
    </Link>
  );
}
