"""An entry stores no spelling its form gives (the owner, 2026-12-09: entries do not double-store
what is derivable). `nabu.forms.derive_spellings` spells each lemma through @nabu/core and writes
it into the entries that store none; a stored spelling equal to it is `lexicon.redundant`, and
`nabu forms prune` removes it. On bar's own lexicon: a noun (its form is its lemma) and a verb (a
stem, its lemma realised in its citation cell)."""

from __future__ import annotations

from nabu.compiler import load_profiles
from nabu.forms import derive_spellings
from nabu.lexicon import load_language
from nabu.paths import LANGUAGES
from nabu.schema.models import Lexeme

from .conftest import CoreCli

ORTH = "bar-Latn/moser"


def test_a_lemma_is_spelled_from_its_form(core_cli: CoreCli) -> None:
    lang, errors = load_language(LANGUAGES, "bar")
    assert lang is not None, errors
    derive_spellings(lang, [ORTH], load_profiles(), core_cli)
    assert lang.derived["lexeme:kind"][ORTH] == "Kind"
    assert lang.derived["lexeme:redn"][ORTH] == "redn"
    kind = lang.get("lexeme:kind")
    assert kind is not None
    assert lang.spelled(kind, ORTH) == ["Kind"]
    assert ("lexeme:kind", ORTH) in lang.filled
    assert lang.redundant(kind) == []


def test_a_stored_copy_is_redundant_and_another_spelling_stands(core_cli: CoreCli) -> None:
    lang, errors = load_language(LANGUAGES, "bar")
    assert lang is not None, errors
    index = lang.index["lexeme:kind"]
    entry = lang.lexicon.lexemes[index]
    data = entry.model_dump(mode="json", by_alias=True, exclude_none=True)
    lang.lexicon.lexemes[index] = Lexeme.model_validate({**data, "spelled": {ORTH: ["Kind"]}})
    derive_spellings(lang, [ORTH], load_profiles(), core_cli)
    stored = lang.get("lexeme:kind")
    assert stored is not None
    assert [path for path, _ in lang.redundant(stored)] == [("spelled", ORTH)]
    # A spelling other than the form's, or a variant beside it, is no copy: it stands.
    for spelled in (["Kinde"], ["Kind", "Kint"]):
        lang.lexicon.lexemes[index] = Lexeme.model_validate({**data, "spelled": {ORTH: spelled}})
        lang.filled.clear()
        derive_spellings(lang, [ORTH], load_profiles(), core_cli)
        kept = lang.get("lexeme:kind")
        assert kept is not None
        assert lang.redundant(kept) == []
        assert lang.spelled(kept, ORTH) == spelled
