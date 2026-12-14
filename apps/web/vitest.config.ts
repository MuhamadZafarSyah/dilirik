import { defineConfig } from "vitest/config"
import path from "node:path"

export default defineConfig({
  // Samakan dengan Next: JSX tanpa perlu import React di tiap berkas.
  esbuild: { jsx: "automatic" },
  resolve: {
    alias: { "@": path.resolve(__dirname, ".") },
  },
  test: {
    environment: "jsdom",
    include: ["test/**/*.test.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
  },
})
