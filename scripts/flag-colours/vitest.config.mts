// Runs scripts/flag-colours/make-colours.ts, which writes src/engine/flagColors.ts: each flag's colour for the map.
// Not part of the test suite:
//
//   npm run flags -- --colours
import { defineConfig } from "vitest/config";
import path from "path";

const root = path.resolve(import.meta.dirname, "..", "..");

export default defineConfig({
  root,
  resolve: {
    alias: {
      "@": path.resolve(root, "src"),
      "server-only": path.resolve(root, "tests/support/server-only.ts"),
    },
  },
  test: { include: ["scripts/flag-colours/make-*.ts"], testTimeout: 600_000, maxWorkers: 1 },
});
