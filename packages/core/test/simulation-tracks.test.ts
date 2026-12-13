/**
 * The planner's 30 simulated days (simulation-months.ts) on every closed-first track (ADR 0162, 9): the closed
 * classes first, in units of their own. fa's are in simulation-lzh-apc-fa.test.ts.
 */
import { describeMonths } from "./simulation-months.ts";

describeMonths([
  ["apc", "apc-Arab/standard", 40, 1.3, "closed-first"],
  ["chg", "chg-Arab/standard", 41, 1.3, "closed-first"],
  ["uz", "uz-Latn/standard", 42, 1.3, "closed-first"],
  ["hbo", undefined, 43, 1.0, "closed-first"],
  ["sk", undefined, 44, 1.3, "closed-first"],
  ["es", undefined, 45, 1.3, "closed-first"],
  ["yue", undefined, 46, 1.3, "closed-first"],
  ["lzh", undefined, 47, 1.3, "closed-first"],
  ["mnc", "mnc-Mong/standard", 48, 1.3, "closed-first"],
  ["mr", undefined, 49, 1.3, "closed-first"],
  ["jv", "jv-Java/simplified", 50, 1.3, "closed-first"],
]);
