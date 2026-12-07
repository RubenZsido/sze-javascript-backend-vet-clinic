import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    // HTTP suites share one Postgres and truncate tables.
    fileParallelism: false,
    env: {
      NODE_ENV: "test",
      JWT_SECRET: "test-jwt-secret-for-vitest",
      JWT_EXPIRES_IN: "1h",
    },
    restoreMocks: true,
    clearMocks: true,
  },
});
