import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["firestore.rules.test.js"],
    testTimeout: 30000,
    hookTimeout: 60000,
    pool: "forks",
    restoreMocks: true,
  },
});
