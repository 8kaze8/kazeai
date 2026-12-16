import { describe, expect, it, vi } from "vitest";

async function load(vars: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [k, v] of Object.entries(vars)) vi.stubEnv(k, v as string);
  return (await import("./env")).env;
}

const base = {
  NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "a".repeat(40),
};

describe("env", () => {
  it("falls back to the anon key when the publishable key is empty", async () => {
    const env = await load({
      ...base,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
      NEXT_PUBLIC_SITE_URL: "",
    });
    expect(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY).toBe("a".repeat(40));
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("https://kazeai.dev");
  });
  it("rejects an ADMIN_HOST that is a URL instead of a hostname", async () => {
    await expect(
      load({ ...base, ADMIN_HOST: "https://admin.kazeai.dev" }),
    ).rejects.toThrow();
  });
  it("lowercases ADMIN_HOST", async () => {
    const env = await load({ ...base, ADMIN_HOST: "Admin.KazeAI.dev" });
    expect(env.ADMIN_HOST).toBe("admin.kazeai.dev");
  });
  it("reads content from the seed unless told otherwise", async () => {
    const vars = { ...base, ADMIN_HOST: "" };
    expect((await load({ ...vars, CONTENT_SOURCE: "" })).CONTENT_SOURCE).toBe(
      "seed",
    );
    expect(
      (await load({ ...vars, CONTENT_SOURCE: "supabase" })).CONTENT_SOURCE,
    ).toBe("supabase");
    await expect(load({ ...vars, CONTENT_SOURCE: "sqlite" })).rejects.toThrow();
  });
  it("serves drafts only when asked, never in production", async () => {
    const vars = { ...base, ADMIN_HOST: "", CONTENT_SOURCE: "" };
    expect((await load(vars)).CONTENT_PREVIEW_DRAFTS).toBe("0");
    expect(
      (await load({ ...vars, CONTENT_PREVIEW_DRAFTS: "1" }))
        .CONTENT_PREVIEW_DRAFTS,
    ).toBe("1");
    await expect(
      load({
        ...vars,
        CONTENT_SOURCE: "supabase",
        CONTENT_PREVIEW_DRAFTS: "1",
        VERCEL_ENV: "production",
      }),
    ).rejects.toThrow(/never served in production/);
  });
  it("reads content from supabase in production, never the seed", async () => {
    const vars = { ...base, ADMIN_HOST: "", CONTENT_PREVIEW_DRAFTS: "" };
    for (const source of ["", "seed"]) {
      await expect(
        load({ ...vars, CONTENT_SOURCE: source, VERCEL_ENV: "production" }),
      ).rejects.toThrow(/production must read content from supabase/);
    }
    expect(
      (
        await load({
          ...vars,
          CONTENT_SOURCE: "supabase",
          VERCEL_ENV: "production",
        })
      ).CONTENT_SOURCE,
    ).toBe("supabase");
    // Preview builds may use either source; local builds have no VERCEL_ENV.
    for (const env of ["preview", "development", ""]) {
      expect(
        (await load({ ...vars, CONTENT_SOURCE: "seed", VERCEL_ENV: env }))
          .CONTENT_SOURCE,
      ).toBe("seed");
    }
  });
});
