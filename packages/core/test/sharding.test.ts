import { describe, expect, it } from "vitest";
import durations from "./sharding/durations.json" with { type: "json" };
import { partition, UNKNOWN_MS } from "./sharding/partition.ts";

describe("CI's shards split by time (test/sharding/partition.ts)", () => {
  it("deals the longest files first, each to the lightest shard", () => {
    const shards = partition(["a", "b", "c", "d"], { a: 100, b: 90, c: 20, d: 10 }, 2);
    expect(shards).toEqual([["a", "d"], ["b", "c"]]);
  });

  it("puts every file in exactly one shard", () => {
    const files = [...Object.keys(durations), "test/new.test.ts"];
    const shards = partition(files, durations, 3);
    expect(shards.flat().sort()).toEqual([...files].sort());
  });

  it("splits alike however the files come", () => {
    const files = Object.keys(durations);
    expect(partition([...files].reverse(), durations, 3)).toEqual(partition(files, durations, 3));
  });

  it("counts a file with no time as UNKNOWN_MS", () => {
    expect(partition(["x", "y"], { x: UNKNOWN_MS + 1 }, 2)).toEqual([["x"], ["y"]]);
  });

  it("leaves no shard far behind the others with the committed times", () => {
    const shards = partition(Object.keys(durations), durations, 3);
    const loads = shards.map((files) => files.reduce((sum, f) => sum + (durations as Record<string, number>)[f]!, 0));
    const longest = Math.max(...Object.values(durations));
    expect(Math.max(...loads) - Math.min(...loads)).toBeLessThanOrEqual(longest);
  });
});
