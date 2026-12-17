import { describe, expect, it } from "vitest";
import { isAdminClaims, isAdminMetadata } from "./claims";

describe("admin rule", () => {
  it("only app_metadata.role === 'admin' is admin", () => {
    expect(isAdminMetadata({ role: "admin" })).toBe(true);
    expect(isAdminClaims({ app_metadata: { role: "admin" } })).toBe(true);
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
    expect(isAdminClaims({ user_metadata: { role: "admin" } } as never)).toBe(
      false,
    );
  });
});
