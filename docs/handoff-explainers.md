# Handoff: updating the two explainers

Written 2026-12-04 so a new chat can refresh the two explainer pages. Read CLAUDE.md first. The companion handoff on
the morphology work they describe is docs/handoff-provisional.md.

## The two pages

| Page | File | Artifact | As of |
|---|---|---|---|
| **How Nabu Works**: the whole system, graded station by station (§1 Shape … §18 What next) | docs/explainers/architecture.html (about 190 KB, 1,460 lines) | slug `e54d2948-0c90-4fb5-987e-19ee354e1b68`, https://claude.ai/artifact/VKH3sr5mdThwQdL7QVsoP5 | main `41b2df5b`, 2026-12-03 |
| **How each word is accounted for**: what the token check finds per course (§1 the check, §2 the table, §3 examples, §4 apc/es/hbo taken apart, §5 how to read the counts) | docs/explainers/rules-and-stored-forms.html (about 42 KB) | slug `6e8d42e4-3cdd-43e5-8555-0006dd6011b9`, https://claude.ai/artifact/EenLUt7wy85obpZiep381W | main `41b2df5b`, 2026-12-03; es redone after the article change |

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

## What has changed since the 12-03 counts

Recount at least these:

- **es:** the article regularised, el agua / un alma by allomorph. es is now simple 5,573, regular 6,567, irregular
  875 (101 forms) and provisional 36. These numbers are already in both pages; check they still hold.
- **uz:** provisional 1 → 0 (hammasi, c90261c5). **Not yet reflected in either page.** The companion's table and its
  totals and the architecture §4 table need it.
- Anything in `git log 41b2df5b..origin/main -- lexicons courses` (other chats also push to main).

## How to edit and check

- **Mark language text up properly:** every piece of language text is a `<span lang="…">`, with `dir="rtl"` for
  Arabic and Hebrew script. Escape invisibles (ZWNJ, bidi controls) as entities, never literal; grep for literals
  before committing.
- **Look at the result:** screenshot with Playwright, which is preinstalled (`require('playwright')`):
  `page.goto('file:///home/user/nabu/docs/explainers/<file>.html')`, fullPage. Check the RTL spans and that the
  tables don't overflow on a phone width (about 390 px).
- **Commit and push to main:** use a conventional `docs(explainers): …` message with the session's attribution lines.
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
