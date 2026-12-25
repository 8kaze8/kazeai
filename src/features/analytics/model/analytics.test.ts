import { describe, expect, it } from "vitest";
import {
  CONSENT_VERSION,
  consentRecord,
  isPosthogEntry,
  parseConsent,
} from "./consent";
import { mayMeasure } from "./gate";
import { contactChannel, projectSlug } from "./links";
import { cleanProperties } from "./properties";

describe("cleanProperties", () => {
  it("lets only listed names out, URLs without query or fragment", () => {
    expect(
      cleanProperties({
        slug: "x",
        $referrer: "https://www.google.com/search?q=hi#a",
        ph_keyword: "hi",
        utm_source: "someone",
        $raw_user_agent: "Mozilla",
      }),
    ).toEqual({ slug: "x", $referrer: "https://www.google.com/search" });
  });
});

describe("links", () => {
  it("counts Kaze's own channels only", () => {
    expect(contactChannel("mailto:hey@kazeai.dev")).toBe("email");
    expect(contactChannel("https://www.linkedin.com/in/x/")).toBe("linkedin");
    expect(contactChannel("https://github.com/8kaze8")).toBe("github");
    expect(contactChannel("https://github.com/vercel/next.js")).toBeNull();
  });
  it("reads a project's slug in both languages", () => {
    expect(projectSlug("/tr/quests/creative-dna")).toBe("creative-dna");
    expect(projectSlug("/en/quests")).toBeNull();
  });
});

describe("consent", () => {
  it("keeps the choice, the version and the time", () => {
    const r = consentRecord("rejected", new Date("2026-12-25T10:00:00Z"));
    expect(r).toEqual({
      v: CONSENT_VERSION,
      choice: "rejected",
      at: "2026-12-25T10:00:00.000Z",
    });
    expect(parseConsent(JSON.stringify(r))).toEqual(r);
  });
  it("asks again for another version or a broken record", () => {
    const r = consentRecord("accepted");
    const old = { ...r, v: CONSENT_VERSION - 1 };
    expect(parseConsent(JSON.stringify(old))).toBeNull();
    expect(parseConsent(JSON.stringify({ ...r, choice: "yes" }))).toBeNull();
    expect(parseConsent(JSON.stringify({ ...r, at: "soon" }))).toBeNull();
    expect(parseConsent("{")).toBeNull();
    expect(parseConsent(null)).toBeNull();
  });
  it("knows PostHog's entries from the site's own", () => {
    expect(isPosthogEntry("ph_phc_x_posthog")).toBe(true);
    expect(isPosthogEntry("__ph_opt_in_out_phc_x")).toBe(true);
    expect(isPosthogEntry("kazeos.consent")).toBe(false);
  });
});

describe("mayMeasure", () => {
  const live = { apiKey: "phc_x", test: false };
  it("only on the live domain, unless a test asks for it", () => {
    expect(mayMeasure(live, "kazeai.dev")).toBe(true);
    expect(mayMeasure(live, "kazeai-x.vercel.app")).toBe(false);
    expect(mayMeasure(live, "localhost")).toBe(false);
    expect(mayMeasure({ ...live, test: true }, "localhost")).toBe(true);
  });
  it("never without a public project key", () => {
    expect(mayMeasure(null, "kazeai.dev")).toBe(false);
    expect(mayMeasure({ apiKey: "phx_x", test: true }, "kazeai.dev")).toBe(
      false,
    );
  });
});
