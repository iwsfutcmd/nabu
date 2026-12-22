# 0184. The release rule for lexical swaps: twenty read, stale ones dropped, rejections kept

- Status: Accepted (the owner, 2026-12-22,
  [#552](https://github.com/iwsfutcmd/nabu/issues/552#issuecomment-7967359776): "Accept … 0184 …")
- Date: 2026-12-20
- Amends: [0171](0171-composed-sentences.md) (Rulings of 2026-12-15, "Releases, by kind": "`release` keeps a course's
  lexical swaps while the sample signs off at least one lexical swap and every sentence it names is still composed as
  it was read; how large a sample must be is not ruled (one is enough, for now)")
- Issue: #135 (follow-up to #103, #132)
- The owner, 2026-12-20, on #135, as proposed: "1. Sample size (1B): at least 20 signed-off lexical swaps before a
  course's release build ships its lexical swaps. 2. Stale entries (2B): drop them and count the rest against the
  minimum. If the count falls under 20, the release ships no lexical swaps until more are read. 3. Record rejections.
  A composed sentence the reviewer marks wrong is kept in the file as a rejection, not deleted. It blocks the course's
  lexical swaps from release until the rules or composer change and that id no longer composes as it was read.
  4. `nabu review sample --top-up`. It offers only as many new lexical swaps as it takes to get back to 20 valid
  sign-offs." And on #161, the same day: lexical swaps are lenient; "a reviewer rejects ungrammatical swaps, not
  absurd ones."

## Context

ADR 0171 left the size of a course's read sample of lexical swaps open, shipping all of them once one was signed off,
and any entry no longer composed as it was read turned them all off: a one-word fix to a source sentence would stop
every lexical swap of the course. A sentence the reviewer found wrong was only taken out of the file, so nothing kept
a known fault from shipping once the rest held.

## Decision

courses/<id>/composed-review.yaml (schemas/composed-review.schema.json) holds sign-offs and, now, `rejections`: each a
composed sentence's id, the sha256 of what the reviewer saw (core `composedSignoffText`), who, when and `reason` (what
is ungrammatical). Over a build (`sample_of`, pipeline/src/nabu/review):

- A sign-off counts while the build composes its sentence as it was read and the swap is lexical. One composed
  otherwise now, or no longer composed, is **dropped, not counted** (the release lists them, as a warning).
- The sample **holds** with at least **20** counted lexical sign-offs (`MIN_LEXICAL_SAMPLE`) and **no rejection the
  build still composes as it was read**. A rejection composed otherwise now (the rules or the composer changed) is
  lifted, and stays in the file as a record.
- A release (compiler/release.py) ships the course's lexical swaps, with their reviewed sources, only while the sample
  holds; grammatical swaps ship as before. `nabu build --release` says why none shipped: the rejections still
  composed, or how many of the twenty are signed off.

Commands:

- `nabu review sample <course> --out f.json` prints 20 lexical swaps not yet counted or rejected, spread by a hash of
  their ids; `--top-up` offers only as many as the sample lacks (none once it holds). Its output tells the reviewer
  what to reject: **an ungrammatical sentence** (a verb missing an argument it requires, a wrong case, adposition or
  agreement), **never an absurd one** ("drink a chicken" is right).
- `nabu review reject <course> <id>… --reason … --reviewer human:<id>` records rejections, replacing a sign-off of the
  same sentence; `nabu review apply` of a later sign-off replaces a rejection: the latest reading stands.

## Consequences

- A course needs twenty read lexical swaps before its release has any: about half an hour of reading. 0 faults in 20
  bounds the fault rate under about 14% (the rule of three); a broad rule change that leaves most entries valid can still
  change sentences no one read, which the minimum does not see.
- A fault found stays visible until it is fixed, and fixed means the build no longer composes that sentence as read.
- No course has a composed-review.yaml yet, so no release changes today.
