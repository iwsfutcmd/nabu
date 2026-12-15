# pipeline/

Python side of Nabu (gameplan §5, §7): the content compiler, analyzers, TTS and alignment, LLM
authoring and model training. Managed with [uv](https://docs.astral.sh/uv/). Grading, realising and
spelling are never done here: the pipeline asks `@nabu/core` through `core-cli` (`src/nabu/corecli.py`).

Contents:
- `src/nabu/schema/models.py`: Pydantic v2 models generated from `/schemas` (never hand-edited).
- `src/nabu/compiler/`: the course compiler, `nabu build` (courses and lexicons in, content-addressed
  bundles out; `nabu lints` lists every check, each with a fixture in `tests/fixtures/`).
- Tools that write or check course sources: `nabu readings`, `jyutping`, `tiberian`, `attic`,
  `sitelen-pona` (readings and scripts), `nabu forms` (lexical forms against the rules), `projections`,
  `atoms`, `gates`, `heads`, `compose` and `variants` (gates and composed sentences).
- `nabu audio` (synthesis, alignment, the round trip, recordings, the audio check's verdicts), with the
  GPU paths in `kaggle/` and `modal/` and the voices that need their own Python in `runtimes/`.
- `nabu reports`, `corrections`, `review` (reports, learners' corrections and sign-offs into the
  sources), `nabu author` (LLM drafts), `nabu refs` (the reference library), `nabu speech serve`,
  `nabu calibration` (with `notebooks/calibration.py`), `nabu tables`, `nabu fonts`,
  `nabu import-librelingo`.

`uv run nabu --help` lists every command.

```sh
uv sync                      # create .venv (--all-groups adds PyICU, speech, Piper and OmniVoice)
uv run nabu build ../courses/<id>
uv run nabu validate ../profiles/*.yaml
uv run pytest
pnpm codegen                 # from the repo root: regenerate TS and Python types
```
