import { defineConfig } from "vitest/config";
import { reporters } from "../../packages/lint/src/vitest-reporters.ts";

// PGlite starts a WASM Postgres per test file: give it time when the whole repo's tests share the CPU.
export default defineConfig({ test: { reporters, include: ["test/**/*.test.ts"], hookTimeout: 60_000, testTimeout: 30_000 } });
