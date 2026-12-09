"""What a word is made of (ADR 0163, 0170): the tuple of lexemes it merges (a derivative's base and
affix, a compound's words, a verb's root, Form and the Form's vowels), in the order the word writes
them; a prefix before its base. The bundle's `madeOf` and the
glossary read it."""

from __future__ import annotations

from nabu.compiler.build import made_of
from nabu.lexicon import load_language

from .conftest import ROOT


def test_a_compound_lists_its_bases_in_order() -> None:
    fa, errors = load_language(ROOT / "lexicons", "fa")
    assert fa is not None and not errors
    assert made_of(fa, "lexeme:daneshju") == ["lexeme:danesh", "lexeme:jostan"]
    assert made_of(fa, "lexeme:dastshui") == ["lexeme:dast", "lexeme:shostan", "lexeme:i.noun"]


def test_a_pattern_follows_its_base_unless_it_is_a_prefix() -> None:
    fa, _ = load_language(ROOT / "lexicons", "fa")
    assert fa is not None
    assert made_of(fa, "lexeme:daneshgah") == ["lexeme:danesh", "lexeme:gah"]
    assert made_of(fa, "lexeme:dirooz") == ["lexeme:di", "lexeme:ruz"]
    assert made_of(fa, "lexeme:ketab") == []
    chg, _ = load_language(ROOT / "lexicons", "chg")
    assert chg is not None
    assert made_of(chg, "lexeme:ahangarlik") == ["lexeme:ahangar", "lexeme:liq"]


def test_every_part_is_a_lexeme_of_the_lexicon() -> None:
    for code in ("fa", "chg"):
        lang, _ = load_language(ROOT / "lexicons", code)
        assert lang is not None
        for entry in lang.lexicon.lexemes:
            for part in made_of(lang, str(entry.id)):
                assert lang.get(part) is not None, (code, entry.id, part)


def test_a_verb_lists_its_root_form_and_vowels() -> None:
    arb, _ = load_language(ROOT / "lexicons", "arb")
    assert arb is not None
    assert made_of(arb, "lexeme:kataba") == [
        "lexeme:\u221a\u0643\u062a\u0628",  # √كتب
        "lexeme:\u0641\u0639\u0644",  # فعل, Form I
        "lexeme:\u0641\u0639\u0644.past-a.present-u",
    ]
    assert made_of(arb, "lexeme:ittasala") == [
        "lexeme:\u221a\u0648\u0635\u0644",  # √وصل
        "lexeme:\u0627\u0641\u062a\u0639\u0644",  # افتعل, Form VIII
    ]
    kataba = arb.get("lexeme:kataba")
    assert kataba is not None and kataba.pos is not None and str(kataba.pos) == "VERB"
