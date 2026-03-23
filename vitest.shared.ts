import type { ViteUserConfigExport } from "vitest/config";

/* oxlint-disable-next-line */
export const sharedConfig = {
  test: {
    include: ["src/**/*.test.ts"],
    dangerouslyIgnoreUnhandledErrors: true,
    coverage: {
      provider: "istanbul" as const,
      include: ["src/**/*.ts"],
      exclude: [
        "src/index.ts",
        "src/**/*.test.ts",
        "src/schema.ts",
        "src/schema/**",
        "src/errors.ts",
        "src/types.ts",
        "src/migrations/**",
      ],
      reporter: [["json", { file: "../coverage.json" }]],
    },
  },
} satisfies ViteUserConfigExport;
