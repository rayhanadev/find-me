import { defineConfig } from "vitest/config";
import { sharedConfig } from "./vitest.shared.ts";

export default defineConfig({
  test: {
    ...sharedConfig.test,
    coverage: {
      ...sharedConfig.test.coverage,
      reporter: ["text", "lcov"],
      reportsDirectory: "./coverage",
    },
    projects: ["./packages/*"],
  },
});
