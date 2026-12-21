/**
 * Build the web app, then run Playwright end-to-end tests.
 * Set PLAYWRIGHT_CHANNEL=msedge (or chrome) to use an installed browser channel
 * when the Playwright browser download is unavailable.
 */
import { spawnSync } from "node:child_process";

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    env,
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const buildEnv = { ...process.env };
if (!("VITE_SERVER_URL" in buildEnv)) {
  buildEnv.VITE_SERVER_URL = "http://127.0.0.1:8787";
}

run("npm", ["run", "build"], buildEnv);
run("npx", ["playwright", "test"]);
