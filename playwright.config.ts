import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "@playwright/test";

const testDirectory = mkdtempSync(join(tmpdir(), "vibekit-e2e-"));
const demo = process.env.VIBEKIT_E2E_DEMO === "true";
const baseURL = "http://localhost:3171";

export default defineConfig({
  testDir: "./e2e",
  testMatch: demo ? "demo.spec.ts" : "workspace.spec.ts",
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL },
  webServer: {
    command: "tsx e2e/prepare.ts && next start --hostname localhost --port 3171",
    url: baseURL,
    env: {
      DATABASE_URL: "",
      VIBEKIT_DEMO_MODE: String(demo),
      VIBEKIT_LOCAL_DB: join(testDirectory, "postgres"),
      VIBEKIT_E2E_DIR: testDirectory,
      BETTER_AUTH_URL: baseURL,
      BETTER_AUTH_SECRET: "isolated-browser-test-secret-not-for-deployment",
      RESEND_API_KEY: "",
      EMAIL_FROM: "",
    },
    timeout: 60000,
  },
  metadata: { testDirectory },
  globalTeardown: "./e2e/cleanup.ts",
});
