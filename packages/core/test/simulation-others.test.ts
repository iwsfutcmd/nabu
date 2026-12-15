/** The planner's 30 simulated days (simulation-months.ts) for the courses not simulated in the other simulation files. */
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
    // Slovak (ADR 0155): six cases, aspect and a past that agrees with who speaks.
    ["sk", undefined, 22, 1.0],
    // South Tyrolean (ADR 0156): a dialect with no norm, its everyday spellings free.
    ["bar", undefined, 24, 1.0],
    // Manchu (ADR 0168): read and written, in its vertical script and in Möllendorff's transliteration.
    ["mnc", "mnc-Mong/standard", 28, 1.0],
    ["mnc", "mnc-Latn/mollendorff", 29, 2.0],
    // Marathi (ADR 0169): Devanagari, a verb that agrees with who speaks, postpositions on the oblique.
    ["mr", undefined, 30, 1.0],
    // Javanese (ADR 0174): aksara Jawa and PUJL Latin, in every speech level.
    ["jv", "jv-Java/simplified", 32, 1.0],
    ["jv", "jv-Latn/pujl", 33, 2.0],
  ],
  [
    ["yue", undefined, 9, 2.0],
    ["grc", undefined, 19, 2.0],
    ["sk", undefined, 23, 2.0],
    ["bar", undefined, 25, 2.0],
    ["mr", undefined, 31, 2.0],
  ],
);
