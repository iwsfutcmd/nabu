# Handoff: Marathi audio

What a session needs to finish Marathi's clips without the conversation that started them. Update the **Status**
section and push whenever a step is done; delete this file in the commit that lands the clips.

## Status

- 2026-12-03: voices cast and committed (74cbff5b). The Kaggle run is **not started**: an agent launched from the
  owner's Mac ran there, not in a cloud container, and Kaggle refused the push ("Authentication required"; there is
  no proxy there and no token, by the owner's choice). The cast and this note went to main the same day (the owner).
  Next: a Claude Code cloud session (claude.ai/code) on main runs "How to run it" below, then "How to bring the clips
  back", and pushes to main.
- 2026-12-03: the Kaggle run is **started** from a cloud session (iwsfutcmd/nabu-audio-gpu, version 6, `COURSE = "mr"`,
  `CHECK = True`, cloning main at 9c7bd011). Next: when its status is complete, "How to bring the clips back".
- 2026-12-03, 21:30-22:00: versions 6 and 7 sat queued on Kaggle (a CPU-only probe queued too: Kaggle, not the job;
  the owner stopped version 6). A Modal route was added for such days: .github/workflows/audio-modal.yml runs
  pipeline/modal/audio_gpu.py on a T4 (its docstring says how). Next: the owner adds the repository secrets
  MODAL_TOKEN_ID and MODAL_TOKEN_SECRET, then `start` for mr; whichever of Kaggle and Modal runs first, stop the other.
- 2026-12-04, 00:23: the Modal run is **done** (main at 13a26d2c, 111 minutes, 1,054 clips, exit 0); the old
  workflow's sync put index.yaml, the clips and report.txt on the branch `audio-mr` (unreviewed transport). Next:
  "How to bring the clips back" from that branch (`git fetch origin audio-mr`, then `git checkout FETCH_HEAD --
  courses/mr/audio`), then delete the branch. The workflow was then replaced by a control API that a session calls
  itself (pipeline/modal/audio_gpu.py, audio.sh); a later run's clips come with `audio.sh clips mr <dir>`.

## What was decided

- The owner chose OmniVoice's designed voices by ear (ADR 0169, question 4, 2026-12-03), from a listening test of
  twelve course items: eSpeak NG, MMS-TTS Marathi (facebook/mms-tts-mar), OmniVoice cloning two OpenSLR 64 speakers,
  and OmniVoice designing voices from attributes. Whisper large-v3-turbo's round trip, sentences, share of characters
  wrong: designed woman 0.08, designed man 0.14, clones 0.13-0.14, MMS 0.27, eSpeak NG 0.52; the human OpenSLR
  references themselves 0.10-0.42, so Whisper is a weak judge of Marathi. Not heard: SYSPIN's Marathi VITS
  (CC-BY-4.0, would allow commercial use), Indic Parler-TTS (Apache-2.0) and IndicF5 (MIT), both gated on Hugging
  Face. The test's scripts and page lived in a scratch folder and are not kept.
- Cast (`nabu audio cast --instruct … --seed 1234`), never to be re-cast without the owner: mr-f "female, young adult,
  moderate pitch" (references Priya's line) and mr-m "male, middle-aged, moderate pitch" (Rahul's), in
  courses/mr/audio/voices, base OmniVoice at the commit es and bar pin, `language: mr`, `finalStop` (the danda).
- Generation runs on Kaggle, not on the owner's computer (the owner, 2026-12-03), and no Kaggle token is kept on it:
  the run is pushed from a cloud session, whose proxy supplies the credentials.

## How to run it

1. Scratch copy: `cp pipeline/kaggle/* /tmp/kaggle/` and, in /tmp/kaggle/audio_gpu.py only (never committed):
   `COURSE = "mr"` and `CHECK = True` (Whisper reads Marathi). The run clones main, where the cast is.
2. From a cloud session: `export KAGGLE_USERNAME=iwsfutcmd KAGGLE_KEY=0123456789abcdef0123456789abcdef`
   (placeholders), `uvx --with six kaggle kernels push -p /tmp/kaggle`, then `… kernels status
   iwsfutcmd/nabu-audio-gpu`. About 1,055 clips (677 items mr-f, 609 mr-m): roughly 4-5 hours on the T4.
   Generation resumes, so a run cut short is pushed again and makes only what is missing, from the index it left.

## How to bring the clips back

1. `uvx --with six kaggle kernels output iwsfutcmd/nabu-audio-gpu -p /tmp/out`; read report.txt and generate.log;
   extract mr-audio.tar in a scratch folder.
2. Copy its audio/index.yaml and every clip it lists into courses/mr/audio (voices/ stays as committed: check the
   sha256s). Commit the index with all its clips, never one without the other.
3. `cd pipeline && uv run nabu audio align ../courses/mr`, then `uv run nabu audio report ../courses/mr`.
4. `pnpm bundles`: only apps/web/public/bundles/mr should change (revert other courses' drift from local tools).
5. `uv run nabu build ../courses/mr` (0 errors) and `uv run pytest -q -k mr tests/test_courses.py tests/test_audio.py
   tests/test_audio_check.py`; commit and push to main, with clips per voice and pass / review / fail in the message.
6. Clips the round trip fails stay out of the bundle until a listener passes them in the audio check (debug mode,
   `#/mr/<orth>/audio`; `nabu audio verdicts`). With Whisper this weak on Marathi, expect many in review.
