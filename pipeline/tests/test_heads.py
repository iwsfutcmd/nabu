"""The heads the merge finds for chg's words (nabu.heads over core-cli `find-heads`)."""

from __future__ import annotations

from nabu.heads import FormHeads, Relation, find

from .conftest import CoreCli, compiled_course


def _chg(core_cli: CoreCli) -> dict[str, FormHeads]:
    _diags, compiled = compiled_course(core_cli, "chg")
    assert compiled is not None and compiled.tokens is not None
    return {f.item: f for f in find(compiled.tokens, "chg-Arab/standard", core_cli)}


def test_chg_subjects_are_found_and_nothing_fails(core_cli: CoreCli) -> None:
    forms = _chg(core_cli)
    assert all(f.error is None for f in forms.values())
    # man inimän: the copula marks its subject; män pičaqni ačamän: not the object.
    assert forms["s.cf01.2"].found == [Relation(1, 2, "nsubj")]
    assert forms["s.cf05.1"].found == [Relation(1, 3, "nsubj")]
    # ul namāz ötäydur: the bare object's third person is its own, no evidence.
    assert forms["s.cv04.2"].found == [Relation(1, 3, "nsubj")]
    # ul šahardä aṭ yoq: ul as "that" is a determiner, no subject.
    assert forms["s.02.24"].found == []
    # ul bazārǧa barur erdi: two verbs mark a third person, so the source states which (#30; core
    # alone leaves it unsettled: conformance find-heads/chg/s.13.20).
    assert forms["s.13.20"].found == [Relation(1, 4, "nsubj")]
    assert not any(f.unsettled for f in forms.values())


def test_a_language_with_no_phrase_finds_nothing(core_cli: CoreCli) -> None:
    # Its forms are listed (a lexical swap stands on them), with no head found and none unsettled.
    _diags, compiled = compiled_course(core_cli, "tok")
    assert compiled is not None and compiled.tokens is not None
    forms = find(compiled.tokens, "tok-Latn/standard", core_cli)
    assert forms
    assert all(not f.found and not f.unsettled and f.error is None for f in forms)


def test_jv_heads_stated_on_tokens_are_read(core_cli: CoreCli) -> None:
    # Where the merge finds two heads or two rivals, the course states one (`n`, `head`, `rel`).
    _diags, compiled = compiled_course(core_cli, "jv")
    assert compiled is not None and compiled.tokens is not None
    forms = {f.item: f for f in find(compiled.tokens, "jv-Latn/pujl", core_cli)}
    assert all(f.error is None and not f.unsettled for f in forms.values())
    # Yèn aku bisa, aku teka: each aku the subject of its own clause's verb.
    assert forms["s.cf11.12"].found == [Relation(2, 3, "nsubj"), Relation(4, 5, "nsubj")]


def test_a_subject_two_clauses_share_is_told(core_cli: CoreCli) -> None:
    # Found in its own clause (#472), the second verb having no subject of its own: shared, so the
    # composer swaps none. Two verbs with a subject each share none.
    _diags, compiled = compiled_course(core_cli, "es")
    assert compiled is not None and compiled.tokens is not None
    es = {f.item: f for f in find(compiled.tokens, "es-Latn/standard", core_cli)}
    # Yo quiero ir, pero no puedo. Él sabe que ella está aquí.
    assert es["s.u10.49"].shared == {1}
    assert es["s.cf08.33"].found == [Relation(1, 2, "nsubj"), Relation(4, 5, "nsubj")]
    assert not es["s.cf08.33"].shared
    # Stated by the source, found nowhere else by the merge: apc I want a hot coffee, I'm cold.
    _diags, compiled = compiled_course(core_cli, "apc")
    assert compiled is not None and compiled.tokens is not None
    apc = {f.item: f for f in find(compiled.tokens, "apc-Arab/standard", core_cli)}
    assert apc["s.cv07.15"].shared


def test_joined_words_are_told_apart(core_cli: CoreCli) -> None:
    # Tu je stôl a stolička: together the subject, so neither has a head to state (#30).
    _diags, compiled = compiled_course(core_cli, "sk")
    assert compiled is not None and compiled.tokens is not None
    sk = {f.item: f for f in find(compiled.tokens, "sk-Latn/standard", core_cli)}
    assert not sk["s.u03.14"].unsettled
    assert [n for n, _ in sk["s.u03.14"].joined] == [3, 5]
