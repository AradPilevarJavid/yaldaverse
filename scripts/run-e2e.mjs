/**
 * Build the web app, then run Playwright end-to-end tests.
 * Set PLAYWRIGHT_CHANNEL=msedge (or chrome) to use an installed browser channel
 * when the Playwright browser download is unavailable.
 */
import { spawnSync } from "node:child_process";

function run(command, args) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: process.env,
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run("npm", ["run", "build"]);
run("npx", ["playwright", "test"]);
