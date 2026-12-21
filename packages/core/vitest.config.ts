import { defineConfig } from "vitest/config";
import { reporters } from "../lint/src/vitest-reporters.ts";
import ShardsByTime from "./test/sharding/sequencer.ts";

export default defineConfig({
  // Whole-course tests plan every lesson of a course (test/planned.ts walks them): a few seconds each
  // alone, but CI runs them beside the simulation and every other package's tests, where they took 5-50 s.
  // CI's shards (`--shard`) split by each file's time, not its path's hash (test/sharding/partition.ts).
  test: { reporters, include: ["test/**/*.test.ts"], testTimeout: 120_000, sequence: { sequencer: ShardsByTime } },
});
