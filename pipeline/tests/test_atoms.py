"""What is taught (ADR 0172, step 1): a course's atoms and their hosts (nabu.atoms)."""

from __future__ import annotations

from nabu.atoms import MAIN, report, shown_only

from .conftest import CoreCli, compiled_course


def test_uz_writes_every_sound_change_on_two_words_of_each_track(core_cli: CoreCli) -> None:
    _diags, compiled = compiled_course(core_cli, "uz")
    assert compiled is not None and compiled.tokens is not None
    r = report("uz", compiled.tokens, compiled.units, compiled.lexicon, core_cli)
    assert r.tracks == [MAIN, "closed-first"]
    # An ending has one form (ADR 0167): the dative's three are the rules' (-ga, -ka, -qa).
    rules = r.atoms["rule"]
    assert not any(a.startswith("lexeme:dat|") for a in r.atoms["allomorph"])
    assert {"rule:uz-hard-g|k", "rule:uz-hard-g|q", "rule:uz-linking-vowel|drop"} <= set(rules)
    for kind in ("allomorph", "rule"):
        for atom in r.atoms[kind]:
            for track in r.tracks:
                # menga: the main track's -n goes on men and sen alone, which are closed words.
                own = "closed" if (atom, track) == ("rule:uz-fleeting-n|n", MAIN) else "ok"
                assert r.status(kind, atom, track) in (own, "-"), (atom, track)
    # Parkka, qishloqqa: written, and askable on the words the track introduces.
    k = rules["rule:uz-hard-g|k"][MAIN]
    assert len(k.written) >= 2 and k.askable
    # An alternation no two lexemes state: the linking vowel is one rule, not eleven endings'.
    assert not any(len(a.lexemes) >= 3 for a in r.alternations)
    # uz-Cyrl's е and э: a spell atom, uz-Latn none.
    assert any(a.startswith("spell:uz-Cyrl/standard|") for a in r.atoms["spell"])
    assert r.plain == ["uz-Latn/standard"]


def test_uz_gates_need_a_sentence_per_target_and_direction(core_cli: CoreCli) -> None:
    """ADR 0173 step 1: the pool per track, and the dative's -ka with its new hosts."""
    from nabu.gates import measure

    _diags, compiled = compiled_course(core_cli, "uz")
    assert compiled is not None and compiled.tokens is not None
    r = report("uz", compiled.tokens, compiled.units, compiled.lexicon, core_cli)
    needs = measure(r, compiled.lexicon, None)
    assert needs.directions == ["production", "understanding"]
    main = next(t for t in needs.tracks if t.track == MAIN)
    # The first pool is the rule atoms'; lexemes wait for the composer (the owner, 2026-12-10).
    first = len(main.rules) + len(main.closed) + len(main.closed_own)
    assert needs.pool(main) == first * 2
    assert needs.deferred(main) == (len(main.lexemes) + len(main.own)) * 2
    # Closed-class lexemes are in the first pool, open ones wait; bound ones need a new host.
    assert "lexeme:men" in main.closed and "lexeme:mushuk" in main.lexemes
    assert not set(main.closed) & set(main.lexemes)
    pl = next(x for x in main.rules if x.atom == "lexeme:pl")
    assert pl.kind == "affix" and pl.new
    # A spelling or reading atom is gated only where an unseen form gives it a new site;
    # uz's е and э fall only in stems, which go with their lexemes.
    assert all(x.new for x in main.rules if x.kind in ("spell", "reading"))
    assert any(x.atom.startswith("spell:uz-Cyrl/standard|") for x in main.in_stems)
    # A bound lexeme with allomorphs is gated by them, never as a lexeme of its own.
    assert "lexeme:poss-3" not in {x.atom for x in main.rules}
    assert "lexeme:poss-3|else" in {x.atom for x in main.rules}
    k = next(x for x in main.rules if x.atom == "rule:uz-hard-g|k")
    # mushuk: a word the track's paradigms take -ka on that no lesson writes with it.
    assert "lexeme:mushuk" in k.new


def test_a_bound_lexeme_on_closed_hosts_alone_is_theirs(core_cli: CoreCli) -> None:
    """yue's plural 哋 merges onto 我, 你 and 佢 alone, all closed-class: no new host exists, so it
    is those lexemes' own, gated by any sentence never seen that writes it (#99)."""
    from nabu.gates import measure

    _diags, compiled = compiled_course(core_cli, "yue")
    assert compiled is not None and compiled.tokens is not None
    r = report("yue", compiled.tokens, compiled.units, compiled.lexicon, core_cli)
    for t in measure(r, compiled.lexicon, None).tracks:
        assert "lexeme:pl" in t.closed_own
        assert not any(x.atom == "lexeme:pl" for x in t.rules)


def test_a_word_that_never_changes_is_asked_in_its_own_form_alone(core_cli: CoreCli) -> None:
    """mr's आजारी and नको say `requires: []`: no case or person merges onto them, so their
    category's cells (आजारीए, नकोआल) are no forms of theirs and host no atom (#79)."""
    _diags, compiled = compiled_course(core_cli, "mr")
    assert compiled is not None and compiled.tokens is not None
    r = report("mr", compiled.tokens, compiled.units, compiled.lexicon, core_cli)
    never = {"lexeme:ajari", "lexeme:anandi", "lexeme:nako"}
    for kind, by in r.atoms.items():
        for atom, tracks in by.items():
            # Their own forms (आजारी) still spell what they spell: only a vowel letter after a
            # vowel, which a cell's ending alone would write, is checked among the spellings.
            if kind == "spell" and "after=[a" not in atom:
                continue
            for h in tracks.values():
                assert not never & h.askable, atom


def test_jv_names_its_gaps_and_gates_none_of_them(core_cli: CoreCli) -> None:
    """A voice prefix has no form before a verb with no voice (lunga, turu: the allomorph
    `none`): a gap, which no word writes and no gate asks for. Every other allomorph and the
    nasal's branches stand on two words of each track."""
    from nabu.gates import measure

    _diags, compiled = compiled_course(core_cli, "jv")
    assert compiled is not None and compiled.tokens is not None
    r = report("jv", compiled.tokens, compiled.units, compiled.lexicon, core_cli)
    assert r.tracks == [MAIN, "closed-first"]
    voices = ("av", "di", "dipun", "dak", "kok", "pass.kr", "ke", "ka", "in")
    # Nor has the passive's command (-en): a verb of no voice is its own (lunga!, never lungaen);
    # and the doubled verb with changed vowels is only a salin-swara verb's (mloka-mlaku).
    assert r.gaps == {f"lexeme:{v}|before.class=no-voice" for v in voices} | {
        "lexeme:imp.pass|after.class=no-voice",
        "lexeme:dwi|else",
    }
    # -in- after dh or th: lessons write dhinahar, the gates ask thinuthuk (#30).
    paired = {"rule:jv-infix|h"}
    for kind, atoms in r.atoms.items():
        for atom in atoms:
            want = (
                ("gap",)
                if kind == "allomorph" and atom in r.gaps
                else ("paired",)
                if atom in paired
                else ("ok", "-")
            )
            for track in r.tracks:
                assert r.status(kind, atom, track) in want, (kind, atom, track)
    needs = measure(r, compiled.lexicon, None)
    for t in needs.tracks:
        gated = {x.atom for x in t.rules}
        assert not gated & r.gaps
        # The active prefix on a verb a track writes only in the passive: its branch by the
        # verb's first sound.
        assert {f"rule:jv-nasal|{b}" for b in "bdgkpst"} <= gated
        assert "lexeme:av|before.class=bare-active" in gated
        # -aké and -i merge onto any verb (a learner's rule, 2026-12-14): the vowel they change
        # and the commands made with them are gated on verbs the lessons never wrote with them.
        suffixed = {"rule:jv-suffix-vowel|u", "rule:jv-imperative|caus", "rule:jv-imperative|loc"}
        assert suffixed <= gated and not suffixed & set(t.own)


def test_a_class_chosen_atom_is_covered_per_pattern() -> None:
    """ADR 0172's ruling of 2026-12-15: an ending chosen by class (sk's instrumental -ou, one atom
    for every feminine pattern) is covered in lessons where a word writes it and the lessons write
    that word's pattern, in any cell, on two words; an atom chosen by sound needs two words."""
    from nabu.atoms import Hosts, Report

    ou, ka = "lexeme:ins.sg|form=ou;Gender=Fem", "lexeme:dat|after.endsIn=k"
    zena = "after.endsIn=+[ay];after.own.Gender=Fem"
    kost = "after.class=kost;after.own.Gender=Fem"

    def hosts(*words: str) -> dict[str, Hosts]:
        h = Hosts()
        for w in words:
            h.written[w].add("s.1")
        return {MAIN: h}

    r = Report(
        "zz",
        [MAIN],
        {"allomorph": {ou: hosts("lexeme:skola"), ka: hosts("lexeme:park")}},
        {},
        [],
        [],
        {MAIN: {"lexeme:ins.sg", "lexeme:dat"}},
        class_chosen={ou},
        atom_patterns={(MAIN, ou): {zena}},
        pattern_words={
            (MAIN, zena): {"lexeme:skola", "lexeme:kniha"},
            (MAIN, kost): {"lexeme:jar"},
        },
    )
    # školou written once, and škola, kniha (gen.sg školy, knihy) of the žena pattern: covered.
    assert r.status("allomorph", ou, MAIN) == "ok"
    # Taken only in the kost pattern, whose one word is jar: short, as before.
    r.atom_patterns[(MAIN, ou)] = {kost}
    assert r.status("allomorph", ou, MAIN) != "ok"
    # Chosen by sound, one word is one word.
    r.pattern_words[(MAIN, "after.endsIn=k")] = {"lexeme:park", "lexeme:tushlik"}
    assert r.status("allomorph", ka, MAIN) != "ok"


def test_an_atom_of_two_words_teaches_on_one_and_gates_on_the_other() -> None:
    """The owner, 2026-12-16 (#167): where a track has only two words for an atom (fa's -āstan
    present, khāstan and kāstan), the lessons write it on one and the other is its gate's new
    host: `paired`, not short. With a third word the lessons write two again."""
    from nabu.atoms import Hosts, Report

    ah = "rule:fa-present-class|ah"
    h = Hosts()
    h.written["lexeme:khastan"].add("s.1")
    h.askable |= {"lexeme:khastan", "lexeme:kastan"}
    r = Report("zz", [MAIN], {"rule": {ah: {MAIN: h}}}, {}, [], [], {MAIN: set()})
    assert r.status("rule", ah, MAIN) == "paired"
    h.askable.add("lexeme:third")
    assert r.status("rule", ah, MAIN) == "sentences"


def test_closed_words_own_atom_is_not_short() -> None:
    """#231: a rule or allomorph whose every host is closed-class (uz's -ni after men and sen; sk's
    pronoun cases on sa and si) is those words' own, gated with them: `closed`, not short."""
    from nabu.atoms import SHORT, Hosts, Report

    dat = "lexeme:dat|else"
    h = Hosts()
    h.written["lexeme:si"].add("s.1")
    r = Report("zz", [MAIN], {"allomorph": {dat: {MAIN: h}}}, {}, [], [], {MAIN: {"lexeme:dat"}})
    assert r.status("allomorph", dat, MAIN) == "one-word"
    r.closed = {"lexeme:si"}
    assert r.status("allomorph", dat, MAIN) == "closed"
    assert "closed" not in SHORT
    # Open hosts among them make it a rule a learner carries: counted as before.
    h.askable |= {"lexeme:kniha", "lexeme:skola"}
    assert r.status("allomorph", dat, MAIN) == "sentences"


def test_a_cell_leaving_a_chosen_value_open_is_no_cell_of_the_lexeme(core_cli: CoreCli) -> None:
    """#231: sk's on chooses its number, so `Case=Dat` (no number) is no form of it (core would
    give the bare on with the case's `else`): it hosts no pronoun case's `else`, sa and si do."""
    _diags, compiled = compiled_course(core_cli, "sk")
    assert compiled is not None and compiled.tokens is not None
    r = report("sk", compiled.tokens, compiled.units, compiled.lexicon, core_cli)
    for case in ("gen", "dat", "loc", "ins"):
        for h in r.atoms["allomorph"][f"lexeme:{case}|else"].values():
            assert not {"lexeme:on", "lexeme:ona", "lexeme:ono"} & h.askable, case


def test_hbo_final_letters_are_their_ordinary_ones_and_the_name_reads_by_itself(
    core_cli: CoreCli,
) -> None:
    """ADR 0172's ruling of 2026-12-22 (#242): a profile's `shapes` make \u05da as k (one word)
    the same atom as \u05db as k, and an entry's `quirks` keep the divine name's reading, and
    natan's nun in its -t endings (2026-12-23), that word's own."""
    from nabu.atoms import SHORT, scheme_relations
    from nabu.gates import measure

    _diags, compiled = compiled_course(core_cli, "hbo")
    assert compiled is not None and compiled.tokens is not None
    r = compiled.atoms or report(
        "hbo",
        compiled.tokens,
        compiled.units,
        compiled.lexicon,
        core_cli,
        *scheme_relations(),
    )
    assert r.notes == []
    finals = dict(
        zip("\u05da\u05dd\u05df\u05e3\u05e5", "\u05db\u05de\u05e0\u05e4\u05e6", strict=True)
    )
    assert r.shapes["tiberian"] == finals
    readings = r.atoms["reading"]
    assert not any(a.startswith(f"reading:tiberian|{f}=") for a in readings for f in finals)
    k = readings["reading:tiberian|\u05db=k"][MAIN]
    assert {"lexeme:bakhah", "lexeme:berakhah"} <= set(k.written)
    # Where a final form is written is a rule's place, named by the ordinary letter it takes: the
    # lexicon writes no other (#780). An atom so far only of the pointed layer, where another rule
    # would take the letter too.
    for letter in finals.values():
        assert any(a.endswith(f"$:{letter}") for a in r.atoms["spell"])
    yhwh = {"lexeme:yhwh"}
    assert r.quirks == {
        "rule:hbo-assimilation|nun": {"lexeme:natan"},
        "rule:hbo-qere|adonay": yhwh,
        "reading:tiberian|\u05d9\u05d4\u05d5\u05d4=\u02be\u0103\u1e0f\u014dn\u0101y": yhwh,
        "reading:tiberian|\u05d9\u05d4\u05d5\u05d4=\u02be\u1e0f\u014dn\u0101y": yhwh,
        # Two words' (2026-12-25): no other noun loses its vowel so before a suffix.
        "rule:hbo-short-tsere|suffix": {"lexeme:ben", "lexeme:shem"},
        # Two words' (2026-12-31, #738): no other noun is free and has the -\u00ee before an owner.
        "lexeme:sg.cons|after.class=construct-i": {"lexeme:av", "lexeme:ah"},
        # One verb's (2026-12-31, #723).
        "rule:hbo-hataf|resh": {"lexeme:barakh"},
    }
    # Two letters that are the same written once: every verb's, never natan's own.
    once = r.hosts_of("rule", "rule:hbo-ending-once|once")
    assert {"lexeme:mut", "lexeme:karat"} <= once
    needs = measure(r, compiled.lexicon, None)
    for atom, names in r.quirks.items():
        kind = next(k for k, atoms in r.atoms.items() if atom in atoms)
        assert r.quirk(kind, atom)
        assert r.status(kind, atom, MAIN) in {"quirk", "ok"}
        assert r.hosts_of(kind, atom) == names
        for t in needs.tracks:
            assert not any(x.atom == atom for x in t.rules)
    # The plural that writes nothing: mayim and the like have no other form, so it is asked of
    # elohim alone (God, or gods), and is that word's own.
    silent = "lexeme:pl|after.class=plural-only"
    assert r.hosts_of("allomorph", silent) > {"lexeme:elohim", "lexeme:mayim"}
    assert r.choosers(silent) == {"lexeme:elohim"}
    for t in needs.tracks:
        assert silent in t.own and not any(x.atom == silent for x in t.rules)
    # Where the language or the course has two words for an atom, lessons write one and gates ask
    # the other (ADR 0172): amar and akhal in pause, kaf and yad, ben and shem, har and am,
    # le'emor and le'elohim, mar'eh and miqneh, eved and adamah, hanan and kol, hanan and hayah.
    paired = {
        ("rule:hbo-pause|alef-verb", MAIN),
        ("rule:hbo-short-tsere|closed", MAIN),
        ("rule:hbo-quiescent-alef|prefix", "closed-first"),
        ("rule:hbo-iii-he-noun|apparent-plural", MAIN),
        ("rule:hbo-iii-he-noun|apparent-plural", "closed-first"),
        ("rule:hbo-construct|hataf", "closed-first"),
        ("rule:hbo-conjunction|yod", "closed-first"),
        (
            "spell:hbo-Hebr/tiberian|find=\u05bb;after=[\u05d0-\u05ea][\u05bc\u05c1\u05c2]*",
            "closed-first",
        ),
    }
    for kind, atoms in r.atoms.items():
        for atom in atoms:
            for track in r.tracks:
                short = r.status(kind, atom, track) in SHORT
                assert short == ((atom, track) in paired), (atom, track)


def test_a_quirk_another_word_takes_is_short_as_any_atom() -> None:
    """An entry's `quirks` hold only while every host of the atom states it (two words may share
    one, 2026-12-25): with another, it is a rule, asked and counted as one."""
    from nabu.atoms import Hosts, Report

    atom = "reading:zz|x=y"
    h = Hosts()
    h.written["lexeme:a"].add("s.1")

    def of(quirks: dict[str, set[str]]) -> Report:
        return Report("zz", [MAIN], {"reading": {atom: {MAIN: h}}}, {}, [], [], quirks=quirks)

    assert of({}).status("reading", atom, MAIN) == "one-word"
    assert of({atom: {"lexeme:a"}}).status("reading", atom, MAIN) == "quirk"
    assert of({atom: {"lexeme:b"}}).status("reading", atom, MAIN) == "one-word"
    h.askable.add("lexeme:b")
    h.askable.add("lexeme:c")
    assert of({atom: {"lexeme:a"}}).status("reading", atom, MAIN) == "sentences"
    assert of({atom: {"lexeme:a", "lexeme:b"}}).status("reading", atom, MAIN) == "sentences"
    assert of({atom: {"lexeme:a", "lexeme:b", "lexeme:c"}}).status("reading", atom, MAIN) == "quirk"


def test_a_silent_ending_on_words_never_without_it_is_no_gate_target() -> None:
    """2026-12-25 (#242): an ending that writes nothing, on words that never stand without it,
    shows a learner nothing and leaves nothing to choose: no gate. Where words have a form
    without it, it is asked of them; and an ending that is heard is asked of any word."""
    from nabu.atoms import Hosts, Report
    from nabu.gates import measure
    from nabu.schema.models import BundleLexicon

    atom = "lexeme:pl|after.class=only"
    h = Hosts()
    h.written["lexeme:a"].add("s.1")
    h.askable |= {"lexeme:a", "lexeme:b", "lexeme:c"}
    lexicon = BundleLexicon.model_validate({"language": "zz", "lexemes": [], "rules": []})

    def of(silent: set[str], always: set[str]) -> tuple[list[str], list[str]]:
        r = Report(
            "zz",
            [MAIN],
            {"allomorph": {atom: {MAIN: h}}},
            {},
            [],
            [],
            {MAIN: {"lexeme:pl"}},
            bound={"lexeme:pl"},
            silent=silent,
            always={x: {"lexeme:pl"} for x in always},
        )
        (t,) = measure(r, lexicon, None).tracks
        return [x.atom for x in t.rules], t.own

    every = {"lexeme:a", "lexeme:b", "lexeme:c"}
    assert of({atom}, every) == ([], [])
    assert of({atom}, every - {"lexeme:c"}) == ([], [atom])
    assert of({atom}, {"lexeme:a"}) == ([atom], [])
    assert of(set(), every) == ([atom], [])


def test_an_atom_no_lesson_writes_is_no_gate_target() -> None:
    """#359: an allomorph or rule branch the track's lessons and stories write on no word (grc's
    neuter nom/acc cells) is the rules' debt, never a gate's: the builder places a gate only where
    its track has written every atom it takes, so `gate.missing` could never go silent for it."""
    from nabu.atoms import Hosts, Report
    from nabu.gates import measure
    from nabu.schema.models import BundleLexicon

    dat, nom = "lexeme:dat|else", "lexeme:nom|else"
    written, unwritten = Hosts(), Hosts()
    written.written["lexeme:kniha"].add("s.1")
    written.askable |= {"lexeme:kniha", "lexeme:skola"}
    unwritten.askable |= {"lexeme:kniha", "lexeme:skola"}
    r = Report(
        "zz",
        [MAIN],
        {"allomorph": {dat: {MAIN: written}, nom: {MAIN: unwritten}}},
        {},
        [],
        [],
        {MAIN: {"lexeme:dat", "lexeme:nom"}},
        bound={"lexeme:dat", "lexeme:nom"},
    )
    lexicon = BundleLexicon.model_construct(lexemes=[])
    [t] = measure(r, lexicon, None).tracks
    assert [x.atom for x in t.rules] == [dat]
    # A story writing it is enough: the track has met it.
    unwritten.stories["lexeme:kniha"].add("st.1")
    [t] = measure(r, lexicon, None).tracks
    assert [x.atom for x in t.rules] == [dat, nom]


def test_a_cell_of_two_cases_at_once_is_a_neuters_alone(core_cli: CoreCli) -> None:
    """A neuter's one form for nominative and accusative (`Case=Acc,Nom`) is no form of a
    masculine: grc's pater takes no accent rule there, so of meter, thygater and pater the first
    two alone move their accent (meter's is the gates')."""
    _diags, compiled = compiled_course(core_cli, "grc")
    assert compiled is not None and compiled.atoms is not None
    e_grade = "rule:grc-accent|e-grade"
    assert compiled.atoms.hosts_of("rule", e_grade) == {"lexeme:meter", "lexeme:thygater"}


def test_a_reading_nobody_types_states_no_atom(core_cli: CoreCli) -> None:
    """The owner, 2026-12-31 (#787): the rules of an orthography that is shown and never typed are
    neither atoms nor gate targets. fa's transcription is one; chg's Schluessel is typed."""
    assert {"fa-Latn/transcription", "mr-Latn/transcription"} <= shown_only()
    assert "chg-Latn/schluessel" not in shown_only()
    _diags, compiled = compiled_course(core_cli, "fa")
    assert compiled is not None and compiled.tokens is not None
    r = report("fa", compiled.tokens, compiled.units, compiled.lexicon, core_cli)
    assert [a for a in r.atoms["spell"] if a.startswith("spell:fa-Latn/transcription")] == []
