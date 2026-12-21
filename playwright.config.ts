import { defineConfig, devices } from "@playwright/test";

const channel = process.env.PLAYWRIGHT_CHANNEL || undefined;
const isCi = Boolean(process.env.CI);
const isGitHubPagesTest = process.env.PLAYWRIGHT_GITHUB_PAGES === "true";
const previewPort = process.env.PLAYWRIGHT_PREVIEW_PORT || (isGitHubPagesTest ? "4174" : "4173");
const baseURL = `http://127.0.0.1:${previewPort}`;
const previewUrl = isGitHubPagesTest ? `${baseURL}/yaldaverse/` : baseURL;

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 1,
  retries: isCi ? 1 : 0,
  reporter: isCi ? [["html", { open: "never" }], ["list"]] : [["list"]],
  use: {
    baseURL,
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
      command: isGitHubPagesTest
        ? "node scripts/serve-github-pages-preview.mjs"
        : `node ../../node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port ${previewPort} --strictPort`,
      cwd: isGitHubPagesTest ? "." : "apps/web",
      url: previewUrl,
      reuseExistingServer: !isCi && !isGitHubPagesTest,
      timeout: 60_000,
    },
    ...(!isGitHubPagesTest ? [{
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
    }] : []),
  ],
});
