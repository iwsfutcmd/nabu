# 0201. Spanish's voices are Qwen3-TTS, cloning Cuban speakers

- Status: Proposed
- Date: 2027-01-01
- Amends: [0076](0076-cuban-spanish.md) (who clones the recordings), [0078](0078-random-voices.md) (es's cast)
- Builds on: [0091](0091-voice-quality.md)

## Context

The owner listened to the course's Spanish clips: "almost unusable … scrap the es audio and start from scratch. We should
test out several es models and find one that actually works" (2026-12-31,
[#820](https://github.com/iwsfutcmd/nabu/issues/820)). OmniVoice copied the accent well, and the breath and the hiss of its
recordings with it; its man was an actor in a radio drama, and sounded like one.

Nine ways of making a voice read the same lines, and the owner marked them on a page:

| Way | Woman | Man |
| --- | --- | --- |
| OmniVoice, as shipped | maybe: "good accent, too much noise and inbreath" | no: "like a clown" |
| OmniVoice, a cleaned recording | maybe: "very breathy" | no: "clowny" |
| VoxCPM2, cloning | maybe: "still breathy" | no: "clowny" |
| VoxCPM2, designed | no: "noisy, bad accent" | maybe: "noisy" |
| **Qwen3-TTS, cloning** | **good: "good accent, low noise, but a little bit of inbreath at the beginning"** | no: "weird voice" |
| Qwen3-TTS, designed | no: "too neutral of an accent" | no: the same |
| Chatterbox Latin America | no: "too neutral" | no: "weird voice, neutral accent" |
| ZONOS3-Mini, cloning | no | maybe: "decent accent, little bit of a weird voice" |
| MOSS-TTS Local, cloning | left out: it reads out its reference | |

So the accent comes only from a cloned Cuban speaker, and a clone is as good as who it copies: every clone of the actor was
refused. About twenty hours of openly licensed Cuban radio were searched for men who speak plainly, and Qwen3-TTS copied
seven of them. One was good to the owner's ear, five a maybe and one a no (2027-01-01).

## Decision

- **Qwen3-TTS 1.7B Base clones two Cuban speakers**: the woman es already had (`zapata-f`, CC0), and the man
  marked good (`coral1-m`), a man in the first chapter of the same radio drama (CC BY 4.0). Each recording is cleaned once
  (DeepFilterNet) before it is a reference.
- **A provider `qwen`**, in a runtime of its own (pipeline/runtimes/qwen): its package pins a transformers release the
  rest of the pipeline does not use. `model` is a commit; each clip is seeded, and made again alike on the same machine.
- **The breath before the first word is cut**, where there is one: from the clip's start to the onset of its speech. A soft
  first consonant (*sí*, *cien*) is speech, and stays.
- **Every Spanish clip is made again**, heard by the round trip, and tried again where it was doubted (`nabu audio retake`,
  ADR 0200). Each voice reads the items it would have.
- **A slow voice is split over machines**: `nabu audio generate --shard k/n` makes one part, and `nabu audio join` brings the
  parts together.

## Licence

Weights and package are Apache-2.0, where OmniVoice's weights were CC BY-NC 4.0: Spanish clips may now be used
commercially. Each credits the recording its voice copies.

## Consequences

- It is slow on a CPU, about half a minute a clip: a whole course is some 24 hours, split over several Kaggle sessions.
- The other courses that clone with OmniVoice stay as they are: what was refused here was these voices, not the model.
