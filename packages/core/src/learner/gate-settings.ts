/**
 * The gate's settings (ADR 0173, the owner, 2026-12-10: one of each to begin with, "let's make that variable";
 * REVIEW: raised only against the simulation and real logs). Every count of passes or re-confirmations reads these.
 * A module of their own: the fold reads them, and nothing here reads the fold as it loads.
 */
export const GATE = {
  /** Passes in each direction that make a target learned, each on a sentence never seen, each on a later local date. */
  passes: 1,
  /** First tries right on cards producing a part a gate bumped (typed or built), on any day, that re-confirm it. */
  reconfirm: 1,
  /** Gate cards a lesson or review may end with (REVIEW: one per target; tuned only against the simulation). */
  perSession: 2,
} as const;
