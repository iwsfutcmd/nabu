"""The heads the merge finds for chg's words (nabu.heads over core-cli `find-heads`)."""

from __future__ import annotations

from dataclasses import replace

from nabu.heads import FormHeads, Relation, find, place, stated_heads

from .conftest import CoreCli, compiled_course


def _chg(core_cli: CoreCli) -> dict[str, FormHeads]:
    _diags, compiled = compiled_course(core_cli, "chg")
    assert compiled is not None and compiled.tokens is not None
    return {f.item: f for f in find(compiled.tokens, "chg-Arab/standard", core_cli)}


def test_chg_subjects_are_found_and_nothing_fails(core_cli: CoreCli) -> None:
    forms = _chg(core_cli)
    assert all(f.error is None for f in forms.values())
    # man inimän: the copula marks its subject; män pičaqni ačamän: the verb marks its own, and its
    # frame takes the object.
    assert forms["s.cf01.2"].found == [Relation(1, 2, "nsubj")]
    assert forms["s.cf05.1"].found == [Relation(1, 3, "nsubj"), Relation(2, 3, "obj")]
    # ul namāz ötäydur: the bare object's third person is its own, no evidence; the frame places it.
    assert forms["s.cv04.2"].found == [Relation(1, 3, "nsubj"), Relation(2, 3, "obj")]
    # ul šahardä aṭ yoq: ul as "that" is a determiner, no subject.
    assert forms["s.02.24"].found == []
    # ul bazārǧa barur erdi: two verbs mark a third person, so the source states which (#30; core
    # alone leaves it unsettled: conformance find-heads/chg/s.13.20).
    assert forms["s.13.20"].found == [Relation(1, 4, "nsubj"), Relation(2, 3, "obl")]
    # What is left unsettled is two nouns for one slot of one verb (inim här kün kelür: my brother
    # comes every day), told and never guessed.
    for f in forms.values():
        slots = [(r.head, r.rel) for _n, heads in f.unsettled for r in heads]
        assert all(slots.count(slot) > 1 for slot in slots), f.item


def test_a_language_with_no_phrase_finds_nothing(
    core_cli: CoreCli,
) -> None:
    # Its forms are listed (a lexical swap stands on them) with the heads their source states and no
    # other, none unsettled.
    # Every course's language states one now, so tok's is taken away.
    _diags, compiled = compiled_course(core_cli, "tok")
    assert compiled is not None and compiled.tokens is not None
    forms = find(compiled.tokens, "tok-Latn/standard", core_cli)
    assert any(r.rel == "obj" for f in forms for r in f.found)
    lang = compiled.tokens.lang
    bare = replace(lang, declared=lang.declared.model_copy(update={"phrase": None}))
    forms = find(replace(compiled.tokens, lang=bare), "tok-Latn/standard", core_cli)
    assert forms
    assert all(not f.unsettled and f.error is None for f in forms)
    for f in forms:
        stated = [Relation(n, h, rel) for n, (h, rel) in sorted(stated_heads(f.sites).items())]
        assert f.found == stated, f.item
    assert sum(1 for f in forms if not f.found) > len(forms) / 2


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
    # Stated by the source, for the merge finds two: apc my family is small, but sweet. Not I want
    # a hot coffee, I'm cold: the coffee is what is hot, never I.
    _diags, compiled = compiled_course(core_cli, "apc")
    assert compiled is not None and compiled.tokens is not None
    apc = {f.item: f for f in find(compiled.tokens, "apc-Arab/standard", core_cli)}
    assert apc["s.cv01.20"].shared == {1}
    assert not apc["s.cv07.15"].shared


def test_joined_words_are_told_apart(core_cli: CoreCli) -> None:
    # Tu je stôl a stolička: together the subject, so neither has a head to state (#30).
    _diags, compiled = compiled_course(core_cli, "sk")
    assert compiled is not None and compiled.tokens is not None
    sk = {f.item: f for f in find(compiled.tokens, "sk-Latn/standard", core_cli)}
    assert not sk["s.u03.14"].unsettled
    assert [n for n, _ in sk["s.u03.14"].joined] == [3, 5]


def test_articles_and_adjectives_are_placed_beside_their_noun(core_cli: CoreCli) -> None:
    """Agreement proves no head, so an article's and an adjective's are told by their place (ADR
    0172, amendment of 2026-12-30), and apart from those the merge finds."""
    _diags, compiled = compiled_course(core_cli, "grc")
    assert compiled is not None and compiled.tokens is not None
    forms = find(compiled.tokens, "grc-Grek/polytonic", core_cli)
    placed = {f.item: f for f in place(compiled.tokens, forms, core_cli)}
    # ὁ βασιλεὺς σοφός ἐστιν: the article is the king's; the adjective is said of him, as its source
    # states.
    king = placed["s.10.64"]
    assert king.placed == [Relation(1, 2, "det")]
    assert Relation(3, 4, "xcomp") in king.found
    # Κῦρος ὁ Δαρείου: the article makes a noun of the genitive (son of Darius), and is not Cyrus's.
    assert [n for n, _ in placed["s.02.32"].open] == [2]


def test_a_mark_parts_two_words_and_a_maqaf_does_not(core_cli: CoreCli) -> None:
    _diags, compiled = compiled_course(core_cli, "hbo")
    assert compiled is not None and compiled.tokens is not None
    forms = find(compiled.tokens, "hbo-Hebr/tiberian", core_cli)
    # wayyar ʾĕlōhîm ʾeṯ-hāʾôr kî-ṭôḇ: ʾeṯ marks the light as the object, so God is the subject.
    light = next(f for f in forms if f.item == "s.01.26")
    assert not light.unsettled and not any(s.apart for s in light.sites)
    _diags, compiled = compiled_course(core_cli, "es")
    assert compiled is not None and compiled.tokens is not None
    sites = [c.site for c in compiled.tokens.checks]
    assert any(s.apart for s in sites) and not all(s.apart for s in sites)
