"""Audio (gameplan §10, Phase 5).

- Synthesis reads pinned readings: the polyphone fixture 行 in 銀行 (hong4) and 行路 (haang4)
  is spoken as pinned, which the synthesizer's own phoneme trace confirms.
- Clips are reproducible, carry a license and provenance, and their timings point at tokens.
- Human recordings are ingested with their license and never touched by regeneration; nor is
  the clip of a form (a lexeme with feature values, a token built of several), which no voice
  plans, until `prune --forms` lets the synthesized ones go.
- With the speech models (NABU_SPEECH=1): forced alignment recovers token onsets, and the
  round-trip check (Whisper) rejects audio a recognizer cannot understand.
"""

from __future__ import annotations

import hashlib
import os
import shutil
import wave
from collections.abc import Iterator
from pathlib import Path
from typing import Any, ClassVar

import pytest

from nabu import yamlio
from nabu.audio import espeak
from nabu.audio.course import (
    Item,
    audio_dir,
    check_course,
    encode_mp3,
    join_shards,
    plan,
    prune_forms,
    read_index,
    retake_course,
    synthesize_course,
    timings,
)
from nabu.audio.ingest import Recording, ingest
from nabu.audio.providers import Clip, EspeakProvider, Request
from nabu.compiler import compile_course
from nabu.formkey import is_form
from nabu.items import Content
from nabu.paths import LANGUAGES
from nabu.schema.models import AudioVoice
from nabu.schemes import plugins

from .conftest import REQUIRE_TOOLS, ROOT, CoreCli, trimmed_copy
from .units import content, grapheme, lexeme, sentence, token, unit

SPEECH = os.environ.get("NABU_SPEECH") == "1"
YUE_VOICE = AudioVoice(
    id="narrator",
    provider="espeak-ng",
    voice="yue-Latn-jyutping",
    orthography="yue-Hant-HK/standard",
    reading="jyutping",
    license="CC0-1.0",
)

needs_espeak = pytest.mark.skipif(
    not (espeak.available() and shutil.which("ffmpeg") is not None) and not REQUIRE_TOOLS,
    reason="needs espeak-ng and ffmpeg (apt install espeak-ng ffmpeg)",
)
needs_speech = pytest.mark.skipif(
    not SPEECH, reason="needs the speech models (uv sync --group speech; NABU_SPEECH=1)"
)


@needs_espeak
def test_the_polyphone_is_spoken_as_pinned() -> None:
    """銀行 (ngan4 hong4) and 行路 (haang4 lou6): the same 行, read two ways."""
    bank, walk = EspeakProvider().synthesize(
        [Request("ngan4 hong4", "yue-Latn-jyutping"), Request("haang4 lou6", "yue-Latn-jyutping")]
    )
    assert bank.trace is not None and walk.trace is not None
    assert "hong4" in bank.trace.replace("ɡ", "g") and "haang" not in bank.trace
    assert "haang4" in walk.trace.replace("ɡ", "g") and "hong" not in walk.trace
    # Characters alone would leave 行 to the synthesizer's dictionary; pinned readings do not.
    assert bank.pcm != walk.pcm


@needs_espeak
def test_synthesis_is_reproducible_and_has_word_onsets() -> None:
    jobs = [espeak.Job("ngo5 dei6 hai6 hok6 saang1", "yue-Latn-jyutping")] * 2 + [
        espeak.Job("ngo5 dei6 hai6 hok6 saang1", "yue-Latn-jyutping", espeak.RATE_SLOW)
    ]
    a, b, slow = espeak.synthesize_all(jobs)
    assert a.pcm == b.pcm  # one process per clip: nothing carries over between clips
    assert [w.start for w in a.words if w.length] == [0, 5, 10, 15, 20]
    assert slow.duration_ms > a.duration_ms * 1.3
    mp3 = encode_mp3(a.pcm, a.sample_rate, "Synthetic speech: test")
    assert mp3 == encode_mp3(a.pcm, a.sample_rate, "Synthetic speech: test")


def test_timings_map_word_onsets_to_tokens() -> None:
    from nabu.audio.course import Span
    from nabu.audio.providers import Clip

    item = Item("s.1", "zou2 san4 aa3", (Span(0, 0, 9), Span(2, 10, 13)), "早晨呀")
    clip = Clip(b"\0\0" * 22050, 22050, ((0, 0), (5, 230), (10, 470)), None)
    assert timings(item, clip, 1000) == [
        {"token": 0, "startMs": 0, "endMs": 470},
        {"token": 2, "startMs": 470, "endMs": 1000},
    ]


ESPEAK_AUDIO = (
    "audio:\n  voices:\n  - {id: narrator, provider: espeak-ng, voice: yue-Latn-jyutping, "
    "orthography: yue-Hant-HK/standard, reading: jyutping, license: CC0-1.0}\n"
)


@pytest.fixture
def yue_copy(tmp_path: Path) -> Path:
    """The yue course's first unit, without audio: enough to synthesize, round-trip and
    recompile in seconds (the whole course is ten units). Its lexicon is Katantra's, found
    in lexicons/ beside the copy."""
    course = tmp_path / "yue"
    shutil.copytree(ROOT / "courses" / "yue", course, ignore=shutil.ignore_patterns("audio"))
    (tmp_path / "lexicons").symlink_to(LANGUAGES)
    path = course / "course.yaml"
    data = yamlio.load(path.read_text(encoding="utf-8"))
    assert len(data["units"]) > 1 and "audio" in data
    data["units"] = ["units/intro.yaml"]
    data.pop("tracks", None)  # the closed-first track's units are not in the copy's one unit
    # These tests are about eSpeak NG reading pinned Jyutping, whatever voice the course ships.
    # Its voices are written as text: other tests rewrite their lines verbatim.
    del data["audio"]
    path.write_text(yamlio.dump(data) + ESPEAK_AUDIO, encoding="utf-8")
    return course


def _said_by_a_woman(unit_file: Path, sentence_id: str) -> None:
    """Tags a sentence of a unit file as a woman's (ADR 0147: who speaks is a tag)."""
    data = yamlio.load(unit_file.read_text(encoding="utf-8"))
    said = next(s for s in data["sentences"] if s["id"] == sentence_id)
    tags = said.setdefault("tags", [])
    persons = next((t["persons"] for t in tags if "persons" in t), None)
    if persons is None:
        tags.append({"persons": {"speaker": "f"}})
    else:
        persons["speaker"] = "f"
    unit_file.write_text(yamlio.dump(data), encoding="utf-8")


def _compiled(cli: CoreCli, course: Path):
    diags, compiled = compile_course(course, cli)
    assert compiled is not None, [d.format() for d in diags.items if d.severity == "error"]
    return diags, compiled


@needs_espeak
def test_course_audio_round_trip(core_cli: CoreCli, yue_copy: Path) -> None:
    _, compiled = _compiled(core_cli, yue_copy)
    items, skipped = plan(compiled.content, YUE_VOICE)
    assert skipped == []
    by_id = {i.item: i for i in items}
    assert by_id["lexeme:早晨"].input == "zou2 san4"  # a lexeme, read from its pinned reading
    report = synthesize_course(yue_copy, compiled.content, YUE_VOICE)
    assert report.synthesized == len(items)  # one clip an item: the player slows it (ADR 0062)
    index = read_index(audio_dir(yue_copy))
    assert all(c.license == "CC0-1.0" and c.synthetic for c in index.clips)
    assert all(
        c.provenance.author == f"generated:espeak-ng@{espeak.version()}" for c in index.clips
    )
    # Unchanged inputs are kept; regenerating changes nothing.
    again = synthesize_course(yue_copy, compiled.content, YUE_VOICE)
    assert (again.synthesized, again.kept) == (0, len(items))
    # The compiler packages them: every sentence clip's timings point at lexical tokens.
    diags, recompiled = _compiled(core_cli, yue_copy)
    # Made without the round trip, so they ship unheard, which the compiler notes (nothing else).
    assert [d.lint for d in diags.items if d.lint.startswith("audio.")] == ["audio.unchecked"]
    assert len(recompiled.audio_items) == len(items)
    sentence = recompiled.audio_items["s.1"]["normal"]
    assert sentence.synthetic and sentence.timings is not None
    assert sentence.timings[0].startMs == 0


def test_a_word_card_reads_the_reading_its_spelling_pins() -> None:
    """A lexeme's clip reads the reading the compiler pinned on its entry's spelling (ADR 0117),
    the one its card shows, never one the planner looks up in the sentences: here the sentence
    says 呢 ne1 (the particle) and the entry pins ni1 ("this"). An entry without one is skipped."""
    orth = "yue-Hant-HK/standard"
    particle = token("呢", lexeme="呢-sfp", readings={"jyutping": "ne1"})
    this = token("呢", lexeme="呢", readings={"jyutping": "ni1"})
    course = content(
        unit(sentences=[sentence("s.1", {orth: [particle]})]),
        lexemes=[lexeme("呢", {orth: [[this]]}), lexeme("O", {orth: [[token("O")]]})],
    )
    items, skipped = plan(course, YUE_VOICE)
    assert {i.item: i.input for i in items}["lexeme:呢"] == "ni1"
    assert skipped == ["lexeme:O"]


def test_an_entry_is_read_as_a_word_card() -> None:
    """A lexeme and a script track's letter are entries: each is said alone, as its card shows
    it, a word card whatever a sentence beside it is. An entry with no spelling in the voice's
    orthography (an ending, written only inside a token) is no item of the voice's."""
    orth = "uz-Latn/standard"
    text_voice = AudioVoice(
        id="narrator",
        provider="espeak-ng",
        voice="uz",
        orthography=orth,
        reading="text",
        license="CC0-1.0",
    )
    hello = [token("Salom", lexeme="salom"), token("!", kind="punct")]
    course = content(
        unit(
            sentences=[sentence("s.1", {orth: hello})],
            graphemes=[grapheme("o-turned", {orth: [[token("o\u02bb")]]})],
        ),
        lexemes=[
            lexeme("salom", {orth: [[token("salom")]]}),
            lexeme("dat"),
            lexeme("xayr", {"uz-Cyrl/standard": [[token("хайр")]]}),
        ],
    )
    items, skipped = plan(course, text_voice)
    assert skipped == []
    by_id = {i.item: i for i in items}
    assert list(by_id) == ["s.1", "lexeme:salom", "grapheme:o-turned"]
    assert (by_id["s.1"].kind, by_id["s.1"].input) == ("sentence", "Salom!")
    word, letter = by_id["lexeme:salom"], by_id["grapheme:o-turned"]
    assert (word.kind, word.words, word.input, word.expected) == ("word", 1, "salom", "salom")
    assert (letter.kind, letter.words, letter.input) == ("word", 1, "o\u02bb")
    # One span, over the whole card: a word card's clip times its own spelling.
    assert [(s.token, s.start, s.end) for s in word.spans] == [(0, 0, 5)]


@needs_espeak
def test_check_runs_the_round_trip_again_and_keeps_the_clips(
    core_cli: CoreCli, yue_copy: Path
) -> None:
    """`nabu audio check`: a new recognizer's verdicts, the clips and their trace untouched."""
    _, compiled = _compiled(core_cli, yue_copy)
    synthesize_course(yue_copy, compiled.content, YUE_VOICE)
    before = read_index(audio_dir(yue_copy)).clips
    heard: list[tuple[str, int]] = []

    def check(item: Item, clip: Clip) -> dict[str, Any]:
        heard.append((item.item, clip.sample_rate))
        return {"asrModel": "stand-in", "asrText": item.expected, "cer": 0.0, "status": "pass"}

    counts = check_course(yue_copy, compiled.content, [YUE_VOICE], check)
    after = read_index(audio_dir(yue_copy)).clips
    assert counts == {"pass": len(before)} and len(heard) == len(before)
    assert {rate for _, rate in heard} == {16_000}
    for old, new in zip(before, after, strict=True):
        assert (new.file, new.sha256, new.synthesis) == (old.file, old.sha256, old.synthesis)
        assert new.qa is not None and new.qa.asrModel == "stand-in"
        assert new.qa.trace == (old.qa.trace if old.qa is not None else None)


@needs_espeak
def test_a_changed_reading_makes_clips_stale(core_cli: CoreCli, yue_copy: Path) -> None:
    _, compiled = _compiled(core_cli, yue_copy)
    synthesize_course(yue_copy, compiled.content, YUE_VOICE)
    unit = yue_copy / "units" / "intro.yaml"
    unit.write_text(
        unit.read_text(encoding="utf-8").replace("zou2 san4", "zou2 san1"), encoding="utf-8"
    )
    diags, _ = compile_course(yue_copy, core_cli)
    assert any(d.lint == "audio.stale" for d in diags.items), [d.format() for d in diags.items]


@needs_espeak
def test_clips_of_a_voice_that_left_the_cast_are_stale(core_cli: CoreCli, yue_copy: Path) -> None:
    """Switching a course to another voice (a hosted one, say) drops the old clips."""
    _, compiled = _compiled(core_cli, yue_copy)
    synthesize_course(yue_copy, compiled.content, YUE_VOICE)
    course = yue_copy / "course.yaml"
    course.write_text(
        course.read_text(encoding="utf-8").replace(
            "{id: narrator, provider: espeak-ng, voice: yue-Latn-jyutping, "
            "orthography: yue-Hant-HK/standard, reading: jyutping, license: CC0-1.0}",
            "{id: narrator, provider: elevenlabs, voice: VoiceId, model: eleven_v4, language: yue, "
            "orthography: yue-Hant-HK/standard, reading: text, pronounce: jyutping, "
            "license: CC0-1.0}",
        ),
        encoding="utf-8",
    )
    diags, recompiled = _compiled(core_cli, yue_copy)
    stale = [d for d in diags.items if d.lint == "audio.stale"]
    assert stale and all("no longer in the course's cast" in d.message for d in stale)
    assert recompiled.audio_items == {}


@needs_espeak
def test_prune_lets_the_stale_clips_go_and_keeps_the_rest(
    core_cli: CoreCli, yue_copy: Path
) -> None:
    """generate keeps a stale clip until its new one is made; prune makes none and drops it, so the
    course builds clean at once."""
    _, compiled = _compiled(core_cli, yue_copy)
    synthesize_course(yue_copy, compiled.content, YUE_VOICE)
    before = read_index(audio_dir(yue_copy)).clips
    # A word's reading is its lexeme's (yue's form pairs each character with its Jyutping): change
    # both, in a copy of the lexicons, or the token check refuses the sentences.
    lexicons = yue_copy.parent / "lexicons"
    lexicons.unlink()
    shutil.copytree(LANGUAGES, lexicons)
    for path in (yue_copy / "units" / "intro.yaml", lexicons / "yue" / "lexemes.yaml"):
        text = path.read_text(encoding="utf-8")
        path.write_text(
            text.replace("zou2 san4", "zou2 san1").replace("早zou2晨san4", "早zou2晨san1"),
            encoding="utf-8",
        )
    diags, compiled = _compiled(core_cli, yue_copy)
    stale = [d for d in diags.items if d.lint == "audio.stale"]
    assert stale
    report = synthesize_course(yue_copy, compiled.content, YUE_VOICE, prune=True)
    assert report.dropped == len(stale) and report.synthesized == 0
    after = read_index(audio_dir(yue_copy)).clips
    assert len(after) == len(before) - len(stale)
    files = {p.name for p in (audio_dir(yue_copy) / "clips").glob("*.mp3")}
    assert files == {c.file.removeprefix("clips/") for c in after}
    diags, _ = compile_course(yue_copy, core_cli)
    assert not any(d.lint == "audio.stale" for d in diags.items)


def test_prune_forms_lets_the_clips_of_forms_go(tmp_path: Path) -> None:
    """`prune --forms` drops the synthesized clips of forms, which no card asks for, and their
    files where no other clip shares them; a recorded form, and every other clip, stays. No voice
    runs."""
    _twins_course(tmp_path)
    word = _keep_a_clip(tmp_path, "lexeme:早晨", b"said alike")
    shared = _keep_a_clip(tmp_path, PARTICIPLE, b"said alike")  # one file with the word's
    alone = _keep_a_clip(tmp_path, BUILT, b"a built word")
    recorded = {**_keep_a_clip(tmp_path, "lexeme:kif+lexeme:poss-2ms", b"a recording")}
    adir = audio_dir(tmp_path)
    index = yamlio.load((adir / "index.yaml").read_text(encoding="utf-8"))
    for clip in index["clips"]:
        if clip["item"] == recorded["item"]:
            clip["synthetic"] = False
            del clip["synthesis"]
    (adir / "index.yaml").write_text(yamlio.dump(index), encoding="utf-8")
    assert shared["file"] == word["file"]

    report = prune_forms(tmp_path)
    assert (report.dropped, report.removed, report.kept) == (2, 1, 2)
    assert {c.item for c in read_index(adir).clips} == {"lexeme:早晨", recorded["item"]}
    assert (adir / word["file"]).exists() and (adir / recorded["file"]).exists()
    assert not (adir / alone["file"]).exists()
    again = prune_forms(tmp_path)
    assert (again.dropped, again.removed, again.kept) == (0, 0, 2)


def _voices(course: Path) -> dict[str, str]:
    """Each item's clip, by the voice that made it."""
    return {c.item: c.synthesis.voice for c in read_index(audio_dir(course)).clips if c.synthesis}


@needs_espeak
def test_a_cast_reads_at_random_and_by_grammar(core_cli: CoreCli, yue_copy: Path) -> None:
    """A man's and a woman's voice share the items at random; a sentence said by a woman goes to
    the woman, and a clip the other voice made before is stale until generated again; a run of
    one voice keeps the other's clips (ADR 0078)."""
    course = yue_copy / "course.yaml"
    text = course.read_text(encoding="utf-8")
    one = (
        "{id: narrator, provider: espeak-ng, voice: yue-Latn-jyutping, "
        "orthography: yue-Hant-HK/standard, reading: jyutping, license: CC0-1.0}"
    )
    assert text.count(one) == 1
    two = (
        "{id: narrator, provider: espeak-ng, voice: yue-Latn-jyutping, speaker: m, "
        "orthography: yue-Hant-HK/standard, reading: jyutping, license: CC0-1.0}\n"
        "  - {id: narrator-f, provider: espeak-ng, voice: yue-Latn-jyutping+f3, speaker: f, "
        "orthography: yue-Hant-HK/standard, reading: jyutping, license: CC0-1.0}"
    )
    course.write_text(text.replace(one, two), encoding="utf-8")
    man = YUE_VOICE.model_copy(update={"speaker": "m"})
    woman = YUE_VOICE.model_copy(
        update={"id": "narrator-f", "voice": "yue-Latn-jyutping+f3", "speaker": "f"}
    )
    _, compiled = _compiled(core_cli, yue_copy)
    report = synthesize_course(yue_copy, compiled.content, [man, woman])
    voices = _voices(yue_copy)
    assert sum(report.shares.values()) == len(voices)
    assert 0.3 < report.shares["narrator-f"] / len(voices) < 0.7, report.shares
    diags, _ = _compiled(core_cli, yue_copy)
    assert [d.format() for d in diags.items if d.lint == "audio.stale"] == []

    # The sentence the man reads now is said by a woman.
    said = next(i for i, v in sorted(voices.items()) if i.startswith("s.") and v == man.voice)
    _said_by_a_woman(yue_copy / "units" / "intro.yaml", said)
    diags, compiled = _compiled(core_cli, yue_copy)
    stale = [d.message for d in diags.items if d.lint == "audio.stale"]
    assert [m.split(":")[0] for m in stale] == [said], stale
    assert "narrator-f reads it now" in stale[0]

    # Running the man alone leaves the woman's clips, and the stale one, as they are.
    synthesize_course(yue_copy, compiled.content, [man, woman], only="narrator")
    after = _voices(yue_copy)
    assert after == voices
    synthesize_course(yue_copy, compiled.content, [man, woman])
    after = _voices(yue_copy)
    assert after == {**voices, said: woman.voice}


@needs_espeak
def test_human_recordings_keep_their_license(
    tmp_path: Path, core_cli: CoreCli, yue_copy: Path
) -> None:
    s = espeak.synthesize_all([espeak.Job("zou2 san4", "yue-Latn-jyutping")])[0]
    wav = tmp_path / "recording.wav"
    with wave.open(str(wav), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(s.sample_rate)
        w.writeframes(b"\0\0" * 2000 + s.pcm + b"\0\0" * 2000)
    entries = ingest(
        yue_copy,
        Recording("s.1", wav, "CC-BY-SA-4.0", "human:Fixture", "tests/test_audio.py"),
    )
    assert [e["speed"] for e in entries] == ["normal", "slow"]
    assert all(not e["synthetic"] and e["license"] == "CC-BY-SA-4.0" for e in entries)
    assert entries[1]["durationMs"] > entries[0]["durationMs"]
    # Leading and trailing silence trimmed.
    assert entries[0]["durationMs"] < s.duration_ms + 150
    # Regeneration leaves recordings alone.
    _, compiled = _compiled(core_cli, yue_copy)
    synthesize_course(yue_copy, compiled.content, YUE_VOICE)
    humans = [c for c in read_index(audio_dir(yue_copy)).clips if not c.synthetic]
    assert {c.speed for c in humans} == {"normal", "slow"}
    assert all(c.provenance.author == "human:Fixture" for c in humans)


def test_human_required_refuses_synthesis_at_compile(core_cli: CoreCli) -> None:
    from .conftest import FIXTURES

    diags, compiled = compile_course(FIXTURES / "lints" / "audio.human-required.yaml", core_cli)
    assert compiled is None
    assert [d.lint for d in diags.items] == ["audio.human-required"]


@needs_speech
def test_forced_alignment_finds_token_onsets_within_80_ms() -> None:
    """Against eSpeak NG's own word onsets (exact by construction)."""
    from nabu.audio.phones import align_words

    phones = plugins("jyutping").phones
    assert phones is not None
    cases = [
        ("ngo5 dei6 hai6 hok6 saang1", "yue-Latn-jyutping"),
        ("ngan4 hong4 haang4 lou6", "yue-Latn-jyutping"),
        ("سلام مریم خانم", "fa"),
        ("Bu mening kitobim", "uz"),
    ]
    jobs = [espeak.Job(t, v) for t, v in cases]
    errors: list[float] = []
    for job, s in zip(jobs, espeak.synthesize_all(jobs), strict=True):
        if job.voice == "yue-Latn-jyutping":
            words = [phones(syllable) for syllable in job.text.split()]
        else:
            words = espeak.phonemes(job.text, job.voice)
        truth = [w.ms for w in s.words if w.length]
        found = align_words(s.pcm, s.sample_rate, words)
        errors += [abs(f.start_ms - t) for f, t in zip(found[1:], truth[1:], strict=False)]
    assert sum(errors) / len(errors) < 40
    assert sum(e <= 80 for e in errors) / len(errors) >= 0.85


@needs_speech
def test_the_round_trip_check_rejects_what_a_recognizer_cannot_understand() -> None:
    """A clip that says something else stays out (§10.1): eSpeak NG reading 三 for 銀行."""
    from nabu.audio.qa import round_trip
    from nabu.speech.setup import profiles, recognizer_of

    [three] = EspeakProvider().synthesize([Request("saam1", "yue-Latn-jyutping")])
    result = round_trip(three, "銀行", recognizer_of(profiles()["yue-Hant-HK/standard"]))
    assert result["status"] == "fail", result


@pytest.mark.parametrize(
    ("heard", "expected", "rate"),
    [
        ("我哋一齊去飲茶啦", "我哋一齊去飲茶啦。", 0.0),
        ("你答唔答小巴", "你搭唔搭小巴？", 0.0),  # 答 is said as 搭 (daap3): a homophone
        ("是", "試", 0.5),  # si6 for si3: a tone apart, half an error
        ("滿", "碗", 1.0),  # mun5 for wun2: another syllable
        ("All right.", "太", 8.0),  # Latin has no reading: every letter is an error
    ],
)
def test_cantonese_transcripts_are_compared_by_reading(
    heard: str, expected: str, rate: float
) -> None:
    """A transcript writes homophones and spellings for one another (ADR 0094): characters that
    differ count by their readings."""
    from nabu.audio.qa import cer, reading_error_rate

    assert reading_error_rate(heard, expected, "jyutping") == rate
    assert reading_error_rate(heard, expected, "jyutping") <= cer(heard, expected)


def test_cantonese_is_heard_by_its_fine_tuned_recognizer(monkeypatch: pytest.MonkeyPatch) -> None:
    """Whisper's own writes Cantonese as written Mandarin; yue's clips go to the Cantonese
    fine-tune its profile names (ADR 0116), without the sentence (no prompt), and the index
    names it."""
    import contextlib
    import types

    from nabu.audio import qa
    from nabu.speech.setup import Recognizer, profiles, recognizer_of

    asked: list[dict[str, object]] = []
    loaded: list[str] = []

    class Model:
        def generate(self, features: object, **kwargs: object) -> list[int]:
            asked.append(kwargs)
            return [1]

    class Features:
        def to(self, _device: str) -> Features:
            return self

    class Processor:
        def __call__(self, _audio: object, **_kwargs: object) -> object:
            return types.SimpleNamespace(input_features=Features())

        def batch_decode(self, _ids: object, **_kwargs: object) -> list[str]:
            return ["你答唔答小巴"]

    def fine_tuned(model: str) -> tuple[Processor, Model, str]:
        loaded.append(model)
        return Processor(), Model(), "cpu"

    def to_16k(pcm: bytes, _rate: int) -> bytes:
        return pcm

    torch = types.SimpleNamespace(no_grad=contextlib.nullcontext)

    def optional(name: str) -> object:
        return torch if name == "torch" else None

    monkeypatch.setattr(qa, "fine_tuned", fine_tuned)
    monkeypatch.setattr(qa, "to_16k", to_16k)
    monkeypatch.setattr(qa, "optional", optional)
    yue = recognizer_of(profiles()["yue-Hant-HK/standard"])
    result = qa.round_trip(Clip(b"\0\0" * 160, 16_000, None, None), "你搭唔搭小巴？", yue)
    assert loaded == ["alvanlii/whisper-small-cantonese@b03a4e5d482f06858ce10ebbabebabec9f447a0d"]
    assert asked == [{"language": "zh", "task": "transcribe", "max_new_tokens": 128}]
    assert result == {
        "asrModel": "alvanlii/whisper-small-cantonese@b03a4e5d482f",
        "asrText": "你答唔答小巴",
        "cer": 0.0,
        "status": "pass",
    }
    assert qa.model_name(Recognizer("fa")) == "whisper-large-v3-turbo"


def test_whisper_hears_a_language_it_has_no_model_for_as_its_macrolanguage(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Whisper has no Lebanese Arabic (apc): the round trip and learners' speech are heard as
    Arabic, its macrolanguage (ADR 0116). A language Whisper has is heard as itself."""
    import types

    from nabu.audio import qa
    from nabu.speech.setup import Recognizer

    heard: list[object] = []

    class Whisper:
        supported_languages: ClassVar[list[str]] = ["ar", "en", "fa", "yue", "zh"]

        def transcribe(self, _audio: object, **kwargs: object) -> tuple[list[object], None]:
            heard.append(kwargs["language"])
            return [types.SimpleNamespace(text=" أنا منيح ")], None

    def to_16k(pcm: bytes, _rate: int) -> bytes:
        return pcm

    monkeypatch.setattr(qa, "recognizer", Whisper)
    monkeypatch.setattr(qa, "to_16k", to_16k)
    clip = Clip(b"\0\0" * 160, 16_000, None, None)
    assert qa.transcribe(clip, Recognizer("apc")) == "أنا منيح"
    assert qa.transcribe(clip, Recognizer("fa")) == "أنا منيح"
    assert qa.transcribe(clip, Recognizer("yue")) == "أنا منيح"
    assert heard == ["ar", "fa", "yue"]


def test_a_transcript_has_digits_only_where_the_text_does(monkeypatch: pytest.MonkeyPatch) -> None:
    """Whisper writes a number said as digits, which letters cannot be compared with: the tokens
    that write them, in any script, are kept from it, and no special token is."""
    import types

    from nabu.audio import qa
    from nabu.speech.setup import Recognizer

    tokens = ["p\u00e4\u0165", "5", " \u06f5", " \u00bd", "\u4e94", "<|endoftext|>", "<|0.00|>"]
    asked: list[object] = []

    class Tokenizer:
        def token_to_id(self, token: str) -> int:
            return tokens.index(token)

        def decode(self, ids: list[int]) -> str:
            return "".join(tokens[i] for i in ids)

    class Whisper:
        supported_languages: ClassVar[list[str]] = ["sk"]
        hf_tokenizer = Tokenizer()

        def transcribe(self, _audio: object, **kwargs: object) -> tuple[list[object], None]:
            asked.append(kwargs["suppress_tokens"])
            return [types.SimpleNamespace(text=" P\u00e4\u0165.")], None

    def to_16k(pcm: bytes, _rate: int) -> bytes:
        return pcm

    monkeypatch.setattr(qa, "recognizer", Whisper)
    monkeypatch.setattr(qa, "to_16k", to_16k)
    qa.digit_tokens.cache_clear()
    clip = Clip(b"\0\0" * 160, 16_000, None, None)
    said = qa.round_trip(clip, "p\u00e4\u0165.", Recognizer("sk"))
    assert (said["cer"], said["status"]) == (0.0, "pass")  # the capital is no error either
    qa.round_trip(clip, "5 kil", Recognizer("sk"))
    qa.digit_tokens.cache_clear()
    assert asked == [[-1, 1, 2, 3], [-1]]


class _Whisper:
    """faster-whisper's WhisperModel as far as the round-trip check uses it."""

    made: ClassVar[list[tuple[str, str]]] = []
    broken: ClassVar[bool] = False

    def __init__(self, _model: str, device: str, compute_type: str) -> None:
        self.device = device
        _Whisper.made.append((device, compute_type))

    def transcribe(self, *_args: object, **_kwargs: object) -> tuple[Iterator[object], None]:
        def segments() -> Iterator[object]:
            if self.device == "cuda" and _Whisper.broken:
                raise RuntimeError("Library libcublas.so.12 is not found or cannot be loaded")
            yield from ()

        return segments(), None


@pytest.fixture
def whisper(monkeypatch: pytest.MonkeyPatch) -> Iterator[type[_Whisper]]:
    import types

    from nabu.audio import qa

    def zeros(n: int, dtype: str) -> list[float]:
        return [0.0] * n

    fakes = {
        "faster_whisper": types.SimpleNamespace(WhisperModel=_Whisper),
        "numpy": types.SimpleNamespace(zeros=zeros),
    }

    def optional(name: str) -> object:
        return fakes[name]

    monkeypatch.setattr(qa, "optional", optional)
    _Whisper.made, _Whisper.broken = [], False
    qa.recognizer.cache_clear()
    yield _Whisper
    qa.recognizer.cache_clear()


@pytest.mark.parametrize(
    ("gpu", "broken", "made"),
    [
        (False, False, [("cpu", "int8")]),
        (True, False, [("cuda", "float16")]),
        (True, True, [("cuda", "float16"), ("cpu", "int8")]),
    ],
)
def test_the_round_trip_check_listens_on_a_gpu_only_when_one_works(
    whisper: type[_Whisper],
    monkeypatch: pytest.MonkeyPatch,
    gpu: bool,
    broken: bool,
    made: list[tuple[str, str]],
) -> None:
    from nabu.audio import qa

    monkeypatch.setattr(qa, "cuda_ready", lambda: gpu)
    whisper.broken = broken
    qa.recognizer()
    assert whisper.made == made


def test_without_ctranslate2_or_a_gpu_the_check_stays_on_the_cpu(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    import types

    from nabu.audio import qa

    def missing(name: str) -> object:
        raise ImportError(name)

    monkeypatch.setattr(qa, "optional", missing)
    assert not qa.cuda_ready()

    def no_gpu(_name: str) -> object:
        return types.SimpleNamespace(get_cuda_device_count=lambda: 0)

    monkeypatch.setattr(qa, "optional", no_gpu)
    assert not qa.cuda_ready()


needs_ffmpeg = pytest.mark.skipif(
    shutil.which("ffmpeg") is None and not REQUIRE_TOOLS, reason="needs ffmpeg"
)


class _Voice:
    """A provider whose every take sounds a little different, as a sampling model's do."""

    name = "fake"
    seeded = True

    def __init__(self) -> None:
        self.said: list[str] = []

    def version(self) -> str:
        return "1"

    def settings(self) -> dict[str, object]:
        return {}

    def speed(self, rate: float) -> float:
        return rate

    def synthesize(self, requests: list[Request]) -> list[Clip]:
        out: list[Clip] = []
        for r in requests:
            self.said.append(r.input)
            tone = len(self.said) * 512
            pcm = b"".join((tone + k).to_bytes(2, "little", signed=True) for k in range(4000))
            out.append(Clip(pcm, 16_000, ((0, 0),), None))
        return out


@pytest.fixture
def voice(monkeypatch: pytest.MonkeyPatch) -> _Voice:
    from nabu.audio import course as course_audio

    fake = _Voice()

    def provider(_voice: AudioVoice, _reference: object) -> _Voice:
        return fake

    monkeypatch.setattr(course_audio, "provider", provider)
    return fake


def _twins_course(root: Path) -> Content:
    """A sentence and a lexeme said alike: 早晨 (zou2 san4), so one identity and one file.
    Content as the compiler gives it: the entry's spelling pins its reading (ADR 0117)."""
    (root / "audio").mkdir(parents=True)
    (root / "course.yaml").write_text("id: twins\n", encoding="utf-8")
    orth = "yue-Hant-HK/standard"
    morning = token("早晨", lexeme="早晨", readings={"jyutping": "zou2 san4"})
    return content(
        unit(sentences=[sentence("s.1", {orth: [morning]})]),
        lexemes=[lexeme("早晨", {orth: [[morning]]})],
    )


def _clips_match_files(course: Path) -> set[str]:
    adir = audio_dir(course)
    clips = read_index(adir).clips
    assert all(hashlib.sha256((adir / c.file).read_bytes()).hexdigest() == c.sha256 for c in clips)
    return {c.file for c in clips}


@needs_ffmpeg
def test_items_said_alike_share_one_clip(tmp_path: Path, voice: _Voice) -> None:
    """Twins made in one run take one synthesis; neither writes over the other's file."""
    course = _twins_course(tmp_path)
    report = synthesize_course(tmp_path, course, YUE_VOICE)
    assert voice.said == ["zou2 san4"]
    assert report.synthesized == 2
    assert len(_clips_match_files(tmp_path)) == 1
    assert {c.item for c in read_index(audio_dir(tmp_path)).clips} == {"s.1", "lexeme:早晨"}


@needs_ffmpeg
def test_a_doubtful_clip_is_taken_again_until_one_is_heard_right(
    tmp_path: Path, voice: _Voice
) -> None:
    """Three takes are heard at 0.6, 0.3 and 0.1, which passes: the third is kept, for both items
    said alike, and the next run of `generate` keeps it."""
    course = _twins_course(tmp_path)
    rates = iter([1.0, 0.6, 0.3, 0.1])

    def check(_item: Item, _clip: Clip) -> dict[str, object]:
        rate = next(rates)
        status = "pass" if rate <= 0.15 else "fail"
        return {"asrModel": "stand-in", "asrText": "", "cer": rate, "status": status}

    synthesize_course(tmp_path, course, YUE_VOICE, check)
    heard = retake_course(tmp_path, course, [YUE_VOICE], check)
    assert heard == {"s.1": (1.0, 0.1), "lexeme:早晨": (1.0, 0.1)}
    clips = read_index(audio_dir(tmp_path)).clips
    assert [c.synthesis.take for c in clips if c.synthesis is not None] == [3, 3]
    assert len(_clips_match_files(tmp_path)) == 1
    assert len(list((audio_dir(tmp_path) / "clips").iterdir())) == 1
    made = len(voice.said)
    assert synthesize_course(tmp_path, course, YUE_VOICE).kept == 2
    assert len(voice.said) == made
    assert retake_course(tmp_path, course, [YUE_VOICE], check) == {}


@needs_ffmpeg
def test_shards_together_make_what_one_machine_does(tmp_path: Path, voice: _Voice) -> None:
    """Each makes its part of a course's clips and leaves the rest as they were; joined, every
    clip is there once, its file the one its entry names."""
    words = ["早晨", "你好", "多謝", "唔該", "再見"]
    sounds = ["zou2 san4", "nei5 hou2", "do1 ze6", "m4 goi1", "zoi3 gin3"]
    orth = "yue-Hant-HK/standard"
    said = [
        token(w, lexeme=w, readings={"jyutping": r}) for w, r in zip(words, sounds, strict=True)
    ]
    course = content(
        unit(sentences=[sentence(f"s.{k}", {orth: [t]}) for k, t in enumerate(said)]), lexemes=[]
    )
    dirs = [tmp_path / name for name in ("course", "a", "b")]
    for d in dirs:
        (d / "audio").mkdir(parents=True)
        (d / "course.yaml").write_text("id: shards\n", encoding="utf-8")
    counts = [
        synthesize_course(d, course, YUE_VOICE, shard=(k, 2)).synthesized
        for k, d in enumerate(dirs[1:])
    ]
    assert sum(counts) == 5 and all(counts)
    assert join_shards(dirs[0], [audio_dir(d) for d in dirs[1:]]) == 5
    assert len(_clips_match_files(dirs[0])) == 5
    made = len(voice.said)
    report = synthesize_course(dirs[0], course, YUE_VOICE)
    assert (report.kept, len(voice.said)) == (5, made)
    # A shard leaves the clips of the others that are there, stale or not.
    other = YUE_VOICE.model_copy(update={"voice": "yue-Latn-jyutping+f3"})
    report = synthesize_course(dirs[0], course, other, shard=(0, 2))
    assert 0 < report.synthesized < 5
    assert len(_clips_match_files(dirs[0])) == 5


@needs_ffmpeg
def test_a_clip_no_take_says_better_stays(tmp_path: Path, voice: _Voice) -> None:
    course = _twins_course(tmp_path)

    def check(_item: Item, _clip: Clip) -> dict[str, object]:
        return {"asrModel": "stand-in", "asrText": "", "cer": 0.4, "status": "review"}

    synthesize_course(tmp_path, course, YUE_VOICE, check)
    before = read_index(audio_dir(tmp_path)).clips
    heard = retake_course(tmp_path, course, [YUE_VOICE], check, tries=2)
    assert set(heard.values()) == {(0.4, 0.4)}
    assert read_index(audio_dir(tmp_path)).clips == before
    assert len(voice.said) == 3


@needs_ffmpeg
def test_a_clip_written_over_by_its_twin_is_mended_from_it(tmp_path: Path, voice: _Voice) -> None:
    """Before twins shared clips, making one wrote over the other's file and left its entry
    naming bytes no longer there (es: s.u01.32 and es.story.u01#3). The next run shares the clip
    that is there and makes nothing."""
    course = _twins_course(tmp_path)
    synthesize_course(tmp_path, course, YUE_VOICE)
    index = audio_dir(tmp_path) / "index.yaml"
    entry = index.read_text(encoding="utf-8").split("- item: s.1", 1)[1]
    sha = entry.split("sha256: ", 1)[1].split("\n", 1)[0]
    index.write_text(index.read_text(encoding="utf-8").replace(sha, "a" * 64, 1), encoding="utf-8")
    with pytest.raises(AssertionError):
        _clips_match_files(tmp_path)
    voice.said.clear()
    report = synthesize_course(tmp_path, course, YUE_VOICE)
    assert voice.said == [] and report.kept == 2
    assert len(_clips_match_files(tmp_path)) == 1


#: The clip of a form (formkey.is_form): a lexeme in one form, and a token built of several.
PARTICIPLE = "lexeme:ra7|form:Aspect=Part;Gender=Masc;Number=Sing"
BUILT = "lexeme:badd+lexeme:poss-1sg"


def _keep_a_clip(course: Path, item: str, sound: bytes) -> dict[str, Any]:
    """Adds a synthetic clip of `item` to the course's audio index, with its file, as an earlier
    run of some voice left it; its entry, as the index holds it."""
    adir = audio_dir(course)
    (adir / "clips").mkdir(parents=True, exist_ok=True)
    digest = hashlib.sha256(sound).hexdigest()
    rel = f"clips/{digest[:16]}.mp3"
    (adir / rel).write_bytes(sound)
    entry: dict[str, Any] = {
        "item": item,
        "speed": "normal",
        "file": rel,
        "sha256": digest,
        "durationMs": 500,
        "license": "CC0-1.0",
        "provenance": {"author": "generated:fake@1", "status": "draft"},
        "synthetic": True,
        "synthesis": {
            "provider": "fake",
            "version": "1",
            "voice": YUE_VOICE.voice,
            "input": item,
            "rate": 1.0,
            "inputHash": hashlib.sha256(item.encode("utf-8")).hexdigest(),
        },
    }
    index = adir / "index.yaml"
    clips: list[dict[str, Any]] = (
        yamlio.load(index.read_text(encoding="utf-8"))["clips"] if index.exists() else []
    )
    index.write_text(yamlio.dump({"version": 1, "clips": [*clips, entry]}), encoding="utf-8")
    return entry


@needs_ffmpeg
def test_the_clip_of_a_form_is_kept_as_a_recording_is(tmp_path: Path, voice: _Voice) -> None:
    """No voice plans a form: no card says a form alone. Its clip (a word that is a form of
    another lexeme now, or built of several) stays in the index with its file through a run and
    through `prune`, where the clip of an item the course no longer has goes."""
    course = _twins_course(tmp_path)
    kept = [
        _keep_a_clip(tmp_path, PARTICIPLE, b"a participle"),
        _keep_a_clip(tmp_path, BUILT, b"a built word"),
    ]
    gone = _keep_a_clip(tmp_path, "lexeme:gone", b"a word the course dropped")
    adir = audio_dir(tmp_path)

    def entries() -> dict[str, dict[str, Any]]:
        clips = read_index(adir).clips
        return {c.item: c.model_dump(mode="json", by_alias=True, exclude_none=True) for c in clips}

    report = synthesize_course(tmp_path, course, YUE_VOICE)
    assert report.synthesized == 2 and voice.said == ["zou2 san4"]
    after = entries()
    assert set(after) == {"s.1", "lexeme:早晨", PARTICIPLE, BUILT}
    assert [after[e["item"]] for e in kept] == kept  # as they were, to the letter
    assert all((adir / e["file"]).read_bytes() for e in kept)
    assert not (adir / gone["file"]).exists() and report.removed == 1

    # Nothing is stale, so prune drops nothing; the forms' clips are still no voice's to drop.
    voice.said.clear()
    pruned = synthesize_course(tmp_path, course, YUE_VOICE, prune=True)
    assert (pruned.dropped, pruned.synthesized, pruned.removed) == (0, 0, 0)
    assert voice.said == []
    assert [entries()[e["item"]] for e in kept] == kept
    assert len(_clips_match_files(tmp_path)) == 3

    # A run of one voice of a cast leaves them too, whoever it is.
    other = YUE_VOICE.model_copy(update={"id": "narrator-f", "voice": "yue-Latn-jyutping+f3"})
    synthesize_course(tmp_path, course, [YUE_VOICE, other], only="narrator-f")
    assert [entries()[e["item"]] for e in kept] == kept


def test_the_clip_of_a_form_ships_in_no_bundle(core_cli: CoreCli, tmp_path: Path) -> None:
    """The compiler knows a form's clip by the forms the course's tokens write: it is neither an
    unknown item nor in the bundle's audio, since no card says a form alone. fa's budan in the
    past (بود: its cell is the merged word's, the third person's zero folded in, since fa merges),
    as an earlier run left it (fa's own were dropped, 2026-11-22). The closed-first track's units up
    to the first that writes بود, alone: the whole course takes twice as long to compile."""
    fa = trimmed_copy("fa", tmp_path, [f"units/cf0{n}.yaml" for n in range(1, 9)])
    bud = "lexeme:budan|form:Number=Sing;Person=3;Tense=Past;VerbForm=Fin"
    _keep_a_clip(fa, bud, b"a form budan writes")
    forms = {c.item for c in read_index(audio_dir(fa)).clips if is_form(c.item)}
    assert forms == {bud}
    diags, compiled = compile_course(fa, core_cli)
    assert compiled is not None, [d.format() for d in diags.items if d.severity == "error"]
    assert not diags.errors, [d.format() for d in diags.errors]
    assert not forms & set(compiled.audio_items)
    assert compiled.audio_items  # the course's other clips ship
    unknown = [d.message for d in diags.items if d.lint == "audio.unknown-item"]
    assert not [m for m in unknown if any(m.startswith(f"{f}:") for f in forms)]


def test_the_round_trip_is_skipped_where_whisper_cannot_hear_the_language(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """#360: Whisper has no Ancient Greek (grc) and no macrolanguage for it, so `generate
    --check` makes grc's clips unchecked instead of failing. A language heard as its
    macrolanguage (apc as ar) and a fine-tune are heard."""
    from nabu.audio import qa
    from nabu.speech.setup import Recognizer

    class Whisper:
        supported_languages: ClassVar[list[str]] = ["ar", "el", "en"]

    monkeypatch.setattr(qa, "recognizer", Whisper)
    assert not qa.hears(Recognizer("grc"))
    assert qa.hears(Recognizer("el"))
    assert qa.hears(Recognizer("apc"))
    assert qa.hears(Recognizer("grc", "someone/whisper-grc@" + "0" * 40, "el"))
