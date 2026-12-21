/**
 * Vitest's sequencer with shards split by time (partition.ts). A class because Vitest's `sequence.sequencer`
 * takes one; test plumbing, outside core's source.
 */
import { relative } from "node:path";
import { BaseSequencer, type TestSpecification } from "vitest/node";
import durations from "./durations.json" with { type: "json" };
import { partition } from "./partition.ts";

export default class ShardsByTime extends BaseSequencer {
  override shard(files: TestSpecification[]): Promise<TestSpecification[]> {
    const { config } = this.ctx;
    const shard = config.shard;
    if (shard === undefined) return Promise.resolve(files);
    const name = (spec: TestSpecification): string => relative(config.root, spec.moduleId).split("\\").join("/");
    const byName = new Map(files.map((spec) => [name(spec), spec]));
    const mine = partition([...byName.keys()], durations, shard.count)[shard.index - 1] ?? [];
    return Promise.resolve(mine.flatMap((file) => byName.get(file) ?? []));
  }
}
