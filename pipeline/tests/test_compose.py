"""Sentences composed from chg's own: a subject swapped, its head made again by the merge
(nabu.compose over core-cli `find-heads`, `phrase-swaps` and `spell`)."""

from __future__ import annotations

from nabu.compose import Composed, compose

from .conftest import CoreCli, compiled_course


def _chg(core_cli: CoreCli) -> dict[tuple[str, str], Composed]:
    _diags, compiled = compiled_course(core_cli, "chg")
    assert compiled is not None and compiled.tokens is not None
    made = compose(
        compiled.tokens,
        compiled.units,
        compiled.lexicon,
        "chg-Arab/standard",
        {},
        core_cli,
    )
    return {(c.item, c.lexeme.removeprefix("lexeme:")): c for c in made}


def test_a_subject_swapped_remakes_its_verb(core_cli: CoreCli) -> None:
    made = _chg(core_cli)
    # män kättim "I left" (s.cf07.1): ular kättilär, sän kättiŋ.
    assert made[("s.cf07.1", "ular")].text == "اولار کتتیلار."
    assert made[("s.cf07.1", "san")].text == "سن کتتینک."
    # A predicate's copula: man inimän (s.cf01.2), ul ini·dur.
    assert made[("s.cf01.2", "ul")].text == "اول اینی\u200cدور."


def test_what_the_course_already_has_or_has_not_taught(core_cli: CoreCli) -> None:
    made = _chg(core_cli)
    # män Türkmän (s.04.1) with biz is the course's own s.04.2.
    assert made[("s.04.1", "biz")].authored == "s.04.2"
    # bizlär is taught in unit 18: not yet at unit 4.
    assert "lexeme:bizlar" in made[("s.04.1", "bizlar")].untaught
    assert made[("s.04.1", "san")].untaught == []


def test_a_reflexive_is_not_swapped(core_cli: CoreCli) -> None:
    # ul öz kitābini oqudi (s.09.9): öz agrees with its subject.
    assert not any(item == "s.09.9" for item, _ in _chg(core_cli))
