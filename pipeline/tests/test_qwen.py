"""Qwen3-TTS (ADR 0201): es's voices.

A stand-in engine tests the plumbing: the reference, language and seed each clip asks for, the
breath cut from its start, a run that never stops. Its samples are tones and levels, never
presented as the model's speech. Real synthesis needs the runtime (pipeline/runtimes/qwen).
"""

from __future__ import annotations

import math
from array import array
from pathlib import Path
from typing import Any

import pytest

from nabu.audio import providers
from nabu.audio.providers import (
    Caster,
    Designer,
    QwenProvider,
    Reference,
    Request,
    seed_of,
    without_breath,
)
from nabu.schema.models import AudioVoice

REVISION = "fd4b254389122332181a7c3db7f27e918eec64e3"
RATE = 24000


def sound(*parts: tuple[float, float]) -> bytes:
    """s16le PCM of a 200 Hz tone, for each (seconds, level in dB under full scale)."""
    out = array("h")
    for seconds, db in parts:
        top = 32767 * 10 ** (db / 20)
        count = round(seconds * RATE)
        out.extend(round(top * math.sin(2 * math.pi * 200 * i / RATE)) for i in range(count))
    return out.tobytes()


def seconds(pcm: bytes) -> float:
    return len(pcm) / 2 / RATE


def voice(**extra: Any) -> AudioVoice:
    return AudioVoice.model_validate(
        {
            "id": "ella",
            "provider": "qwen",
            "voice": "ella",
            "model": f"Qwen/Qwen3-TTS-12Hz-1.7B-Base@{REVISION}",
            "language": "es",
            "orthography": "es-Latn/standard",
            "reading": "text",
            "license": "CC0-1.0",
            **extra,
        }
    )


REFERENCE = Reference(Path("ella.wav"), "Buenos días.", "ab" * 32)


class FakeEngine:
    sampling_rate = RATE

    def __init__(self, *clips: bytes) -> None:
        self.calls: list[tuple[Any, ...]] = []
        self.clips = list(clips)

    def speak(self, text: str, language: str, prompt: Path, prompt_text: str, seed: int) -> bytes:
        self.calls.append((text, language, prompt, prompt_text, seed))
        return self.clips.pop(0) if self.clips else sound((0.5, -6))


def made(engine: FakeEngine, **extra: Any) -> QwenProvider:
    return QwenProvider(voice(**extra), REFERENCE, lambda repo, revision: engine)


def test_each_clip_clones_the_reference_in_the_models_name_for_the_language():
    engine = FakeEngine()
    requests = [Request("¿Qué bolá?", "ella"), Request("guagua.", "ella", take=1)]
    clips = made(engine).synthesize(requests)
    assert engine.calls == [
        (r.input, "spanish", REFERENCE.path, REFERENCE.text, seed_of(r)) for r in requests
    ]
    assert [(c.sample_rate, seconds(c.pcm), c.words) for c in clips] == [(RATE, 0.5, None)] * 2


@pytest.mark.parametrize(
    ("before", "kept"),
    [
        ([(0.2, -46)], 0.04),  # a faint breath: the margin before the speech is all that is left
        ([(0.1, -46), (0.06, -33), (0.06, -50)], 0.04),  # a louder one, with a gap after it
        ([(0.1, -46), (0.1, -28)], 0.14),  # a soft first sound, joined to the next, stays
        ([], 0.0),
    ],
)
def test_the_breath_before_the_speech_is_cut(before: list[tuple[float, float]], kept: float):
    pcm = sound(*before, (0.5, -6), (0.06, -50), (0.3, -8))
    assert seconds(without_breath(pcm, RATE)) == pytest.approx(0.86 + kept, abs=0.001)


def test_silence_is_left_as_it_is():
    assert without_breath(bytes(RATE), RATE) == bytes(RATE)
    assert without_breath(b"", RATE) == b""


def test_a_run_that_never_stops_is_tried_again():
    engine = FakeEngine(sound((32.0, -6)))
    request = Request("Sí.", "ella")
    [clip] = made(engine).synthesize([request])
    assert [c[-1] for c in engine.calls] == [seed_of(request), seed_of(request) + 1]
    assert seconds(clip.pcm) == 0.5


def test_identity():
    p = made(FakeEngine())
    assert p.version() == f"Qwen/Qwen3-TTS-12Hz-1.7B-Base#{REVISION}+qwen-tts-0.1.1"
    assert p.settings() == {"language": "es", "onset": "onset-1", "reference": "ab" * 32}
    assert p.seeded
    # It keeps a speaker's recording as its reference, and designs none.
    assert isinstance(p, Caster) and not isinstance(p, Designer)
    assert providers.provider(voice(), REFERENCE).name == "qwen"


def test_it_needs_a_reference_a_pinned_model_and_a_language_it_speaks():
    with pytest.raises(ValueError, match="no reference voice"):
        QwenProvider(voice(), None)
    with pytest.raises(ValueError, match="pinned"):
        made(FakeEngine(), model="Qwen/Qwen3-TTS-12Hz-1.7B-Base")
    with pytest.raises(ValueError, match="does not speak 'sk'"):
        made(FakeEngine(), language="sk")
