"""MMS-TTS (ADR 0174, answer 3): jv's voice, facebook/mms-tts-jav.

A stand-in engine tests the plumbing: what the checkpoint is given (letters its vocabulary lacks
without their marks, punctuation left out), a seed per clip, the noise scales and the silence
before each clip. Its samples are a level, never presented as the model's speech. Real synthesis
needs the speech group and the checkpoint, and runs only with NABU_SPEECH=1 (`test_live_*`).
"""

from __future__ import annotations

import os
from typing import Any

import pytest

from nabu.audio import providers
from nabu.audio.providers import MMS_LEAD_S, MmsProvider, Request, mms_text, seed_of
from nabu.schema.models import AudioVoice

REVISION = "20b9afe52479f931f08bbdd9b737c4d9cd0bf764"
#: The jav checkpoint's vocabulary (its vocab.json): no é, è, q, v, x and no punctuation but "-".
VOCABULARY = frozenset(" -abcdefghijklmnoprstuwyz|")


def voice(**extra: Any) -> AudioVoice:
    return AudioVoice.model_validate(
        {
            "id": "mms",
            "provider": "mms",
            "voice": "jav",
            "model": f"facebook/mms-tts-jav@{REVISION}",
            "orthography": "jv-Latn/pujl",
            "reading": "text",
            "license": "CC-BY-NC-4.0",
            **extra,
        }
    )


class FakeEngine:
    """Records what it is asked; speaks a level for 0.5 s."""

    sampling_rate = 16000
    vocabulary = VOCABULARY

    def __init__(self) -> None:
        self.calls: list[dict[str, Any]] = []

    def speak(
        self, text: str, seed: int, rate: float, noise: float, noise_duration: float
    ) -> list[float]:
        self.calls.append(
            {
                "text": text,
                "seed": seed,
                "rate": rate,
                "noise": noise,
                "noiseDuration": noise_duration,
            }
        )
        return [0.25] * (self.sampling_rate // 2)


def test_letters_the_vocabulary_lacks_lose_their_marks():
    assert mms_text("Aku arep ngombé kopi.", VOCABULARY) == "Aku arep ngombe kopi"
    assert mms_text("Dinten punika bentèr sanget.", VOCABULARY) == "Dinten punika benter sanget"
    # Capitals are looked up case-folded (the tokenizer lower-cases), and kept.
    assert mms_text("Énjing", VOCABULARY) == "Enjing"


def test_punctuation_it_lacks_is_a_space():
    assert mms_text("Punapa panjenengan saged rawuh bénjing?", VOCABULARY) == (
        "Punapa panjenengan saged rawuh benjing"
    )
    assert mms_text("Iya, mangga.", VOCABULARY) == "Iya mangga"
    # A hyphen is in the vocabulary (a doubled word).
    assert mms_text("mloka-mlaku", VOCABULARY) == "mloka-mlaku"


def test_a_letter_with_no_known_base_is_left_out():
    assert mms_text("kopi — wédang", VOCABULARY) == "kopi wedang"
    assert mms_text("xenon", VOCABULARY) == "enon"


def test_synthesize_seeds_each_clip_and_leads_with_silence():
    engine = FakeEngine()
    p = MmsProvider(voice(), load=lambda repo, revision: engine, package=lambda: "5.22.1")
    requests = [Request("Matur nuwun.", "jav"), Request("Sugeng énjing.", "jav")]
    clips = p.synthesize(requests)
    assert [c["text"] for c in engine.calls] == ["Matur nuwun", "Sugeng enjing"]
    assert [c["seed"] for c in engine.calls] == [seed_of(r) for r in requests]
    settings = {(c["noise"], c["noiseDuration"], c["rate"]) for c in engine.calls}
    assert settings == {(0.667, 0.8, 1.0)}
    lead = round(MMS_LEAD_S * 16000) * 2
    for clip in clips:
        assert clip.sample_rate == 16000
        assert clip.pcm[:lead] == b"\x00" * lead
        assert len(clip.pcm) == lead + 16000
        assert clip.words is None
    # What it was given is the clip's trace.
    assert [c.trace for c in clips] == ["Matur nuwun", "Sugeng enjing"]


def test_identity():
    p = MmsProvider(voice(), load=lambda repo, revision: FakeEngine(), package=lambda: "5.22.1")
    assert p.version() == f"facebook/mms-tts-jav#{REVISION}+transformers-5.22.1"
    assert p.settings() == {"noise": 0.667, "noiseDuration": 0.8, "lead": MMS_LEAD_S}
    assert p.seeded
    assert providers.provider(voice()).name == "mms"


def test_model_must_be_pinned():
    with pytest.raises(ValueError, match="pinned"):
        MmsProvider(voice(model="facebook/mms-tts-jav"))


@pytest.mark.skipif(os.environ.get("NABU_SPEECH") != "1", reason="needs NABU_SPEECH=1")
def test_live_mms_speaks_javanese():
    p = MmsProvider(voice())
    [clip] = p.synthesize([Request("Matur nuwun.", "jav")])
    lead = round(MMS_LEAD_S * clip.sample_rate) * 2
    assert len(clip.pcm) > lead + clip.sample_rate // 5  # some speech after the silence
    [again] = p.synthesize([Request("Matur nuwun.", "jav")])
    assert again.pcm == clip.pcm  # seeded
