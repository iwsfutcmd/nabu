# Handoff: the Cuban Spanish course (es), what is left

**A record.** Its counts are of its time. What is left (listening, a native review) is in
[courses/REVIEW.md](../courses/REVIEW.md), `es`; `uv run nabu audio report ../courses/es` lists the clips held back now.

The course is done and on main: thirty units, A1 to B2, 1062 sentences, 741 KCs, 169 lessons, 30
stories and 10 scenarios, with the typed adaptive placement test. It builds with 0 errors and 0
warnings, and `pipeline/tests/test_courses.py` pins its shape. The brief is `courses/es/README.md`;
the decisions are ADR 0076 (the course) and ADR 0077 (placement); reviewer notes are in
`courses/REVIEW.md` § es. Delete this file once the list below is done.

## 1. Audio: the held-back clips

Every item has its clip: 2,939 in all, read by two cloned Cuban voices (coral1-m 1,470, zapata-f
1,469; ADR 0201), made in Qwen3-TTS on Kaggle's CPUs with the Whisper round trip. 2,908 passed it,
27 are marked for review (they ship) and 4 failed and are held back: *se* (twice), *en* and *hache*,
each too short for Whisper alone. Most of the rest are Whisper's own spelling (*ola* heard as
*hola*, *hache* as *H*, *congrí* as *con gris*), not bad clips. A listener decides them in the audio
check (`#/es/es-Latn.standard/audio`, debug mode), then `uv run nabu audio verdicts ../courses/es
<file> --reviewer human:<id>`; a rejected clip is made again as its next take by the next
`generate`. `uv run nabu audio report ../courses/es` lists them with what Whisper heard.

To make clips again (a changed sentence, a new voice), split the run over Kaggle sessions
(pipeline/kaggle/audio_gpu.py, its docstring says how; about half a minute a clip on a CPU), then:

```sh
cd pipeline
uv run nabu audio join ../courses/es <each part's audio directory>
cd .. && pnpm bundles
```

Commit `courses/es/audio/index.yaml` with every clip it lists (never one
without the other).

## 2. A native speaker's review

Every sentence, story and scenario is an LLM draft. `courses/REVIEW.md` § es lists what to check
first, unit by unit: Cuban usage and slang, Miami anglicisms (u29), facts in KC notes (exile dates,
music, Martí), and the Martí verse *En julio como enero* (the downloaded edition) against *como en
enero* (the song, some editions). Reviewers can sign off in the review workspace (`#/review`,
ADR 0074).
