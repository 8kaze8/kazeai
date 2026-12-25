/**
 * The only door to PostHog. Nothing here imports posthog-js statically: it
 * is downloaded by `start`, which runs only after an explicit yes. Until
 * then `track` does nothing and keeps nothing.
 */
import type {
  CaptureResult,
  PostHog,
} from "posthog-js/dist/module.slim.no-external";
import { POSTHOG_HOST } from "@/lib/security/csp";
import {
  EVENT_NAMES,
  type EventCatalog,
  type EventName,
  type PlaygroundFeature,
} from "./catalog";
import { isPosthogEntry } from "./consent";
import type { AnalyticsConfig } from "./gate";
import { cleanProperties } from "./properties";

/** The last gate: whatever the library makes up itself is dropped. */
const ALLOWED: ReadonlySet<string> = new Set([
  "$pageview",
  "$pageleave",
  ...EVENT_NAMES,
]);

let on = false;
let ph: PostHog | null = null;
let loading: Promise<void> | null = null;
/** Events between the yes and the end of the download. */
let waiting: Array<() => void> = [];

/** Returns whether it was taken (there is consent). */
export function track<N extends EventName>(
  name: N,
  props: EventCatalog[N],
): boolean {
  if (!on) return false;
  const send = () => ph?.capture(name, { ...props });
  if (ph) send();
  else waiting.push(send);
  return true;
}

let viewed = "";

/** One view per address, client navigations included. */
export function pageview(path: string) {
  if (!on || path === viewed) return;
  viewed = path;
  const send = () =>
    ph?.capture("$pageview", {
      $current_url: location.origin + path,
      $pathname: path,
    });
  if (ph) send();
  else waiting.push(send);
}

const PLAYED_KEY = "kazeos.played";
const played = new Set<string>();

/** Once per feature per visit: a tab's session, reloads included. */
export function trackPlay(feature: PlaygroundFeature) {
  if (!on) return;
  try {
    const was = sessionStorage.getItem(PLAYED_KEY);
    if (was) was.split(" ").forEach((f) => played.add(f));
  } catch {
    // storage is blocked: once per loaded page then
  }
  if (played.has(feature)) return;
  played.add(feature);
  try {
    sessionStorage.setItem(PLAYED_KEY, [...played].join(" "));
  } catch {
    // as above
  }
  track("playground_used", { feature });
}

/**
 * Every event leaves through here. The locale comes from the address, so a
 * language switch is right from its first page view.
 */
function outgoing(e: CaptureResult | null): CaptureResult | null {
  if (!on || !e || !ALLOWED.has(e.event)) return null;
  const properties = cleanProperties(e.properties);
  const path = e.properties.$pathname;
  properties.locale = (
    typeof path === "string" ? path : location.pathname
  ).split("/")[1];
  return { ...e, properties };
}

export function start({ apiKey, test }: AnalyticsConfig) {
  if (on) return;
  on = true;
  if (ph) {
    // yes, no, yes again on one page: the library is already here
    ph.set_config({ disable_persistence: false });
    ph.opt_in_capturing({ captureEventName: false });
    ph.register({ $geoip_disable: true });
    return;
  }
  loading ??= import("posthog-js/dist/module.slim.no-external")
    .then(({ default: posthog }) => {
      loading = null;
      if (!on) return;
      posthog.init(apiKey, {
        api_host: POSTHOG_HOST,
        // page views are ours (`pageview`): the slim build has no
        // history tracking
        capture_pageview: false,
        capture_pageleave: true,
        // everything else stays off, whatever the project settings say
        autocapture: false,
        rageclick: false,
        capture_heatmaps: false,
        capture_dead_clicks: false,
        capture_performance: false,
        capture_exceptions: false,
        disable_session_recording: true,
        disable_surveys: true,
        disable_product_tours: true,
        disable_conversations: true,
        disable_web_experiments: true,
        disable_external_dependency_loading: true,
        advanced_disable_flags: true,
        person_profiles: "never",
        cross_subdomain_cookie: false,
        // PostHog drops automated browsers; only the test switch lets them in
        opt_out_useragent_filter: test,
        // no queue: nothing is left to send after a withdrawal
        request_batching: false,
        mask_personal_data_properties: true,
        before_send: (e) => outgoing(e),
        // and no location lookup from the IP address
        loaded: (p) => p.register({ $geoip_disable: true }),
      });
      ph = posthog;
      const now = waiting;
      waiting = [];
      now.forEach((send) => send());
    })
    .catch(() => {
      // blocked or offline: the site works the same without it
      loading = null;
      waiting = [];
      on = false;
    });
}

export function stop() {
  on = false;
  waiting = [];
  viewed = "";
  played.clear();
  if (ph) {
    ph.reset(true);
    ph.opt_out_capturing();
    ph.set_config({ disable_persistence: true });
  }
  clearPosthogStorage();
}

/** Deletes every cookie and storage entry PostHog made on this device. */
function clearPosthogStorage() {
  for (const get of [() => localStorage, () => sessionStorage]) {
    try {
      const s = get();
      Object.keys(s)
        .filter((k) => isPosthogEntry(k) || k === PLAYED_KEY)
        .forEach((k) => s.removeItem(k));
    } catch {
      // storage is blocked: nothing was written there
    }
  }
  for (const c of document.cookie.split(";")) {
    const name = c.split("=", 1)[0]?.trim() ?? "";
    if (isPosthogEntry(name)) document.cookie = `${name}=; path=/; max-age=0`;
  }
}
