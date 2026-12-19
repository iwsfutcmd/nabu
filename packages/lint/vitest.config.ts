import { defineConfig } from "vitest/config";
import { reporters } from "./src/vitest-reporters.ts";

export default defineConfig({ test: { reporters, include: ["test/**/*.test.ts"], testTimeout: 60_000 } });
