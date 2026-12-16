import { describe, expect, it } from "vitest";
import { siteVerification } from "./verification";

describe("siteVerification", () => {
  it("prints nothing when no token is set", () => {
    expect(siteVerification({})).toBeUndefined();
  });

  it("maps each engine to its own meta name", () => {
    expect(
      siteVerification({
        GOOGLE_SITE_VERIFICATION: "g-token",
        BING_SITE_VERIFICATION: "B1NG",
        YANDEX_VERIFICATION: "y_token",
      }),
    ).toEqual({
      google: "g-token",
      yandex: "y_token",
      other: { "msvalidate.01": "B1NG" },
    });
    expect(siteVerification({ BING_SITE_VERIFICATION: "B" })).toEqual({
      other: { "msvalidate.01": "B" },
    });
  });
});
