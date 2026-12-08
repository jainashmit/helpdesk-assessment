import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const srcPath = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": srcPath,
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      reportsDirectory: "coverage",
      include: ["src/lib/**/*.ts", "src/services/**/*.ts", "src/app/api/**/*.ts"],
      exclude: [
        "src/lib/db.ts",
        "src/lib/auth.ts",
        "src/lib/auth0.ts",
        "src/lib/client-api.ts",
        "src/lib/types.ts",
        "src/lib/schemas.ts",
        "src/lib/validation.ts",
      ],
    },
  },
});
