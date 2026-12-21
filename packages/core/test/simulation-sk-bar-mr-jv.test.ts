/** The planner's 30 simulated days (simulation-months.ts) for sk, bar, mr and jv. Split from simulation-others.test.ts (2026-12-21):
 * at 345 s it was the longest file of core's tests, and a file is never split across CI's shards. */
import { describeMonths } from "./simulation-months.ts";

describeMonths(
  [
    // Slovak (ADR 0155): six cases, aspect and a past that agrees with who speaks.
    ["sk", undefined, 22, 1.0],
    // South Tyrolean (ADR 0156): a dialect with no norm, its everyday spellings free.
    ["bar", undefined, 24, 1.0],
    // Marathi (ADR 0169): Devanagari, a verb that agrees with who speaks, postpositions on the oblique.
    ["mr", undefined, 30, 1.0],
    // Javanese (ADR 0174): aksara Jawa and PUJL Latin, in every speech level.
    ["jv", "jv-Java/simplified", 32, 1.0],
    ["jv", "jv-Latn/pujl", 33, 2.0],
  ],
  [
    ["sk", undefined, 23, 2.0],
    ["bar", undefined, 25, 2.0],
    ["mr", undefined, 31, 2.0],
  ],
);
