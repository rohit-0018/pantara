import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    include: ["src/**/__tests__/**/*.test.{ts,tsx}", "tests/unit/**/*.test.{ts,tsx}"],
    globalSetup: ["tests/setup/global.ts"],
    setupFiles: ["tests/setup/each.ts"],
    fileParallelism: true,
    testTimeout: 20000,
    hookTimeout: 60000,
  },
});
