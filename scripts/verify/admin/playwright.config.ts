import os from "node:os";
import path from "node:path";
import { defineConfig } from "@playwright/test";

/**
 * Admin end-to-end checks against a production build talking to the local
 * stack (./stack.sh). See scripts/verify/README.md. Local only.
 */
export default defineConfig({
  testDir: ".",
  testMatch: "admin.spec.ts",
  outputDir: path.join(os.tmpdir(), "kazeos-admin-e2e"),
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: process.env.ADMIN_E2E_URL ?? "http://localhost:3100",
    channel: "chrome",
    headless: true,
    viewport: { width: 1440, height: 1000 },
    permissions: ["clipboard-read", "clipboard-write"],
  },
});
