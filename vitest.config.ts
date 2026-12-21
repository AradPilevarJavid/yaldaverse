import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/**/*.test.ts", "apps/**/*.test.ts"],
    environment: "node",
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary"],
      reportsDirectory: "coverage",
      include: [
        "packages/game-engine/src/**/*.ts",
        "packages/content/src/**/*.ts",
        "packages/shared/src/**/*.ts",
        "packages/i18n/src/**/*.ts",
        "apps/server/src/**/*.ts",
      ],
      exclude: ["**/*.test.ts", "**/fixtures/**"],
    },
  },
});
