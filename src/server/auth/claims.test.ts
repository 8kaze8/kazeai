import { describe, expect, it } from "vitest";
import { isAdminAccountClaims, isAdminClaims, isAdminMetadata } from "./claims";

const admin = { app_metadata: { role: "admin" } };

describe("admin rule", () => {
  it("only app_metadata.role === 'admin' is an admin account", () => {
    expect(isAdminMetadata({ role: "admin" })).toBe(true);
    expect(isAdminAccountClaims(admin)).toBe(true);
  });
  it("an admin session also needs the second factor (aal2)", () => {
    expect(isAdminClaims({ ...admin, aal: "aal2" })).toBe(true);
    expect(isAdminClaims({ ...admin, aal: "aal1" })).toBe(false);
    expect(isAdminClaims(admin)).toBe(false);
    expect(isAdminClaims({ app_metadata: {}, aal: "aal2" })).toBe(false);
  });
  it("rejects everything else", () => {
    for (const m of [
      undefined,
      null,
      {},
      { role: "Admin" },
      { role: "user" },
      "admin",
    ]) {
      expect(isAdminMetadata(m)).toBe(false);
    }
    expect(isAdminClaims(null)).toBe(false);
    // user_metadata must never grant admin
    expect(
      isAdminClaims({ user_metadata: { role: "admin" }, aal: "aal2" } as never),
    ).toBe(false);
  });
});
