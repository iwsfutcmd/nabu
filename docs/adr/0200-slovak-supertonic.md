# 0200. Slovak's voices are Supertonic 3

- Status: Accepted (the owner, 2027-01-01, in chat: "Accept ADR 0200")
- Date: 2027-01-01
- Amends: [0155](0155-slovak.md) (its voice, Piper's `sk_SK-lili-medium`)
- Builds on: [0078](0078-random-voices.md) (a cast shares a course's items), [0091](0091-voice-quality.md)

## Context

The owner went through the Slovak clips the round trip had failed
([#581](https://github.com/iwsfutcmd/nabu/issues/581)). Most were right, but lone words came out garbled often enough to
need a carrier sentence, four were still wrong after that, and "the voice is in general kind of noisy" (2026-12-31).

The noise is in the voice. Neither filtering it (DeepFilterNet) nor sampling with less randomness lowered the noise we
measure in its loud speech.

Ten voices then read the same thirteen lines, eight sentences and five lone words, and the owner heard them without names
(2027-01-01). Whisper (large-v3-turbo) transcribed each:

| Voice | Lines heard exactly, of 13 | The owner |
| --- | --- | --- |
| Piper lili, as shipped | 1 | good |
| lili, denoised | 2 | good |
| lili, less random and denoised | 3 | good |
| OmniVoice, cloning lili | 8 | good |
| Regulus (a man, CC BY-SA 4.0) | 8 | good |
| Supertonic 3 F1, F2 | 10, 10 | good |
| **Supertonic 3 F4** | 8 | **"best by far"** |
| **Supertonic 3 M1** | 9 | **"best"** |
| Supertonic 3 M3 | 9 | not marked |

The marks judge the sound, the transcripts the words. Most of what
Whisper missed in the new voices is a mark (*Tóthová* as *Tothova*) or a figure for a number.

## Decision

- **Supertonic 3's presets F4 and M1** read Slovak, a woman and a man, each item given to one of them as ADR 0078 says: by
  the grammar where it says who speaks, else by the item's seed.
- **A provider `supertonic`**: `model` a commit of Supertone/supertonic-3, `voice` a preset, `language` one of its 31.
  Decoding steps (8) and speed (1.05, the package's normal and what was heard) are pinned, each clip is seeded, and
  near-silence at the edges is trimmed. It runs on a CPU, in the `tts` group, never in the speech image.
- **Every Slovak clip is made again.** What was marked on lili's clips does not carry over. lili's carrier sentence goes.
- **`nabu audio retake`** tries further takes of the clips the round trip did not pass, up to five of each, and keeps the
  one heard best. A preset says most short lines right and garbles some (*Hneď*, *Gábor*), and another seed says them
  right. It serves any voice that samples with a seed. A clip somebody has judged is left alone.
- Clips that still fail stay out of bundles until someone hears them, as always.

## Licence

The model is under the BigScience OpenRAIL-M licence. It claims no rights in what the model says (section 6). Its use
restrictions bind what is done with the clips, and one asks that generated content be shown as such: the player already
labels every synthesized clip. SPDX has no identifier for it, so the clips carry `LicenseRef-BigScience-OpenRAIL-M`.

## Consequences

- Men's lines are read by a man.
- The same model reads 30 other languages, Spanish and Arabic among them. It was not weighed for them here: its voices are
  presets, so it cannot take a regional accent from a speaker, which is what Spanish needs (#820).
