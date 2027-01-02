# 0199. Practising the script by itself

- Status: Accepted (the owner, 2027-01-01, in chat: "Accept ADR 0199")
- Date: 2026-12-31
- Amends: [0088](0088-script-tracks.md) (its templates were for a script node's own lesson only)
- Builds on: [0149](0149-script-first-by-orthography.md) (after the track, letters are assumed and watched: no schedule)

## Context

A learner who is rusty at a script asked for a way to practise it whenever they like
([#785](https://github.com/iwsfutcmd/nabu/pull/785), [#795](https://github.com/iwsfutcmd/nabu/issues/795)). A script
track's lessons can be replayed one at a time, and nothing mixes them. Letters never come up in review, on purpose (ADR
0149). In a course whose reading is shown but never asked (Marathi's), nothing past the letters row practises reading the
script by itself.

## Decision

- **A practice session called Letters**, beside Review and Mistakes on the course page (session mode `script`): up to
  twelve cards of the script track's own templates, over the letters and words of the script nodes the learner has done.
  Four letters to read, a round of others to match, then four words to read and three to write.
- **It schedules nothing.** Only the learner starts it. Nothing in it is ever due, and Continue never offers it. ADR
  0149's rule stands.
- **What is known least comes first:** the letters whose recall the learner model puts lowest, by reading for the cards
  that read and by writing for those that write. A word is known as well as its weakest letter. For a learner who tested
  out, no letter has a memory, so the draw is even.
- **It is offered once one script node is done, or tested out of.** Before the first, the row itself is the practice.
- **To a deployment's gate it is practice**, as Review and Mistakes are: hearts are never spent in it, and finishing it
  restores them.

## Not decided here

- **Whether a shown-only transcription (Marathi's) gets an `answer`**, so that lessons and reviews ask a word's reading. It
  is a larger change, to what the course asks of a word.
- **Words of the course outside the script track.** Their Latin readings are not in the bundle as the track's are. They
  could be added once the mode is used.

## Consequences

- `session_started` and `session_completed` take a mode more. An older server refuses such an event and names it; the
  device keeps it aside and sends it again on a new build (ADR 0036's outbox), so servers are updated first.
- The planner has a branch of its own for it (`scriptPractice`, core lesson/script.ts); lessons, reviews and golden files do
  not change.
