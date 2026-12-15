"""`nabu review apply` (ADR 0072): sign-offs into the course source, only where the source still
compiles to what the reviewer saw. The fingerprint text is pinned here and in
packages/core/test/signoff.test.ts: both sides must build the same text."""

from __future__ import annotations

import glob
import json
import re
import shutil
from pathlib import Path
from typing import Any

import pytest
import yaml
from typer.testing import CliRunner

from nabu.cli import app
from nabu.corecli import CoreCli
from nabu.review import fingerprint, provenance_text, sentence_text, shown_of, story_text
from nabu.review.cli import _reviewer_of  # pyright: ignore[reportPrivateUsage]
from nabu.schema.models import BundleSentence, BundleTag1, BundleUnit

from .conftest import compiled_course

ROOT = Path(__file__).resolve().parents[2]
BUNDLES = ROOT / "apps" / "web" / "public" / "bundles"

#: apc's s.1 as the app shows it (vowel-marked Arabic, Arabizi, English): pinned on both sides.
APC_S1 = (
    "sentence@Ts.1@N"
    "form@Tapc-Arab/standard@Tمَرْحَبا!@N"
    "form@Tapc-Latn/arabizi@Tmar7aba!@N"
    "translation@Ten@THello!"
)

#: apc's s.6, a question to a man: its persons tag is part of what it says (ADR 0147).
APC_S6 = (
    "sentence@Ts.6@N"
    "form@Tapc-Arab/standard@T\u0643\u064a\u0641\u064e\u0643\u061f@N"
    "form@Tapc-Latn/arabizi@Tkifak?@N"
    "translation@Ten@THow are you?@N"
    "tag@Tpersons@Taddressee@Tm"
)


def _bundle_units(course: str) -> list[BundleUnit]:
    """The committed bundle's units, as the app reads them."""
    return [
        BundleUnit.model_validate_json(Path(f).read_text(encoding="utf-8"))
        for f in sorted(glob.glob(str(BUNDLES / course / "units" / "*.json")))
    ]


def test_the_fingerprint_text_is_pinned() -> None:
    [s1] = [s for u in _bundle_units("apc") for s in u.sentences if s.id == "s.1"]
    assert sentence_text(s1) == APC_S1.replace("@T", "\t").replace("@N", "\n")
    # The first unit by file name with a story (the closed-first track's have none: ADR 0162).
    story = next(u.stories for u in _bundle_units("apc") if u.stories)[0]
    text = story_text(story)
    assert text.startswith(f"story\t{story.id}\nline\t0\nform\t")
    assert "\nchoose" not in text


def _sentence(course: str, item: str) -> BundleSentence:
    [found] = [s for u in _bundle_units(course) for s in u.sentences if s.id == item]
    return found


def test_a_sentences_prompt_tags_are_pinned() -> None:
    assert sentence_text(_sentence("apc", "s.6")) == APC_S6.replace("@T", "\t").replace("@N", "\n")


def test_re_tagging_a_sentence_invalidates_its_signoff() -> None:
    # kifak said to a woman is not what was signed off (the issue's example).
    s6 = _sentence("apc", "s.6")
    signed = fingerprint(sentence_text(s6))
    retag = [
        [{"persons": {"addressee": "f"}}],
        [{"persons": {"addressee": "m", "speaker": "f"}}],
        None,
    ]
    for tags in retag:
        changed = s6.model_copy(
            update={"tags": None if tags is None else [BundleTag1.model_validate(t) for t in tags]}
        )
        assert fingerprint(sentence_text(changed)) != signed, tags


def test_tags_are_written_canonically() -> None:
    # As packages/core/test/signoff.test.ts: kinds in a fixed order, each kind's lines sorted.
    s1 = _sentence("apc", "s.1")
    situation = {
        "en": s1.translations["en"].text.model_dump(mode="json", by_alias=True, exclude_none=True)
    }
    raw: list[dict[str, Any]] = [
        {"register": "krama-lugu"},
        {"situation": situation},
        {"persons": {"speaker": "f", "addressee": "pl", "address": "polite"}},
        {"register": "ngoko-alus"},
        {"variety": "jv-ID"},
    ]
    tagged = BundleSentence.model_validate(
        {**s1.model_dump(mode="json", by_alias=True, exclude_none=True), "tags": raw}
    )
    lines = [line for line in sentence_text(tagged).split("\n") if line.startswith("tag\t")]
    assert lines == [
        "tag\tpersons\taddress\tpolite",
        "tag\tpersons\taddressee\tpl",
        "tag\tpersons\tspeaker\tf",
        "tag\tregister\tkrama-lugu",
        "tag\tregister\tngoko-alus",
        "tag\tsituation\ten\tHello!",
        "tag\tvariety\tjv-ID",
    ]
    reverse = BundleSentence.model_validate(
        {**s1.model_dump(mode="json", by_alias=True, exclude_none=True), "tags": raw[::-1]}
    )
    assert sentence_text(reverse) == sentence_text(tagged)


@pytest.fixture(scope="module")
def apc_compiled(core_cli: CoreCli) -> list[BundleUnit]:
    diags, compiled = compiled_course(core_cli, "apc")
    assert compiled is not None, [d.format() for d in diags.items]
    return compiled.units


def test_the_compile_and_the_bundles_fingerprint_alike(
    apc_compiled: list[BundleUnit],
) -> None:
    # The app hashes the bundle; the CLI hashes its own compile: they must agree, item by item.
    assert shown_of(apc_compiled) == shown_of(_bundle_units("apc"))


def test_a_reviewed_provenance_is_one_flow_line() -> None:
    text = provenance_text("llm:claude@ec206a97f12b", "human:ben", "2026-11-06")
    assert text == (
        "{author: 'llm:claude@ec206a97f12b', status: reviewed, "
        "reviewedBy: 'human:ben', reviewedAt: '2026-11-06'}"
    )
    assert yaml.safe_load(f"p: {text}")["p"]["reviewedAt"] == "2026-11-06"


@pytest.fixture
def course(tmp_path: Path) -> Path:
    out = tmp_path / "courses" / "apc"
    shutil.copytree(ROOT / "courses" / "apc", out, ignore=shutil.ignore_patterns("audio"))
    shutil.copytree(ROOT / "courses" / "images", tmp_path / "courses" / "images")
    # The language's lexicon, where the compiler looks for it (a sign-off never edits it).
    (tmp_path / "lexicons").mkdir()
    (tmp_path / "lexicons" / "apc").symlink_to(ROOT / "lexicons" / "apc")
    return out


def _sentence_block(unit_file: str, sentence: str) -> str:
    """A sentence's lines in a unit file, up to the next item's."""
    return unit_file.split(f"\n- id: {sentence}\n", 1)[1].split("\n- id: ", 1)[0]


def test_apply_signs_off_what_was_seen_and_skips_the_rest(
    course: Path, tmp_path: Path, apc_compiled: list[BundleUnit]
) -> None:
    shown = shown_of(apc_compiled)
    story = next(s.id for u in apc_compiled for s in u.stories or [])
    signoffs = {
        "course": "apc",
        "signoffs": [
            {
                "item": "s.1",
                "kind": "sentence",
                "shown": shown[("sentence", "s.1")],
                "at": "2026-11-06T23:30:00-05:00",
            },
            {
                "item": story,
                "kind": "story",
                "shown": shown[("story", story)],
                "at": "2026-11-06T10:00:00Z",
            },
            {
                "item": "s.2",
                "kind": "sentence",
                "shown": fingerprint("not what s.2 says"),
                "at": "2026-11-06T10:00:00Z",
            },
            {"item": "s.nope", "kind": "sentence", "shown": "0" * 64, "at": "2026-11-06T10:00:00Z"},
        ],
    }
    file = tmp_path / "signoffs.json"
    file.write_text(json.dumps(signoffs), encoding="utf-8")
    intro = course / "units" / "intro.yaml"
    before = intro.read_text(encoding="utf-8")

    result = CliRunner().invoke(
        app, ["review", "apply", str(course), str(file), "--reviewer", "human:ben"]
    )
    assert result.exit_code == 0, result.output
    assert "signed off 2, already reviewed 0, skipped 2" in result.output
    assert "s.2: changed since it was signed off" in result.output
    assert "s.nope: no sentence with this id" in result.output

    after = intro.read_text(encoding="utf-8")
    # s.1 had no provenance: it gets one (the course's author) after its id, at its keys' column.
    assert (
        "- id: s.1\n  provenance: {author: 'llm:claude@6914f241714e', status: reviewed, "
        "reviewedBy: 'human:ben', reviewedAt: '2026-11-07'}\n  node: apc.greetings" in after
    )
    # The story's provenance, written a key a line, is now one line in its place.
    assert (
        "  provenance: {author: 'llm:claude@ec206a97f12b', status: reviewed, "
        "reviewedBy: 'human:ben', reviewedAt: '2026-11-06'}\n  characters:" in after
    )
    # Everything else is as it was, line for line (only additions and the story's provenance).
    removed = [line for line in before.splitlines() if line not in after.splitlines()]
    assert all(re.match(r"\s*(provenance|author|status):", line) for line in removed), removed

    # s.2 changed since it was signed off: it stays a draft (apply compiled the edited source again,
    # with no errors, before it reported).
    s2 = _sentence_block(after, "s.2")
    assert s2 == _sentence_block(before, "s.2") and "provenance" not in s2

    # Again: nothing more to do.
    result = CliRunner().invoke(
        app, ["review", "apply", str(course), str(file), "--reviewer", "human:ben"]
    )
    assert "signed off 0, already reviewed 2" in result.output


def test_apply_wants_a_person(course: Path, tmp_path: Path) -> None:
    file = tmp_path / "signoffs.json"
    file.write_text(json.dumps({"course": "apc", "signoffs": []}), encoding="utf-8")
    result = CliRunner().invoke(
        app, ["review", "apply", str(course), str(file), "--reviewer", "ben"]
    )
    assert result.exit_code == 2


def test_the_file_can_say_who_signed_off(course: Path, tmp_path: Path) -> None:
    file = tmp_path / "signoffs.json"
    file.write_text(
        json.dumps({"course": "apc", "reviewer": "human:mei", "signoffs": []}), encoding="utf-8"
    )
    # The file's reviewer, when none is given (the admin export's test applies one).
    assert _reviewer_of("human:mei", None) == "human:mei"
    assert _reviewer_of("human:mei", "human:mei") == "human:mei"
    # Two different people for the same sign-offs is a mistake, not a choice.
    clash = CliRunner().invoke(
        app, ["review", "apply", str(course), str(file), "--reviewer", "human:ben"]
    )
    assert clash.exit_code == 2
    nobody = tmp_path / "nobody.json"
    nobody.write_text(json.dumps({"course": "apc", "signoffs": []}), encoding="utf-8")
    assert CliRunner().invoke(app, ["review", "apply", str(course), str(nobody)]).exit_code == 2


def test_the_admin_export_applies_each_reviewers_file(
    course: Path, tmp_path: Path, apc_compiled: list[BundleUnit]
) -> None:
    shown = shown_of(apc_compiled)
    one = {"item": "s.1", "kind": "sentence", "shown": shown[("sentence", "s.1")]}
    two = {"item": "s.2", "kind": "sentence", "shown": shown[("sentence", "s.2")]}
    export: dict[str, list[dict[str, Any]]] = {
        "files": [
            {
                "course": "apc",
                "reviewer": "human:mei",
                "signoffs": [{**one, "at": "2026-11-06T10:00:00Z"}],
            },
            {
                "course": "apc",
                "reviewer": "human:wing",
                "signoffs": [{**two, "at": "2026-11-05T10:00:00Z"}],
            },
            {"course": "fa", "reviewer": "human:mei", "signoffs": []},
        ]
    }
    file = tmp_path / "export.json"
    file.write_text(json.dumps(export), encoding="utf-8")
    result = CliRunner().invoke(app, ["review", "apply", str(course), str(file)])
    assert result.exit_code == 0, result.output
    assert "apc (human:mei): signed off 1" in result.output
    assert "apc (human:wing): signed off 1" in result.output
    intro = (course / "units" / "intro.yaml").read_text(encoding="utf-8")
    assert "reviewedBy: 'human:mei', reviewedAt: '2026-11-06'" in intro
    assert "reviewedBy: 'human:wing', reviewedAt: '2026-11-05'" in intro
