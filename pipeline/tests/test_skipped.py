"""ADR 0198: what a course's words would be with a rule left out, which grading refuses as an error
of the rule. Pinned by a few words of three courses; that the engine leaves the rule out rightly is
Katantra's (vectors/spell-rivals.json, rivals.json)."""

from __future__ import annotations

import unicodedata

import pytest

from nabu.schema.models import BundleLexicon

from .conftest import CoreCli
from .test_courses import build


def _skipped(cli: CoreCli, course: str, orth: str) -> dict[str, dict[str, str]]:
    _, compiled = build(cli, course)
    lexicon: BundleLexicon = compiled.lexicon
    by_orth = lexicon.model_dump(mode="json")["skipped"]
    return by_orth[orth]


@pytest.mark.parametrize(
    ("course", "orth", "word", "left_out", "rule"),
    [
        ("uz", "uz-Latn/standard", "Mushugim", "mushukim", "rule:uz-voicing|k"),
        (
            "uz",
            "uz-Cyrl/standard",
            "Эртага",
            "ертага",
            "spell:uz-Cyrl/standard|find=[eE];at=start:e",
        ),
        ("es", "es-Latn/standard", "Tengo", "tieno", "rule:es-go|g"),
    ],
)
def test_a_word_is_known_with_its_rule_left_out(
    core_cli: CoreCli, course: str, orth: str, word: str, left_out: str, rule: str
) -> None:
    assert _skipped(core_cli, course, orth)[word].get(left_out) == rule


def test_every_final_letter_is_a_rule_left_out(core_cli: CoreCli) -> None:
    """No word of Biblical Hebrew ends in a letter that has a final form without its ordinary letter
    being listed: the lexicon writes none, and one rule makes them all."""
    skipped = _skipped(core_cli, "hbo", "hbo-Hebr/tiberian")
    ordinary = {
        "\u05da": "\u05db",
        "\u05dd": "\u05de",
        "\u05df": "\u05e0",
        "\u05e3": "\u05e4",
        "\u05e5": "\u05e6",
    }
    finals = 0
    for word, forms in skipped.items():
        letters = "".join(c for c in word if unicodedata.category(c) == "Lo")
        if letters[-1] in ordinary:
            finals += 1
            assert letters[:-1] + ordinary[letters[-1]] in forms, word
    assert finals > 300


@pytest.mark.parametrize("course", ["uz", "es", "hbo"])
def test_no_word_of_the_same_lexemes_is_one(core_cli: CoreCli, course: str) -> None:
    """A form is listed only where no rule of the course gives it for that word."""
    _, compiled = build(core_cli, course)
    skipped = compiled.lexicon.model_dump(mode="json")["skipped"]
    assert compiled.tokens is not None
    written = {
        (c.site.orth, c.site.surface, s.spelling)
        for c in compiled.tokens.checks
        for s in c.spellings
        if s.where == c.site.orth
    }
    wrong = [
        (orth, word, form)
        for orth, words in skipped.items()
        for word, forms in words.items()
        for form in forms
        if (orth, word, form) in written
    ]
    assert wrong == []
