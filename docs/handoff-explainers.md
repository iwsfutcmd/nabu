# Handoff: updating the two explainers

Written 2026-12-04 so a new chat can refresh the two explainer pages. Read CLAUDE.md first. The companion handoff on
the morphology work they describe is docs/handoff-provisional.md.

## The two pages

| Page | File | Artifact | As of |
|---|---|---|---|
| **How Nabu Works**: the whole system, graded station by station (§1 Shape … §18 What next) | docs/explainers/architecture.html (about 225 KB, 1,500 lines) | slug `e54d2948-0c90-4fb5-987e-19ee354e1b68`, https://claude.ai/artifact/VKH3sr5mdThwQdL7QVsoP5 | `0fca2c58`, 2026-12-15 (issue #29) |
| **How each word is accounted for**: what the token check finds per course (§1 the check, §2 the table, §3 examples, §4 apc/es/hbo taken apart, §5 how to read the counts) | docs/explainers/rules-and-stored-forms.html (about 62 KB) | slug `6e8d42e4-3cdd-43e5-8555-0006dd6011b9`, https://claude.ai/artifact/EenLUt7wy85obpZiep381W | `0fca2c58`, 2026-12-15 (issue #29), all fifteen courses |

Both pages are self-contained HTML, edited in place. No generator survives for them: edit the HTML directly. Each has
an "as of" line near the top (`<p class="asof">`, with the date and the commit), which must be updated with every
refresh. They link each other: architecture §4's table note links the companion, and the companion says it is a
companion to §4.

The per-language plans in docs/explainers/provisional/*.html are separate pages, listed in handoff-provisional.md.

## Terms (the owner's; keep them exactly)

- **Simple:** one lexeme, its own form, no rule ran.
- **Regular:** the rules predict it. That covers several lexemes merged, or one lexeme a rule changes (hbo's pause
  forms).
- **Irregular:** a stored form blocks the rules' form for good (`status: listed`). Example: *went* for *goed*.
- **Provisional:** a stored form standing in for a rule not yet written, i.e. rule debt (`status: pinned`).

Never go back to "by rules", "merged", "listed" or "pinned" as headings; the owner found them confusing. The lexicon
words appear only in `<code>`, as what the term is in the data.

## Where the numbers come from

1. **Tokens, irregular, provisional:** run `cd pipeline && uv run nabu forms ../courses/<id>`.
   - Tokens is its "Tokens" line.
   - Irregular and provisional are its "By a pinned or listed form" list, summed by status: `listed` is irregular,
     `pinned` is provisional. Also sum it by lexeme for the "(N forms)" in brackets.
2. **Simple vs regular:** `nabu forms` doesn't split them. Run the script, which takes a few minutes for each big
   course:
   ```
   cd pipeline && uv run python ../docs/explainers/tools/count_kinds.py apc es hbo ...
   ```
   - `one` = simple.
   - `one+steps` + `several` = regular.
   - `form` = irregular + provisional.
   - `unacc` must be 0.
3. **Examples (§3 of the companion):**
   ```
   cd pipeline && uv run python ../docs/explainers/tools/examples_by_kind.py <ids> > /tmp/ex.json
   ```
   This gives the commonest tokens of each kind per orthography, with the lexemes each lists. Pick the tokens a reader
   recognizes, not just the most frequent particles.
4. **The rest of architecture.html** (sentences, ADR counts, CI state, faults): re-take each figure from the files.
   The 12-03 edition refreshed counts from the files and carried the faults list over except where marked; do the
   same.

Tokens count once per orthography: apc, uz, mnc and tok count every word twice. Say so in the table note, as the page
does now.

## What has changed since the 12-15 counts

The 12-15 edition counted all fifteen courses at `0fca2c58`: 101,323 tokens, 56,840 simple, 40,465 regular, 4,018
irregular (505 forms), 0 provisional, 0 unaccounted. Recount from there:

- Anything in `git log 0fca2c58..origin/main -- lexicons courses` (other chats also push to main).
- uz grew from 4,834 to 5,008 tokens between the 12-09 and 12-15 counts because of 74d6e8a7 and b531d9cf (2026-12-09,
  ADR 0172: every allomorph a track teaches written on two words of its lessons), which landed after the 12-09 count's
  dc064af5: 32 sentences in both scripts, 87 tokens in each. The pages say so (issue #108).

## How to edit and check

- **Mark language text up properly:** every piece of language text is a `<span lang="…">`, with `dir="rtl"` for
  Arabic and Hebrew script. Escape invisibles (ZWNJ, bidi controls) as entities, never literal; grep for literals
  before committing.
- **Look at the result:** screenshot with Playwright, which is preinstalled (`require('playwright')`):
  `page.goto('file:///home/user/nabu/docs/explainers/<file>.html')`, fullPage. Check the RTL spans and that the
  tables don't overflow on a phone width (about 390 px).
- **Commit, push a branch and open a PR** (never push to main, the owner, 2026-12-16): use a conventional `docs(explainers): …` message with the session's attribution lines.
  On a rejected push, fetch and merge (never rebase or force), then push.
- **Republish each artifact:**
  1. `get_artifact(slug)` for the live version.
  2. `list_files` (the page is served as `index.html`).
  3. `publish_files` with `slug`, `base_version` and `files: [{as: "index.html", path: <absolute path>}]`.
  4. Keep the title. Both are private (`read: owner`), so no `shared_live` is needed unless that has changed.

## Known gaps worth fixing while there

- The companion's §5 "How to read the counts" still describes hbo's debt in the 12-03 grouping. The hbo plan page
  (docs/explainers/provisional/hbo.html) now groups it into eight pieces; link it rather than repeat it.
- Architecture §18 "What to do next" predates the owner's plan (provisional to zero, then irregular to the minimum).
  Add that plan and link the five plan pages.
