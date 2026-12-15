# Working a parity issue

This is the brief for an agent picking up an issue of milestone 1, *Architecture parity with chg* (epic #30). It is
written so that a new chat needs only one line from the owner:

> Work the next parity issue in iwsfutcmd/nabu, following docs/parity/README.md.

or, for a given issue:

> Work issue #N in iwsfutcmd/nabu, following docs/parity/README.md.

## 1. Read first

1. `CLAUDE.md`, all of it. It is the project's law. The sections that matter most here are "Merging lexemes notes"
   (and its "Merging across words"), "Composite lexemes notes", "Gate notes", "Composed sentences notes", "Tracks
   notes", "Rules notes" and the notes of the course you are working on.
2. The epic, #30: what R, P, C, G and T mean, and the rules for every issue.
3. Your issue and its parent (the course's "reach chg's architecture" issue). Read the comments too: an earlier
   agent may have left notes.
4. The ADRs it names. chg is the model for everything: `lexicons/chg/language.yaml`, `docs/rules/chg.md`,
   `docs/rules/chg-phrases.md`, `courses/chg/course.yaml`.
5. The course's notes in the reference library (`cd pipeline && uv run nabu refs find …`; `nabu/notes/<course>/`):
   its generator and what earlier sessions learned. The library is private: never copy its text into the repo,
   issues or commits.

## 2. Pick and claim an issue

```sh
docs/parity/next.sh          # open issues whose blockers are all closed, lowest wave first
```

It lists only issues that are ready: open, in the milestone, not a parent, not labelled `needs owner` or
`in progress`, and every *blocked by* issue closed. Take the first one unless the owner named another. If you were
given an issue that the script does not list, check why (a blocker still open, `needs owner`) and stop to say so.

Claim it before any work, so a second chat does not take it:

```sh
gh api -X POST repos/iwsfutcmd/nabu/issues/N/labels -f 'labels[]=in progress'
```

If you stop without finishing, remove the label and leave a comment saying where you stopped.

## 3. The waves

Labels `wave 2` … `wave 6` give the order (`docs/parity/next.sh` sorts by them). *Blocked by* links enforce what
must come first; the waves are the recommended order among what is ready.

| Wave | Issues | Why this order |
|---|---|---|
| 1 | #31 parity report, #100 gate credit, #102 atoms by sound, #104 composer faults | groundwork every stage uses |
| 2 | #32 gate simulation for every course, then #101 one pass counts for every ready target, then #33 the general gate builder; #103 release by kind (independent) | pool sizes shrink before anyone writes pools |
| 3 | uz (#92–#95, the pilot), jv (#68, #69); bar #41 and grc #57 (closed-first tracks) may run here too | uz is closest to chg (sound-chosen, Turkic); each later course's stage waits on uz's same stage; all wait on #31, since *Done when* is read off its report |
| 4 | yue, lzh, tok | no inflection: mostly the phrase merge and composition |
| 5 | fa, mnc, bar (bar's closed-first track #41 first) | sound-chosen or simpler |
| 6 | es, mr, apc, hbo, grc, sk (grc's closed-first track #57) | class-chosen endings (#102); sk has the largest pool |

The pilot (uz) is how the stages are learned. Whoever works a uz stage adds what they learned to section 5 below:
commands that were missing, traps, what took longest. Later agents read it.

## 4. Doing the work

- Set up a fresh container as CLAUDE.md says ("Fresh cloud container setup"). `--no-group speech` is enough unless
  your stage touches audio.
- Mechanisms are general: never a special case for one course in core, the compiler, the composer or the builder.
  If the general mechanism cannot state what the course needs, extend it for every language (with conformance
  vectors in both harnesses) or stop and ask.
- Realising, spelling, merging, matching and finding heads are core's (core-cli from Python). Never in Python.
- New sentences are drafts: `llm:` provenance, `status: draft`, REVIEW. Facts from references, never their example
  sentences.
- A linguistic call you cannot make from the course's references and notes goes to the owner: comment on the
  issue with the question (examples, options, your lean), add the label `needs owner`, remove `in progress`, and
  stop that part. Do the rest if it does not depend on the answer.
- After changing a course: `pnpm bundles`. Golden files only with `UPDATE_GOLDEN=1` for a deliberate change, each
  explained in the commit.
- Check the stage with `cd pipeline && uv run nabu parity <course>` (#31). The issue's *Done when* is read off it.
  Regenerate the committed parity record with the command its test names, in the same commit.

## 5. What the pilot learned

(The uz and jv agents fill this in.)

## 6. Landing

1. `pnpm lint`, `pnpm typecheck`, the pipeline tests, `pnpm conformance` if you touched rules or vectors, and the
   tests of the packages you changed. The fixture courses must stay green.
2. Commit with conventional commits. Every commit message ends with the attribution lines the session gives you.
   No model names in commits, code or docs.
3. `git fetch origin main && git rebase origin/main`. Committed bundles and records conflict often: never
   hand-merge a bundle; re-run `pnpm bundles` (and the parity record's update) after the rebase, then re-run the
   tests. Push with `git push origin HEAD:main` (pushing to main is fine here; never force-push main).
4. Comment on the issue: what was done, the parity line before and after, anything left open (each open thing as a
   new issue in the milestone, labelled and linked). End every GitHub comment with:

   ```
   ---
   _Generated by [Claude Code](https://claude.ai/code)_
   ```
5. Close the issue as completed and remove `in progress`. If it was the parent's last open stage, close the parent
   too with the course's parity line.
6. Update CLAUDE.md where a mechanism or a course's conventions changed, in a line, in the section it belongs to.
   Never mark an ADR Accepted: only the owner does.
