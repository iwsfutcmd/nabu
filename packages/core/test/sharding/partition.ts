/**
 * Test files split into CI's shards by time (packages/core/vitest.config.ts, `sequencer`).
 *
 * Vitest's own split sorts files by a hash of their path, so it cares nothing for what each takes: on
 * 2026-12-21 the four longest files (the walks and the track simulation, 2-3 minutes each) all hashed into
 * shard 1, which ran 757 s of tests while shard 2 ran 147 s. Here the longest files are dealt first, each to
 * the shard with the least time so far. Times come from a committed file (durations.json), never from a cache:
 * every shard of a run must split alike, or a file runs twice or not at all.
 */

/** A file no time is known for (a new one) counts as this many milliseconds. */
export const UNKNOWN_MS = 5_000;

/** The files of each shard, `count` of them, the longest dealt first to the lightest shard (on a tie, the
 * first). Deterministic: ties between files go by name. */
export const partition = (
  files: readonly string[],
  durations: Readonly<Record<string, number>>,
  count: number,
): string[][] => {
  const weight = (file: string): number => durations[file] ?? UNKNOWN_MS;
  const ordered = [...files].sort((a, b) => weight(b) - weight(a) || (a < b ? -1 : a > b ? 1 : 0));
  const shards: string[][] = Array.from({ length: count }, () => []);
  const loads: number[] = Array.from({ length: count }, () => 0);
  for (const file of ordered) {
    let lightest = 0;
    for (let i = 1; i < count; i++) if ((loads[i] ?? 0) < (loads[lightest] ?? 0)) lightest = i;
    shards[lightest]?.push(file);
    loads[lightest] = (loads[lightest] ?? 0) + weight(file);
  }
  return shards;
};
