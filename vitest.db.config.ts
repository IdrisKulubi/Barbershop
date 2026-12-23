import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

// Tests that need the real database. Kept apart so `pnpm test` works offline.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
      // Throws outside React's server build; harmless here.
      "server-only": fileURLToPath(new URL("./node_modules/server-only/empty.js", import.meta.url)),
    },
  },
  test: {
    include: ["db/**/*.db.test.ts"],
    setupFiles: ["db/test-setup.ts"],
    environment: "node",
    testTimeout: 40_000,
  },
})
