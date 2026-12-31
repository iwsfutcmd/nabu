"""Sentences composed from chg's own: a subject swapped, its head made again by the merge
(nabu.compose over core-cli `find-heads`, `sentence-swaps` and `sentence-variants`)."""

from __future__ import annotations

import unicodedata
from collections.abc import Iterable
from dataclasses import replace
from typing import Any, cast

import pytest

from nabu import writing, yamlio
from nabu.compiler.build import load_profiles
from nabu.compiler.composed import relate
from nabu.compiler.gates import gate_texts, says
from nabu.compose import (
    Body,
    Composed,
    add_to_reverse,
    candidates,
    compose,
    plain_line,
    refusals,
    reverse_lines,
    variants,
)
from nabu.heads import find
from nabu.lexicon import load_language
from nabu.paths import LANGUAGES
from nabu.schema.models import LexicalSwaps, SourceToken

from .conftest import ROOT, CoreCli, compiled_course

_CHG: dict[tuple[str, str], Composed] = {}


def _chg(core_cli: CoreCli) -> dict[tuple[str, str], Composed]:
    """chg's sentences composed, once a worker (25 s each time): tests only read them."""
    if _CHG:
        return _CHG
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
    _CHG.update({(c.item, c.lexeme.removeprefix("lexeme:")): c for c in made})
    return _CHG


_ES: list[Composed] = []


def _es(core_cli: CoreCli) -> list[Composed]:
    """es's sentences composed as its compile makes them, once a worker."""
    if not _ES:
        _diags, compiled = compiled_course(core_cli, "es")
        assert compiled is not None and compiled.tokens is not None
        _ES.extend(
            compose(
                compiled.tokens,
                compiled.units,
                compiled.lexicon,
                "es-Latn/standard",
                load_profiles(),
                core_cli,
                lexical=LexicalSwaps.model_validate({"pos": ["NOUN"], "each": 1}),
            )
        )
    return _ES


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


def test_a_composed_sentence_has_its_variants(core_cli: CoreCli) -> None:
    made = _chg(core_cli)
    # ular yaḫši·durlar (s.cf01.15) with siz: yaḫšisiz, never yaḫšisizlär (the plural copula goes
    # with ular); the subject left out, or the copula beside it.
    siz = made[("s.cf01.15", "siz")]
    assert siz.text == "سیز یخشیسیز."
    assert siz.variants == ["سیز یخشی.", "یخشیسیز."]
    # män kättim with ular: the pronoun, -lAr or both left out.
    assert made[("s.cf07.1", "ular")].variants == ["اولار کتتی.", "کتتیلار.", "کتتی."]


def test_a_demonstrative_the_prompt_fits_is_a_variant(core_cli: CoreCli) -> None:
    # ADR 0085, amended: English that is jv kuwi or kaé; that (near you) is kuwi alone.
    def said_of(word: str) -> list[dict[str, object]]:
        return [
            {"text": word, "lexemes": [{"lexeme": f"lexeme:{word.lower().replace('é', 'e')}"}]},
            {"text": " "},
            {"text": "tas", "lexemes": [{"lexeme": "lexeme:tas"}]},
            {"text": "."},
        ]

    body = Body(
        args={
            "lang": "jv",
            "profile": "jv-Latn/pujl",
            "sentences": [said_of("Kuwi"), said_of("Kaé")],
        },
        at={"kuwi": 0, "kae": 1},
    )
    said = {"kuwi": ("en", "(That's|That is) a bag.")}
    assert variants(core_cli, body, ["kuwi"], said) == [[("Kaé tas.", {1: "Kaé"})]]
    said = {"kuwi": ("en", "That (near you) is a bag.")}
    assert variants(core_cli, body, ["kuwi"], said) == [[]]
    assert variants(core_cli, body, ["kuwi"], {}) == [[]]


def test_a_variant_joins_its_reverse_set() -> None:
    unit = 'x:\n  forms:\n    o:\n      text: "a b."\n      reverse: "a b\\nb"\n  next: 1\n'
    out = add_to_reverse(unit, 5, ["a c.", "b."])
    # Without the sentence's full stop, which the set's first line lacks; b is there already.
    assert yamlio.load(out) == {
        "x": {"forms": {"o": {"text": "a b.", "reverse": "a b\nb\na c"}}, "next": 1}
    }
    assert add_to_reverse(unit, 5, ["b."]) == unit


def test_composed_sentences_ship_in_their_units(core_cli: CoreCli) -> None:
    # chg composes (course.yaml `composed`, ADR 0171): män kättim (s.cf07.1) with siz.
    _diags, compiled = compiled_course(core_cli, "chg")
    assert compiled is not None
    composed = {c.id: c for unit in compiled.units for c in unit.composed or []}
    siz = composed["s.cf07.1.c1-siz"]
    assert siz.from_ == "s.cf07.1" and siz.node == "chg.cf07.i-left"
    assert (str(siz.swap.replaced), str(siz.swap.lexeme)) == ("lexeme:man", "lexeme:siz")
    form = siz.forms["chg-Arab/standard"]
    assert "".join(t.surface for t in form.text.tokens) == "سیز کتتینکیز."
    # Its accept set: the text, and the subject left out.
    assert form.reverse.split("\n") == ["سیز کتتینکیز", "کتتینکیز"]
    # The pronoun and its verb are not the sentence's.
    assert form.changed == [0, 2]
    assert {"lexeme:siz", "lexeme:pp2"} <= {str(p) for p in siz.parts}
    assert siz.provenance.author == "generated:compose@1"
    # What the course writes itself is not composed again; one taught later is not shipped.
    texts = {
        "".join(t.surface for t in c.forms["chg-Arab/standard"].text.tokens)
        for c in composed.values()
    }
    authored = {
        "".join(t.surface for t in s.forms["chg-Arab/standard"].text.tokens)
        for unit in compiled.units
        for s in unit.sentences
    }
    assert not texts & authored
    assert not any(
        c.from_ == "s.04.1" and str(c.swap.lexeme) == "lexeme:bizlar" for c in composed.values()
    )


def test_a_noun_given_another_lexeme_ships(core_cli: CoreCli) -> None:
    # chg lists nouns (course.yaml `lexicalSwaps`): män pičaqni ačamän (s.cf05.1) puts ini for
    # pičaq, its -ni kept and made again by the merge; only that word changed.
    _diags, compiled = compiled_course(core_cli, "chg")
    assert compiled is not None
    composed = {c.id: c for unit in compiled.units for c in unit.composed or []}
    ini = composed["s.cf05.1.c2-ini"]
    assert (str(ini.swap.replaced), str(ini.swap.lexeme)) == ("lexeme:pichaq", "lexeme:ini")
    form = ini.forms["chg-Arab/standard"]
    assert "".join(t.surface for t in form.text.tokens) == "من اینینی اچامن."
    assert form.changed == [2]
    # No composed sentence says what a gate sentence says (`gate.seen`).
    gated = gate_texts(compiled.units)
    assert gated
    for c in composed.values():
        for f in c.forms.values():
            said = says(f.model_dump(mode="json", by_alias=True, exclude_none=True)["text"])
            assert said not in gated, c.id


@pytest.mark.parametrize("course", ["chg", "fa"])
def test_no_composed_sentence_writes_the_word_a_gate_asks(core_cli: CoreCli, course: str) -> None:
    # Nor may it, where no lesson of its track does: the word would be one already seen (ADR 0172
    # §2). The tables have most such words, but not a copula on a noun in a case (chg öydädürlär).
    _diags, compiled = compiled_course(core_cli, course)
    assert compiled is not None

    def words(form: Any, at: Iterable[int]) -> set[tuple[str, ...]]:
        tokens = [form.text.tokens[i] for i in at]
        return {
            tuple(
                sorted(str(x) for p in every for x in [p.lexeme, *cast(list[Any], p.merged or [])])
            )
            for t in tokens
            if (every := cast(list[Any], t.lexemes))
        }

    asked: dict[str, set[tuple[str, ...]]] = {}
    for u in compiled.units:
        for g in u.gates or []:
            # A rule of a phrase is asked of two words together, neither of them a new one.
            rules = [t for t in g.tests or [] if t.kind != "phrase"]
            hosts = {str(t.host) for t in rules if t.host}
            for f in g.forms.values():
                asked.setdefault(str(u.track), set()).update(
                    w for w in words(f, range(len(f.text.tokens))) if len(w) > 1 and hosts & {*w}
                )
    for u in compiled.units:
        for s in u.sentences:
            for f in s.forms.values():
                asked.get(str(u.track), set()).difference_update(
                    words(f, range(len(f.text.tokens)))
                )
    assert any(asked.values())
    for u in compiled.units:
        for c in u.composed or []:
            for f in c.forms.values():
                assert not words(f, f.changed) & asked.get(str(u.track), set()), c.id


def test_a_swap_its_verbs_frame_finds_absurd_ships_marked(core_cli: CoreCli) -> None:
    # yue's verbs state frames (ADR 0186, REVIEW): 搭 takes a vehicle, so 我搭老師返工
    # (a teacher for the metro) is made, its accept set as any, and marked absurd; a vehicle
    # put in is not marked.
    _diags, compiled = compiled_course(core_cli, "yue")
    assert compiled is not None
    composed = [c for unit in compiled.units for c in unit.composed or []]
    absurd = [c for c in composed if c.swap.absurd]
    assert absurd and all(c.swap.kind == "lexical" for c in absurd)
    source = yamlio.load(
        (ROOT / "packages/katantra/languages/yue/lexemes.yaml").read_text(encoding="utf-8")
    )
    classes = {x["id"]: x.get("semantic") for x in source["lexemes"]}
    for c in absurd:
        assert classes[str(c.swap.lexeme)], c.id
    plain = [c for c in composed if c.swap.kind == "lexical" and not c.swap.absurd]
    assert plain


@pytest.mark.parametrize(
    ("course", "orthography", "absurd", "plain"),
    [
        # An object, a subject the predicate marks nothing of, what falls and where (katantra#8).
        (
            "uz",
            "uz-Latn/standard",
            {"So\u02bbm iching!", "Singil qimmat emas.", "Divanda qor yog\u02bbadi."},
            {"Stol oling.", "Ukam ertalab ishlaydi."},
        ),
        # A passive's subject is what the active takes as its object, and a command's.
        (
            "jv",
            "jv-Latn/pujl",
            {"Srengéngé nyapu kamar.", "Kabaré ombénen!", "Iwaké dipangan sepur."},
            {"Banyuné dikirim.", "Tèhipun dipunombé Budi."},
        ),
    ],
)
def test_a_noun_its_frame_does_not_expect_is_marked(
    core_cli: CoreCli, course: str, orthography: str, absurd: set[str], plain: set[str]
) -> None:
    _diags, compiled = compiled_course(core_cli, course)
    assert compiled is not None
    marked = {
        "".join(t.surface for t in c.forms[orthography].text.tokens): c.swap.absurd is True
        for unit in compiled.units
        for c in unit.composed or []
    }
    assert {t for t in absurd if marked.get(t) is not True} == set()
    assert {t for t in plain if marked.get(t) is not False} == set()


def test_a_noun_with_no_plural_takes_no_plural_verb(core_cli: CoreCli) -> None:
    # uz Singlim ishga ketdi: a noun without -lar is one, so ketdilar is no answer, though a
    # composed sentence takes each value its subject leaves open (apc ana, either gender).
    _diags, compiled = compiled_course(core_cli, "uz")
    assert compiled is not None
    orth = "uz-Latn/standard"
    seen = 0
    for c in (c for unit in compiled.units for c in unit.composed or []):
        form = c.forms[orth]
        text = "".join(t.surface for t in form.text.tokens)
        if "lar" not in text:
            seen += 1
            assert "lar" not in (form.reverse or ""), (c.id, form.reverse)
    assert seen > 1000


def test_candidates_are_taught_open_and_in_a_fixed_order(core_cli: CoreCli) -> None:
    _diags, compiled = compiled_course(core_cli, "chg")
    assert compiled is not None
    nouns = {str(x.id) for x in compiled.lexicon.lexemes if str(x.pos) == "NOUN"}
    known = sorted(nouns)[:40]
    got = candidates("s.x", 2, known[0], {"NOUN"}, compiled.lexicon, known)
    assert known[0] not in got and set(got) <= set(known[1:])
    assert got == candidates("s.x", 2, known[0], {"NOUN"}, compiled.lexicon, list(reversed(known)))
    # Another sentence or word tries them in another order.
    assert got != candidates("s.y", 2, known[0], {"NOUN"}, compiled.lexicon, known)


def test_a_name_and_a_noun_standing_as_one_take_each_other_s_place(core_cli: CoreCli) -> None:
    """#588: es Abuela, with no article, gives Mami or Marisol, never a noun that needs one; a
    name gives it back; and a name is only ever swapped within its class."""
    _diags, compiled = compiled_course(core_cli, "es")
    assert compiled is not None
    source = yamlio.load(
        (ROOT / "packages/katantra/languages/es/lexemes.yaml").read_text(encoding="utf-8")
    )
    entries = {x["id"]: x for x in source["lexemes"]}

    def named(ident: object) -> bool:
        return "name" in (entries[str(ident)].get("semantic") or [])

    swaps = [
        (str(c.swap.replaced), str(c.swap.lexeme))
        for u in compiled.units
        for c in u.composed or []
        if c.swap.kind == "lexical"
    ]
    propn = {i for i, e in entries.items() if e.get("pos") == "PROPN"}
    crossed = [(a, b) for a, b in swaps if (a in propn) != (b in propn)]
    assert any(a in propn for a, _ in crossed) and any(b in propn for _, b in crossed)
    assert all(named(a) and named(b) for a, b in swaps if a in propn or b in propn)


def test_an_ezafe_takes_only_a_noun_marked_for_it(core_cli: CoreCli) -> None:
    """chg's class `ezafe` (ADR 0176): a noun put where the word carries the ezafe is one marked as
    taking it; a word of a phrase (a light verb, a set ezafe phrase) is never swapped. Read off the
    composer: one shipped may not be left, where a gate asks its word (`spare_gates`)."""
    _diags, compiled = compiled_course(core_cli, "chg")
    assert compiled is not None and compiled.tokens is not None
    lang, errors = load_language(LANGUAGES, "chg")
    assert lang is not None, errors
    source = yamlio.load((LANGUAGES / "chg" / "lexemes.yaml").read_text(encoding="utf-8"))
    hosts = {x["id"] for x in source["lexemes"] if "ezafe" in x.get("classes", [])}
    phrases = {k for k, c in lang.composites.items() if "phrase" in c}
    assert "lexeme:shukr-qil" in phrases and "lexeme:dargah-haqq" in phrases
    made = compose(
        compiled.tokens,
        compiled.units,
        compiled.lexicon,
        "chg-Arab/standard",
        {},
        core_cli,
        lexical=compiled.course.lexicalSwaps,
    )
    swapped = 0
    for c in made:
        for t in c.changed:
            lexemes = [str(x["lexeme"]) for x in t.lexemes]
            base = next((str(x["lexeme"]) for x in t.lexemes if x.get("base")), lexemes[0])
            assert base not in phrases
            if "lexeme:ezafe" in lexemes:
                swapped += 1
                assert base in hosts, (c.item, base)
    assert swapped > 0


def test_a_word_that_opens_a_sentence_takes_the_capital(core_cli: CoreCli) -> None:
    # uz Kitob qani? (s.11): a noun the course writes only small (ism) opens it with the capital
    # core gives it (katantra#27); every composed sentence starts as its source does.
    _diags, compiled = compiled_course(core_cli, "uz")
    assert compiled is not None and compiled.tokens is not None
    made = compose(
        compiled.tokens,
        compiled.units,
        compiled.lexicon,
        "uz-Latn/standard",
        {},
        core_cli,
        lexical=compiled.course.lexicalSwaps,
    )
    [ism] = [c for c in made if (c.item, c.lexeme) == ("s.11", "lexeme:ism")]
    assert ism.text == "Ism qani?"
    assert [(t.surface, t.uncapitalised) for t in ism.changed] == [("Ism", "ism")]
    assert all(c.text[:1] != c.text[:1].lower() for c in made if c.text[:1].isalpha())


def test_a_vocalized_course_composes_from_its_source(core_cli: CoreCli) -> None:
    # fa's bundle adds vowel marks (مَن مَریَم هَستَم); its tokens are the source's (من مریم
    # هستم). The sentence is read as the source writes it (`written`), or no word is found in it.
    _diags, compiled = compiled_course(core_cli, "fa")
    assert compiled is not None and compiled.tokens is not None
    tokens, units, lexicon = compiled.tokens, compiled.units, compiled.lexicon
    orth = "fa-Arab/standard"
    made = compose(tokens, units, lexicon, orth, {}, core_cli, written=compiled.written)
    texts = {(c.item, c.lexeme): c.text for c in made}
    assert texts[("s.13", "lexeme:ishan")] == "ایشان مریم هستند."
    marked = compose(tokens, units, lexicon, orth, {}, core_cli)
    assert ("s.13", "lexeme:ishan") not in {(c.item, c.lexeme) for c in marked}


def _bar(core_cli: CoreCli) -> dict[tuple[str, str], Composed]:
    _diags, compiled = compiled_course(core_cli, "bar")
    assert compiled is not None and compiled.tokens is not None
    made = compose(
        compiled.tokens, compiled.units, compiled.lexicon, "bar-Latn/moser", {}, core_cli
    )
    return {(c.item, c.lexeme.removeprefix("lexeme:")): c for c in made}


def test_a_word_the_course_capitalizes_only_first_is_lower_case_inside(core_cli: CoreCli) -> None:
    # bar writes sie (they) and hattsch only to open a sentence (Sie, Hattsch): inside one, in
    # place of a word in lower case, they are core's spelling, never the course's capital (which
    # would make sie the polite Sie).
    made = _bar(core_cli)
    assert made[("s.u01.21", "sie.pl")].text == "Jo, sie hoaßn Hannes."
    assert made[("s.u10.12", "du")].text == "Du hattsch gearn Keschtn, bitte."


def test_a_subject_of_two_verbs_is_not_swapped(core_cli: CoreCli) -> None:
    # bar Mir essn Brot und trinkn Milch (s.u04.4): the source states mir on essn, but trinkn
    # would take it too and has no subject of its own. A swap would remake essn alone (Du isch
    # Brot und trinkn Milch), so none is made.
    made = _bar(core_cli)
    assert not any(
        item == "s.u04.4" and lexeme in {"du", "i", "sie.pl", "es"} for item, lexeme in made
    )


def test_a_word_its_next_word_chooses_is_made_again(core_cli: CoreCli) -> None:
    # es Hay una casa allá (s.cf02.30) with agua: un agua, never una agua (fem's allomorph before
    # a stressed a-). The article's lexemes are unchanged, but the rules realise it otherwise
    # beside the noun put in, so it is spelled again, and as the course writes that form.
    _diags, compiled = compiled_course(core_cli, "es")
    assert compiled is not None
    composed = {c.id: c for unit in compiled.units for c in unit.composed or []}
    texts = {
        "".join(t.surface for t in f.text.tokens)
        for c in composed.values()
        for f in c.forms.values()
    }
    assert "Hay un agua allá." in texts
    assert not any(t.startswith(("Una agua", "La agua")) or " una agua" in t for t in texts)
    assert not any(" la agua" in t for t in texts)


def test_a_clitic_never_stands_for_a_free_pronoun(core_cli: CoreCli) -> None:
    # es nos, me and te merge onto a verb (`on`, ADR 0166): never a subject in yo's or usted's
    # place (Nos volvimos el domingo, ¿Cómo estamos nos?), though nos stores the values nosotros
    # does.
    _diags, compiled = compiled_course(core_cli, "es")
    assert compiled is not None
    swapped = {
        str(c.swap.lexeme)
        for unit in compiled.units
        for c in unit.composed or []
        if c.swap.kind == "grammatical"
    }
    assert "lexeme:nosotros" in swapped
    assert not swapped & {"lexeme:nos", "lexeme:me", "lexeme:te", "lexeme:se"}


def test_a_pointed_course_reads_beside_from_its_vocalization_layer(core_cli: CoreCli) -> None:
    # hbo spells its words in its vocalized layer (`pointed`): the spirant after a vowel and the
    # conjunctive dagesh are chosen by the word before (#298); וָ is by the word's own stress (#461),
    # and plene and defective are free.
    pointed = writing.varies(core_cli, "hbo-Hebr/tiberian", "vocalized")
    assert pointed == writing.Varies(frozenset({"spirant", "dagesh-conjunctive"}), settled=False)
    assert writing.varies(core_cli, "hbo-Hebr/tiberian").ids == frozenset()


def test_grc_composes_its_graves_and_enclitics_by_writing_beside(core_cli: CoreCli) -> None:
    _diags, compiled = compiled_course(core_cli, "grc")
    assert compiled is not None and compiled.tokens is not None
    made = compose(
        compiled.tokens,
        compiled.units,
        compiled.lexicon,
        "grc-Grek/polytonic",
        load_profiles(),
        core_cli,
        lexical=LexicalSwaps(pos=["NOUN"], each=1),
    )
    texts = {(c.item, c.lexeme.removeprefix("lexeme:")): c.text for c in made}
    # ὁ πατὴρ καὶ ἡ μήτηρ: υἱός in πατήρ's place before καί takes the grave.
    assert texts[("s.02.3", "hyios")] == "ὁ υἱὸς καὶ ἡ μήτηρ."
    # νῦν νὺξ ἐστιν: ἡμέρα, a paroxytone, keeps the enclitic's accent (ἡμέρα ἐστίν).
    assert texts[("s.01.30", "hemera")] == "νῦν ἡμέρα ἐστίν."
    # οὐχ ἡμέρα ἐστίν: νύξ takes οὐ before its consonant, and the enclitic after an oxytone no
    # accent, as the profile's `writing.beside` says, though no sentence writes them so (#338).
    assert texts[("s.01.29", "nyx")] == "οὐ νύξ ἐστιν."


def test_a_pointed_course_composes_its_words_pointed(core_cli: CoreCli) -> None:
    # hbo writes its points in its text (no vocalization file; the profile's `vocalized` layer
    # spells): a changed word is spelled in that layer, as the text is (הֲטוֹבָה, never הטובה).
    _diags, compiled = compiled_course(core_cli, "hbo")
    assert compiled is not None and compiled.tokens is not None
    orth = "hbo-Hebr/tiberian"
    assert compiled.pointed == {orth: "vocalized"}
    tokens, units, lexicon = compiled.tokens, compiled.units, compiled.lexicon
    pointed = compose(tokens, units, lexicon, orth, {}, core_cli, pointed=compiled.pointed)
    made = {(c.item, c.lexeme): c for c in pointed}
    assert made[("s.cf01.23", "lexeme:ani")].text == "הֲטוֹבָה אֲנִי׃"
    plain = {(c.item, c.lexeme): c for c in compose(tokens, units, lexicon, orth, {}, core_cli)}
    assert plain[("s.cf01.23", "lexeme:ani")].text == "הטובה אֲנִי׃"


def test_a_composed_word_has_every_reading_the_course_pins(core_cli: CoreCli) -> None:
    # Every hbo word pins its tiberian reading (from the Codex); the rules make none, so a word
    # the course never writes (הֲטוֹבָה, s.cf01.23 with אֲנִי) leaves its sentence uncomposed,
    # and one it writes (אָדָם, s.cf01.2) ships with the course's reading. טוֹבָה (s.cf01.24 with
    # אֲנִי) is written too, but its first letter's dagesh is chosen by the word before it
    # (`dagesh-conjunctive`, `beside`), and the course never writes it after הֲלֹא (#298).
    _diags, compiled = compiled_course(core_cli, "hbo")
    assert compiled is not None
    composed = {c.id: c for unit in compiled.units for c in unit.composed or []}
    assert composed
    assert "s.cf01.23.c2-ani" not in composed
    assert "s.cf01.24.c3-ani" not in composed
    assert any(i.startswith("s.cf01.2.") and i.endswith("-adam") for i in composed)
    for c in composed.values():
        for form in c.forms.values():
            for t in form.text.tokens:
                if t.lexemes:
                    assert t.readings and "tiberian" in t.readings, (c.id, t.surface)


def _apc(core_cli: CoreCli) -> dict[tuple[str, str], Composed]:
    _diags, compiled = compiled_course(core_cli, "apc")
    assert compiled is not None and compiled.tokens is not None
    made = compose(
        compiled.tokens,
        compiled.units,
        compiled.lexicon,
        "apc-Latn/arabizi",
        {},
        core_cli,
        lexical=compiled.course.lexicalSwaps,
    )
    return {(c.item, c.lexeme.removeprefix("lexeme:")): c for c in made}


def test_a_speaker_left_open_takes_either_gender(core_cli: CoreCli) -> None:
    # apc enta fer7an? (s.cf01.3) with ana: ana says no gender (the speaker's), and a composed
    # sentence has no persons tag to say it, so its accept set takes both (ADR 0085, #38).
    ana = _apc(core_cli)[("s.cf01.3", "ana")]
    assert {ana.text, *ana.variants} == {"ana fer7ane?", "ana fer7an?"}


def test_only_a_closed_class_word_is_swapped_for_its_grammar(core_cli: CoreCli) -> None:
    # apc teta mrida? (s.party.27): teta's gender is her own, so another noun of another gender
    # (2amis mrid?) is another meaning, never a grammatical swap: only `lexicalSwaps` puts one.
    made = _apc(core_cli)
    assert not any(c.item == "s.party.27" and c.kind == "grammatical" for c in made.values())


def _sk(core_cli: CoreCli) -> dict[tuple[str, str], Composed]:
    _diags, compiled = compiled_course(core_cli, "sk")
    assert compiled is not None and compiled.tokens is not None
    made = compose(
        compiled.tokens,
        compiled.units,
        compiled.lexicon,
        "sk-Latn/standard",
        {},
        core_cli,
        lexical=LexicalSwaps.model_validate({"pos": ["NOUN"], "each": 1}),
    )
    return {(c.item, c.lexeme.removeprefix("lexeme:")): c for c in made}


def test_a_capital_of_the_word_itself_is_not_given_to_another(core_cli: CoreCli) -> None:
    # sk Tereza je tiež Slovenka (s.u02.12): a nationality is capitalized inside a sentence too,
    # so pani in its place is written as the course writes it inside one, never Pani.
    made = _sk(core_cli)
    assert made[("s.u02.12", "pani")].text == "Tereza je tiež pani."


def test_a_word_written_by_the_next_is_not_guessed(core_cli: CoreCli) -> None:
    # sk v, vo; k, ku; s, so stand as the course writes them before the new word's letter: no
    # vo mobil (s.u16.2), K káve (s.cf07.12) or v farbe (s.cv08.10). Which stands before a word is
    # stated (`writing.beside`): Hovorím so sestrou (s.cf07.19), s izbou; and with the capital of
    # its place: V chate je zima, Vo farbe je zima.
    made = _sk(core_cli)
    texts = {c.text for c in made.values()}
    assert not any(t.startswith("Vo mobil") or t.startswith("K káve") for t in texts)
    assert made[("s.cf07.19", "izba")].text == "Hovorím s izbou."
    assert made[("s.cv08.10", "farba")].text == "Vo farbe je zima."


def test_a_noun_said_of_the_subject_follows_it(core_cli: CoreCli) -> None:
    # sk Ja som brat (s.cf01.3): brat is stated as byť's xcomp, agreeing in number, so a swapped
    # subject remakes it (#318, the owner on #453): my sme bratia, never my sme brat.
    made = _sk(core_cli)
    assert made[("s.cf01.3", "ty")].text == "Ty si brat."
    assert made[("s.cf01.3", "my")].text == "My sme bratia."


def test_a_name_is_said_of_nobody_of_another_gender(core_cli: CoreCli) -> None:
    # sk On je Dominik, Ona je Tereza, Vy ste pán Baláž? (#561): a name is one person's, of its
    # own gender, and so is a noun that names someone by sex (brat); ja, ty and vy have none.
    texts = {c.text for c in _sk(core_cli).values()}
    assert {"Ja som Dominik.", "Ty si Tereza.", "Ona je Lucka."} <= texts
    assert not {"Ona je Dominik.", "On je Tereza.", "On je Lucka.", "Ona je pán Baláž?"} & texts
    assert not {"Ona je brat.", "On je sestra.", "My sme Dominik."} & texts


def test_a_reverse_line_keeps_the_authors_alternatives(core_cli: CoreCli) -> None:
    # #291, #260: a line of the authored set that writes the sentence's words one by one is
    # written again with the words put in: the other words keep their alternatives and the
    # set's spelling, a word put in is written as reverse sets write it (hbo: no points).
    hbo = "hbo-Hebr/tiberian"
    reverse = "אני ידעתי את האיש\n(אנכי|אנוכי) ידעתי את האיש\nידעתי את האיש"
    surfaces = ["אָנֹכִי", "יָדַעְתִּי", "אֶת", "הָאִישׁ"]
    made = reverse_lines(
        core_cli,
        hbo,
        [(reverse, surfaces, {1: None}), (reverse, surfaces, {4: "הָאָדָם"})],
        plain=True,
    )
    # Only the line whose words take the sentence's (אנכי, not אני) is written again.
    assert made == [["ידעתי את האיש"], ["(אנכי|אנוכי) ידעתי את האדם"]]
    assert plain_line(core_cli, hbo, "אֶת־אָחִי אֲנִי מְבַקֶּשֶׁת׃") == "את אחי אני מבקשת"
    # es: an optional subject is a word of its own; a line in another order writes none.
    es = "es-Latn/standard"
    made = reverse_lines(
        core_cli,
        es,
        [("[Tú] eres cubano\nEres tú cubano", ["Tú", "eres", "cubano"], {3: "cubana"})],
    )
    assert made == [["[Tú] eres cubana"]]


def test_a_pointed_courses_composed_accept_sets_are_plain(core_cli: CoreCli) -> None:
    # #260, #291: hbo's reverse sets are written without points, the composed ones too, and a
    # composed set keeps the alternatives its source's set gives the words left as they were.
    _diags, compiled = compiled_course(core_cli, "hbo")
    assert compiled is not None
    orth = "hbo-Hebr/tiberian"
    composed = {str(c.id): c for u in compiled.units for c in u.composed or []}
    assert composed
    for c in composed.values():
        reverse = str(c.forms[orth].reverse or "")
        assert reverse and not any(unicodedata.category(x) == "Mn" for x in reverse), c.id
    # (s.13.25 with אָח for its first word: its source's spellings of the words left as they were)
    assert "(ואלהיך|ואלוהיך) (אלהי|אלוהי)" in str(composed["s.13.25.c1-ah"].forms[orth].reverse)


def test_a_copied_word_does_not_keep_the_context_it_was_written_in(core_cli: CoreCli) -> None:
    # #292: a word put in a new place is not copied with what its first place gave it: hbo's
    # spirant after a word ending in a vowel (בָאת, written after מִזֶּה, never after אַתְּ) nor a
    # pausal form (שְׁמֶךָ) where no pause stands.
    _diags, compiled = compiled_course(core_cli, "hbo")
    assert compiled is not None and compiled.tokens is not None
    orth = "hbo-Hebr/tiberian"
    profiles = load_profiles()
    made = compose(
        compiled.tokens,
        compiled.units,
        compiled.lexicon,
        orth,
        profiles,
        core_cli,
        pointed=compiled.pointed,
    )
    texts = {c.text for c in made}
    assert "גַּם אַתְּ בָאת׃" not in texts
    shem = {c.text for c in made if c.item == "s.cf05.6"}
    assert "שָׁמַעְתִּי אֶת־שְׁמֶךָ׃" not in shem
    # #461: וָ is chosen by its word's own stress, not by the word before, so וָיוֹם, which the
    # course writes after לַיְלָה alone, is put after another word too.
    shipped = {
        "".join(str(t.surface) for t in c.forms[orth].text.tokens)
        for u in compiled.units
        for c in u.composed or []
    }
    assert {"וָיוֹם", "אוֹר וָיוֹם", "עֶרֶב וָיוֹם"} <= shipped


def test_a_line_with_a_preposition_is_composed(core_cli: CoreCli) -> None:
    # es and apc (#560): a preposition is a word of the phrase (`rel: case`), so its line composes,
    # but never into one the language does not write.
    texts = {c.item: set[str]() for c in _es(core_cli)}
    for c in _es(core_cli):
        texts[c.item].add(c.text)
    assert "Ellos vienen con nosotros." not in texts.get("s.u10.11", set())
    assert "¿Ellos vienen con nosotros?" in texts["s.u10.11"]
    # A pronoun after a preposition is no subject: Daniel va a ir con él al médico.
    assert not any("van" in t for t in texts.get("s.u18.13", set()))
    # A subject of two verbs, one of which says no person: Yo iría con ustedes, pero hoy trabajo.
    assert not any(t.startswith("Ellos") for t in texts.get("s.u19.29", set()))
    every = {t for ts in texts.values() for t in ts}
    assert not any(" de el " in t or " a el " in t for t in every)
    assert "Ese poema me llegó al presión, abuela." not in every


def test_the_lines_core_refuses_are_reported(core_cli: CoreCli) -> None:
    _diags, compiled = compiled_course(core_cli, "es")
    assert compiled is not None and compiled.tokens is not None
    forms = find(compiled.tokens, "es-Latn/standard", core_cli)
    # Every line of the course is made (Yo canto como él since #586, De niña yo siempre le
    # contestaba since katantra#13).
    lines = refusals(compiled.tokens, forms, core_cli)
    assert lines == [f"0 of {len(forms)} sentences and story lines passed over: core refuses them"]
    # Why one is not, with where it stands: a noun by a relation that is no phrase role's.
    one = next(f for f in forms if f.found)
    wrong = replace(one, found=[replace(r, rel="parataxis") for r in one.found])
    lines = refusals(compiled.tokens, [wrong], core_cli)
    assert lines[0].startswith("1 of 1 ")
    assert any("attach parataxis" in x and "es/units/" in x for x in lines[1:])


def test_a_composed_line_numbers_its_own_words(core_cli: CoreCli) -> None:
    # #691: a word copied from another sentence brought that one's numbers. ἐν τῇ οἰκίᾳ εἰμί: the
    # preposition and the article name the noun put in, by its number here.
    _diags, compiled = compiled_course(core_cli, "grc")
    assert compiled is not None
    seen = 0
    for c in (c for unit in compiled.units for c in unit.composed or []):
        for form in c.forms.values():
            parts = [p for t in form.text.tokens for p in t.lexemes or []]
            for i, p in enumerate(parts, 1):
                assert p.n in (None, i), c.id
                if p.head is not None:
                    seen += 1
                    assert parts[p.head - 1].n == p.head, c.id
        if c.id == "s.cv03.24.c3-oikia":
            parts = [p for t in next(iter(c.forms.values())).text.tokens for p in t.lexemes or []]
            assert parts[(parts[0].head or 0) - 1].lexeme == "lexeme:oikia"
    assert seen > 0


def test_a_relation_follows_its_word() -> None:
    # A word written with one lexeme more moves the numbers after it; its base stands for the old.
    def word(surface: str, **more: object) -> SourceToken:
        return SourceToken.model_validate({"surface": surface, **more})

    source = [
        word("a", lexeme="x", n=1, head=2, rel="nsubj"),
        word("b", lexeme="y", n=2),
        word("c", lexeme="z", n=3, head=2, rel="obj"),
    ]
    tokens = [
        {"lexemes": [{"lexeme": "lexeme:w", "base": True, "n": 7}, {"lexeme": "lexeme:end"}]},
        {"lexemes": [{"lexeme": "lexeme:y", "n": 2}]},
        {"lexemes": [{"lexeme": "lexeme:z", "n": 3, "head": 2, "rel": "obj"}]},
    ]
    relate(source, tokens)
    assert tokens == [
        {
            "lexemes": [
                {"lexeme": "lexeme:w", "base": True, "n": 1, "head": 3, "rel": "nsubj"},
                {"lexeme": "lexeme:end"},
            ]
        },
        {"lexemes": [{"lexeme": "lexeme:y", "n": 3}]},
        {"lexemes": [{"lexeme": "lexeme:z", "n": 4, "head": 3, "rel": "obj"}]},
    ]


def test_a_pronoun_ships_in_each_number(core_cli: CoreCli) -> None:
    # #693: sk on chooses its number where the verb marks it, and each is a line of its own. The
    # singular, once the only one, keeps its id.
    _diags, compiled = compiled_course(core_cli, "sk")
    assert compiled is not None
    texts = {
        c.id: "".join(t.surface for t in next(iter(c.forms.values())).text.tokens)
        for unit in compiled.units
        for c in unit.composed or []
    }
    assert texts["s.cf01.20.c1-on"] == "On tam nie je."
    assert texts["s.cf01.20.c1-on~Plur"] == "Oni tam nie sú."
    assert len(set(texts.values())) == len(texts)
