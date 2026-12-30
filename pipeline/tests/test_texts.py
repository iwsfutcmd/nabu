"""A course's sentences as Katantra's test texts (`nabu texts`)."""

from __future__ import annotations

from nabu.paths import REPO
from nabu.texts import file_of, written

from .conftest import CoreCli, compiled_course


def test_a_sentence_is_written_with_its_words_marked_and_what_they_are_made_of(
    core_cli: CoreCli,
) -> None:
    _diags, compiled = compiled_course(core_cli, "uz")
    assert compiled is not None and compiled.tokens is not None
    assert file_of(compiled.tokens).parts[-3:] == ("texts", "uz", "nabu.txt")
    text = written(compiled.tokens, REPO / "courses" / "uz")
    header, first, *_ = text.split("\n\n")
    assert "CC BY-SA 4.0" in header
    name, *forms, analysis = first.split("\n")
    assert name.startswith("# s.")
    assert {f.partition(": ")[0] for f in forms} == {"uz-Latn/standard", "uz-Cyrl/standard"}
    words = analysis.removeprefix("= ").split(" ")
    assert all(f.count("{") == f.count("}") == len(words) for f in forms)


def test_marks_joiners_and_a_layer_are_written_apart(core_cli: CoreCli) -> None:
    _diags, compiled = compiled_course(core_cli, "fa")
    assert compiled is not None and compiled.tokens is not None
    text = written(compiled.tokens, REPO / "courses" / "fa")
    # The ZWNJ of a plural is written as an escape, and its marked text is a line of its own.
    assert "\nfa-Arab/standard~vocalized: " in text
    assert "\\u200c" in text and "\u200c" not in text
    assert "\nfa-Latn/transcription: " in text
