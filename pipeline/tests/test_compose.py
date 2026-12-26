"""Sentences composed from chg's own: a subject swapped, its head made again by the merge
(nabu.compose over core-cli `find-heads`, `phrase-swaps`, `phrase-variants` and `spell`)."""

from __future__ import annotations

import unicodedata
from pathlib import Path
from typing import cast

from nabu import yamlio
from nabu.compiler.build import load_profiles
from nabu.compiler.gates import gate_texts, says
from nabu.compose import (
    Composed,
    add_to_reverse,
    beside_choice,
    beside_ids,
    candidates,
    compose,
    plain_line,
    refusals,
    respell,
    reverse_lines,
)
from nabu.heads import find
from nabu.lexicon import load_language
from nabu.paths import LANGUAGES
from nabu.schema.models import LexicalSwaps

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


def test_respell_leaves_a_word_out_with_its_space() -> None:
    text, surfaces = "اولار شهردین چیقتیلار.", ["اولار", "شهردین", "چیقتیلار"]
    assert respell(text, surfaces, {1: None}) == "شهردین چیقتیلار."
    assert respell(text, surfaces, {3: None}) == "اولار شهردین."
    assert respell(text, surfaces, {3: "چیقتی"}) == "اولار شهردین چیقتی."
    assert respell(text, ["nowhere"], {}) is None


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
    # A word with a bound lexeme whose hosts must be attested (chg's ezafe) takes only its hosts.
    hosts = {known[3], known[5], "lexeme:not-taught"}
    assert candidates("s.x", 2, known[0], {"NOUN"}, compiled.lexicon, known, [hosts]) == [
        x for x in got if x in hosts
    ]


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


def test_an_ezafe_takes_only_a_noun_the_course_writes_with_it(core_cli: CoreCli) -> None:
    """chg's `lexicalSwaps.attested`: a noun swapped where it carries the ezafe is one the course
    writes with it; a word of a phrase (a light verb, a set ezafe phrase) is never swapped."""
    _diags, compiled = compiled_course(core_cli, "chg")
    assert compiled is not None
    # Every token the course writes with the ezafe (lessons, stories, gates), as the composer
    # reads them.
    hosts: set[str] = set()

    def visit(node: object) -> None:
        if isinstance(node, list):
            for x in cast(list[object], node):
                visit(x)
        elif isinstance(node, dict):
            for key, value in cast(dict[str, object], node).items():
                if key == "lexemes" and isinstance(value, list):
                    parts = [
                        cast(dict[str, object], x)
                        for x in cast(list[object], value)
                        if isinstance(x, dict)
                    ]
                    if any(p.get("lexeme") == "ezafe" for p in parts):
                        hosts.update(f"lexeme:{p['lexeme']}" for p in parts if p.get("base"))
                else:
                    visit(value)

    units = Path(__file__).parents[2] / "courses" / "chg" / "units"
    for path in sorted(units.glob("*.yaml")):
        visit(yamlio.load(path.read_text(encoding="utf-8")))
    lang, errors = load_language(LANGUAGES, "chg")
    assert lang is not None, errors
    phrases = {k for k, c in lang.composites.items() if "phrase" in c}
    assert "lexeme:shukr-qil" in phrases and "lexeme:dargah-haqq" in phrases
    swapped = 0
    for unit in compiled.units:
        for c in unit.composed or []:
            form = c.forms["chg-Arab/standard"]
            for i in form.changed:
                tok = form.text.tokens[i]
                base = next(
                    (str(x.lexeme) for x in tok.lexemes or [] if x.base),
                    str((tok.lexemes or [])[0].lexeme),
                )
                assert base not in phrases
                merged = [str(m) for x in tok.lexemes or [] for m in x.merged or []]
                if "lexeme:ezafe" in [str(x.lexeme) for x in tok.lexemes or []] + merged:
                    swapped += 1
                    assert base in hosts, (c.id, base)
    assert swapped > 0


def test_no_sentence_is_composed_in_the_wrong_case(core_cli: CoreCli) -> None:
    # uz Kitob qani? (s.11): a noun the course never writes capitalized (ism) does not open it,
    # since no case is changed in code; every composed sentence starts as its source does.
    _diags, compiled = compiled_course(core_cli, "uz")
    assert compiled is not None and compiled.tokens is not None
    made = compose(
        compiled.tokens, compiled.units, compiled.lexicon, "uz-Latn/standard", {}, core_cli
    )
    assert made
    assert ("s.11", "lexeme:ism") not in {(c.item, c.lexeme) for c in made}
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


def test_a_word_beside_a_changed_one_is_written_as_the_course_writes_them() -> None:
    # grc writes a final acute grave before another word and an enclitic's accent by the word
    # before it (`beside` alternatives): each two tokens beside a change, one of whose spelling
    # its neighbour chooses, must be two the course writes side by side, or nothing is composed.
    stream: list[int | str] = [1, 2, "."]
    pairs = {(None, "ὁ"), ("ὁ", "υἱός"), ("υἱός", "."), ("ὁ", "υἱὸς"), ("υἱὸς", "καὶ")}
    surfaces = ["ὁ", "πατήρ"]
    options = {2: ["υἱὸς", "υἱός"]}
    varies = {2: True}
    assert beside_choice(stream, options, varies, surfaces, pairs) == {2: "υἱός"}
    assert beside_choice([1, 2, 3], options, varies, ["ὁ", "πατὴρ", "ἐστι"], pairs) is None
    # A word whose spelling nothing beside it chooses needs no such evidence.
    assert beside_choice(stream, {2: ["νύξ"]}, {2: False}, surfaces, set()) == {2: "νύξ"}


def test_a_pointed_course_reads_beside_from_its_vocalization_layer() -> None:
    # hbo spells its words in its vocalized layer (`pointed`): the spirant after a vowel and the
    # conjunctive dagesh are chosen by the word before (#298); וָ is by the word's own stress (#461),
    # and plene and defective are free.
    profile = load_profiles()["hbo-Hebr/tiberian"]
    chosen = {"spirant", "dagesh-conjunctive"}
    assert beside_ids(profile, "vocalized") == chosen
    assert beside_ids(profile) == set()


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
    # vo mobil (s.u16.2), K káve (s.cf07.12), so izbou (s.cf07.19) or v farbe (s.cv08.10).
    made = _sk(core_cli)
    texts = {c.text for c in made.values()}
    assert not any(t.startswith("Vo mobil") or t.startswith("K káve") for t in texts)
    assert ("s.cf07.19", "izba") not in made
    assert ("s.cv08.10", "farba") not in made


def test_a_noun_said_of_the_subject_follows_it(core_cli: CoreCli) -> None:
    # sk Ja som brat (s.cf01.3): brat is stated as byť's xcomp, agreeing in number, so a swapped
    # subject remakes it (#318, the owner on #453): my sme bratia, never my sme brat.
    made = _sk(core_cli)
    assert made[("s.cf01.3", "ty")].text == "Ty si brat."
    assert made[("s.cf01.3", "my")].text == "My sme bratia."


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
    lines = refusals(compiled.tokens, forms, core_cli)
    assert "passed over: core refuses them" in lines[0]
    # Why, with where one stands (yo canto como él: como's `case` is no phrase role's).
    assert any("attach case SCONJ" in x and "es/units/" in x for x in lines[1:])
    assert not any("attach case ADP" in x for x in lines)
