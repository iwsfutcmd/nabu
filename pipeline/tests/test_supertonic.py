"""Supertonic 3 (ADR 0200): sk's voices.

A stand-in engine tests the plumbing: the preset and language each clip asks for, a seed per clip,
the pinned steps and speed. Its samples are a level, never presented as the model's speech. Real
synthesis needs the tts group and the checkpoint, and runs only with NABU_SPEECH=1 (`test_live_*`).
"""

from __future__ import annotations

import os
from typing import Any

import pytest

from nabu.audio import providers
from nabu.audio.providers import Request, SupertonicProvider, seed_of
from nabu.schema.models import AudioVoice

REVISION = "3cadd1ee6394adea1bd021217a0e650ede09a323"


def voice(**extra: Any) -> AudioVoice:
    return AudioVoice.model_validate(
        {
            "id": "zena",
            "provider": "supertonic",
            "voice": "F4",
            "model": f"Supertone/supertonic-3@{REVISION}",
            "language": "sk",
            "orthography": "sk-Latn/standard",
            "reading": "text",
            "license": "LicenseRef-BigScience-OpenRAIL-M",
            **extra,
        }
    )


class FakeEngine:
    """Records what it is asked; speaks a level for `seconds`, in order, then for half a second."""

    sampling_rate = 44100

    def __init__(self, *seconds: float, unread: str = "") -> None:
        self.calls: list[tuple[Any, ...]] = []
        self.no_sign = unread
        self.seconds = list(seconds)

    def speak(
        self, text: str, voice: str, language: str, seed: int, steps: int, speed: float
    ) -> list[float]:
        self.calls.append((text, voice, language, seed, steps, speed))
        return [0.25] * round(self.sampling_rate * (self.seconds.pop(0) if self.seconds else 0.5))

    def unread(self, text: str) -> list[str]:
        return sorted({c for c in text if c in self.no_sign})


def made(engine: FakeEngine, **extra: Any) -> SupertonicProvider:
    return SupertonicProvider(voice(**extra), lambda repo, revision: engine, lambda: "1.3.1")


def test_each_clip_is_seeded_in_its_preset_and_language():
    engine = FakeEngine()
    requests = [Request("Dobrý deň.", "F4"), Request("mačka.", "F4", take=1)]
    clips = made(engine).synthesize(requests)
    assert engine.calls == [(r.input, "F4", "sk", seed_of(r), 8, 1.05) for r in requests]
    assert [(c.sample_rate, len(c.pcm), c.words) for c in clips] == [(44100, 44100, None)] * 2


def test_the_rate_multiplies_the_pinned_speed():
    engine = FakeEngine()
    made(engine).synthesize([Request("Dobrý deň.", "F4", rate=0.8)])
    assert engine.calls[0][-1] == pytest.approx(0.84)


def test_almost_nothing_is_tried_again_with_the_next_seed():
    engine = FakeEngine(0.02)
    request = Request("a.", "F4")
    [clip] = made(engine).synthesize([request])
    assert [c[3] for c in engine.calls] == [seed_of(request), seed_of(request) + 1]
    assert len(clip.pcm) == 44100


def test_a_quotation_mark_the_model_has_no_sign_for_is_the_plain_one():
    engine = FakeEngine(unread="\u201e\u00ab\u00bb\u0416")
    texts = ["\u201eKam?\u201c", "\u00abKam?\u00bb", "\u0416"]
    made(engine).synthesize([Request(t, "F4") for t in texts])
    # A mark it reads stays, and so does what is no quotation mark: the model refuses that text.
    assert [c[0] for c in engine.calls] == ['"Kam?\u201c', '"Kam?"', "\u0416"]


def test_identity():
    p = made(FakeEngine())
    assert p.version() == f"Supertone/supertonic-3#{REVISION}+supertonic-1.3.1"
    assert p.settings() == {"language": "sk", "steps": 8, "speed": 1.05}
    assert p.seeded
    assert providers.provider(voice()).name == "supertonic"


def test_model_must_be_pinned_and_language_given():
    with pytest.raises(ValueError, match="pinned"):
        made(FakeEngine(), model="Supertone/supertonic-3")
    with pytest.raises(ValueError, match="language"):
        made(FakeEngine(), language=None)


@pytest.mark.skipif(os.environ.get("NABU_SPEECH") != "1", reason="needs NABU_SPEECH=1")
def test_live_supertonic_speaks_slovak():
    p = SupertonicProvider(voice())
    request = Request("\u201eDobrý deň.\u201c", "F4")
    [clip] = p.synthesize([request])
    assert len(clip.pcm) // 2 > clip.sample_rate // 2  # over half a second of speech
    [again] = p.synthesize([request])
    assert again.pcm == clip.pcm  # seeded
