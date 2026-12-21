/** The planner's 30 simulated days (simulation-months.ts) for yue, uz, tok, grc, chg and mnc. Split from simulation-others.test.ts (2026-12-21):
 * at 345 s it was the longest file of core's tests, and a file is never split across CI's shards. */
import { describeMonths } from "./simulation-months.ts";

describeMonths(
  [
    ["yue", undefined, 3, 1.3],
    // Cantonese in Jyutping (ADR 0126): the same course, typed and read in Jyutping.
    ["yue", "yue-Latn/jyutping", 20, 1.3],
    ["uz", "uz-Latn/standard", 4, 1.0],
    ["uz", "uz-Cyrl/standard", 5, 1.6],
    // Toki Pona (ADR 0086): in sitelen Lasina and in sitelen pona.
    ["tok", "tok-Latn/standard", 16, 1.3],
    ["tok", "tok-Qaap/sitelen-pona", 17, 1.6],
    // Attic Greek (ADR 0087): polytonic, every word with its vowel lengths pinned.
    ["grc", undefined, 18, 1.0],
    // Chaghatay (ADR 0128): read and written, in the Arabic script and in Schluessel's transliteration.
    ["chg", "chg-Arab/standard", 21, 1.3],
    // Manchu (ADR 0168): read and written, in its vertical script and in Möllendorff's transliteration.
    ["mnc", "mnc-Mong/standard", 28, 1.0],
    ["mnc", "mnc-Latn/mollendorff", 29, 2.0],
  ],
  [
    ["yue", undefined, 9, 2.0],
    ["grc", undefined, 19, 2.0],
  ],
);
