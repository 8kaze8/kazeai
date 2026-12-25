import { describe, expect, it } from "vitest";
import { adminCsp, originOf, publicCsp } from "./csp";

const SUPABASE = "https://abcdefgh.supabase.co";
const directives = (csp: string) =>
  Object.fromEntries(
    csp.split("; ").map((d) => {
      const [name = "", ...sources] = d.split(" ");
      return [name, sources];
    }),
  );

describe("CSP", () => {
  it("public: self only, plus Supabase Storage images and Vercel vitals", () => {
    const d = directives(publicCsp({ supabaseUrl: `${SUPABASE}/` }));
    expect(d["default-src"]).toEqual(["'self'"]);
    expect(d["script-src"]).toEqual(["'self'", "'unsafe-inline'"]);
    expect(d["img-src"]).toEqual(["'self'", "data:", "blob:", SUPABASE]);
    expect(d["connect-src"]).toEqual([
      "'self'",
      SUPABASE,
      "https://vitals.vercel-insights.com",
    ]);
    expect(d["frame-ancestors"]).toEqual(["'none'"]);
    expect(d["object-src"]).toEqual(["'none'"]);
    expect(d["base-uri"]).toEqual(["'self'"]);
    expect(d["form-action"]).toEqual(["'self'"]);
  });

  it("PostHog: one EU host to connect to, only with a key, never in admin", () => {
    const EU = "https://eu.i.posthog.com";
    const d = directives(publicCsp({ posthog: true }));
    expect(d["connect-src"]).toContain(EU);
    expect(d["script-src"]).toEqual(["'self'", "'unsafe-inline'"]);
    expect(publicCsp({ posthog: true })).not.toContain("*");
    expect(publicCsp()).not.toContain("posthog");
    expect(adminCsp({ posthog: true })).not.toContain("posthog");
  });

  it("no eval in production; eval only for next dev", () => {
    expect(publicCsp()).not.toContain("unsafe-eval");
    expect(publicCsp({ dev: true })).toContain("'unsafe-eval'");
  });

  it("admin: Supabase for uploads, no analytics", () => {
    const d = directives(adminCsp({ supabaseUrl: SUPABASE }));
    expect(d["connect-src"]).toEqual(["'self'", SUPABASE]);
    expect(d["img-src"]).toContain(SUPABASE);
    expect(d["frame-ancestors"]).toEqual(["'none'"]);
  });

  it("previews allow the Vercel toolbar; production does not", () => {
    expect(publicCsp({ preview: true })).toContain("https://vercel.live");
    expect(publicCsp()).not.toContain("vercel.live");
  });

  it("a missing or malformed Supabase URL adds nothing", () => {
    expect(originOf(undefined)).toBeNull();
    expect(originOf("not a url")).toBeNull();
    expect(publicCsp({ supabaseUrl: "nope" })).not.toContain("nope");
  });
});
