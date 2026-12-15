/** The planner's 30 simulated days (simulation-months.ts) for Classical Chinese, Lebanese Arabic and Persian. */
import { describeMonths } from "./simulation-months.ts";

describeMonths(
  [
    ["fa", undefined, 1, 1.0],
    // Persian's closed-first track (ADR 0162): the closed classes first, in units of its own.
    ["fa", undefined, 26, 1.0, "closed-first"],
    ["apc", "apc-Arab/standard", 6, 1.3],
    ["apc", "apc-Latn/arabizi", 7, 1.0],
    // Classical Chinese (ADR 0071): recognize and produce only, no audio.
    ["lzh", undefined, 10, 1.3],
  ],
  [
    ["fa", undefined, 2, 1.6],
    ["fa", undefined, 8, 2.0],
    ["fa", undefined, 27, 2.0, "closed-first"],
    ["lzh", undefined, 11, 2.0],
  ],
);
