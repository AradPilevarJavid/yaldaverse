import { defineConfig, devices } from "@playwright/test";

const channel = process.env.PLAYWRIGHT_CHANNEL || undefined;
const isCi = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 1,
  retries: isCi ? 1 : 0,
  reporter: isCi ? [["html", { open: "never" }], ["list"]] : [["list"]],
  use: {
    baseURL: "http://localhost:4173",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
  },
  projects: [
    {
      name: "chromium-desktop",
      testIgnore: /mobile\.spec\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        ...(channel ? { channel } : {}),
      },
    },
    {
      name: "chromium-mobile",
      testMatch: /mobile\.spec\.ts/,
      use: {
        ...devices["Pixel 7"],
        ...(channel ? { channel } : {}),
      },
    },
  ],
  webServer: [
    {
      command: "node ../../node_modules/vite/bin/vite.js preview --port 4173 --strictPort",
      cwd: "apps/web",
      url: "http://localhost:4173",
      reuseExistingServer: !isCi,
      timeout: 60_000,
    },
    {
      command: "node ../../node_modules/tsx/dist/cli.mjs src/index.ts",
      cwd: "apps/server",
      url: "http://127.0.0.1:8787/health",
      reuseExistingServer: !isCi,
      timeout: 60_000,
      env: {
        PORT: "8787",
        ALLOWED_ORIGINS: "http://localhost:4173,http://127.0.0.1:4173",
        ROUND_TIME_MS: "45000",
      },
    },
  ],
});
