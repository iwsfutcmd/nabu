"""The rules of phrases a course teaches, and what its gates lack to ask them (nabu.phrases)."""

from __future__ import annotations

from nabu.heads import find, place
from nabu.phrases import Counts, Use, count, uses, value_of

from .conftest import CoreCli, compiled_course


def _counts(*fresh: tuple[str, str, str | None, str | None]) -> Counts:
    """An atom the lessons write in two values, with these new pairs in the gates."""
    made = [
        Use("phrase:amod|Gender", f"g.{i}", 2, 1, (shows, decides), value, noun)
        for i, (shows, decides, value, noun) in enumerate(fresh)
    ]
    return Counts(values={"Fem", "Masc"}, fresh=made)


def test_two_new_pairs_of_two_values_one_not_showing_its_own() -> None:
    house = ("blanco", "casa", "Fem", "shows")
    dog = ("blanco", "perro", "Masc", "shows")
    hand = ("blanco", "mano", "Fem", "misleads")
    night = ("negro", "noche", "Fem", "hides")
    assert _counts().lack() == "pairs"
    # One pair twice is one instance.
    assert _counts(house, house).lack() == "pairs"
    assert _counts(house, night).lack() == "values"
    # casa blanca, perro blanco: rhymed, not agreed with.
    assert _counts(house, dog).lack() == "noun"
    assert _counts(dog, hand).lack() == "ok"
    # The noun that hides must be one of the two that differ.
    assert _counts(house, night, ("negro", "gato", "Masc", "shows")).lack() == "ok"


def test_a_side_has_no_value_and_a_person_no_noun_to_hide_it() -> None:
    a, b = ("kloa", "Hund", None, None), ("kloa", "Haus", None, None)
    side = Counts(fresh=_counts(a, b).fresh)
    assert side.lack() == "ok"
    assert _counts(("komm", "i", "1", None), ("komm", "du", "2", None)).lack() == "ok"
    # What the lessons write in one value alone is an ending there, no rule.
    assert Counts(values={"3"}, fresh=side.fresh).lack() == "one-value"


def test_spanish_rules_are_counted_by_track(core_cli: CoreCli) -> None:
    _diags, compiled = compiled_course(core_cli, "es")
    assert compiled is not None and compiled.tokens is not None
    tokens = compiled.tokens
    forms = place(tokens, find(tokens, compiled.orthographies[0], core_cli), core_cli)
    # la mano: the article shows what the noun does not.
    hand = [u for u in uses(tokens, forms, core_cli) if u.pair == ("lexeme:el", "lexeme:mano")]
    assert {(u.atom, u.value, u.noun) for u in hand} >= {("phrase:det|Gender", "Fem", "misleads")}
    counted = count("es", tokens, compiled.units, forms, core_cli)
    assert counted.tracks == ["main", "closed-first"]
    for by in counted.atoms.values():
        for c in by.values():
            assert c.lessons
            # What a gate shows is new: no lesson or story of its track writes the pair.
            assert not {u.pair for u in c.fresh} & (set(c.lessons) | set(c.stories))
    assert counted.atoms["phrase:nsubj|Person"]["main"].lack() == "ok"


def test_each_sentence_says_where_it_uses_a_rule(core_cli: CoreCli) -> None:
    _diags, compiled = compiled_course(core_cli, "es")
    assert compiled is not None
    orth = compiled.orthographies[0]
    lessons = {s.id: s.forms[orth] for u in compiled.units for s in u.sentences}
    form = lessons["s.u04.10"]  # Me gustan los frijoles negros.
    said = {
        (p.atom, form.text.tokens[p.shows].surface, form.text.tokens[p.decides].surface): p
        for p in form.phrases or []
    }
    gender = said[("phrase:amod|Gender", "negros", "frijoles")]
    assert (gender.feature, gender.value, gender.noun) == ("Gender", "Masc", "hides")
    assert said[("phrase:nsubj|Number", "gustan", "frijoles")].value == "Plur"
    # A composed sentence's are read off its own words: the values its new word asks for.
    moved = [
        (p.value, q.value)
        for u in compiled.units
        for c in u.composed or []
        for p in lessons[c.from_].phrases or []
        for q in c.forms[orth].phrases or []
        if (p.atom, p.shows, p.decides) == (q.atom, q.shows, q.decides) and p.value != q.value
    ]
    assert {("1", "3"), ("Masc", "Fem"), ("Fem", "Masc"), ("Sing", "Plur")} <= set(moved)


def test_a_gate_tests_a_rule_on_two_words_new_together(core_cli: CoreCli) -> None:
    _diags, compiled = compiled_course(core_cli, "es")
    assert compiled is not None and compiled.tokens is not None
    tokens = compiled.tokens
    forms = place(tokens, find(tokens, compiled.orthographies[0], core_cli), core_cli)
    counted = count("es", tokens, compiled.units, forms, core_cli)
    asked: set[tuple[str, str]] = set()
    for u in compiled.units:
        track = str(u.track) if u.track else "main"
        for s in u.gates or []:
            mine = [t for t in s.tests or [] if t.kind == "phrase"]
            assert not mine or s.production
            # A rule once a sentence, after what else it tests.
            assert (s.tests or [])[-len(mine) :] == mine or not mine
            assert len({t.target for t in mine}) == len(mine)
            for t in mine:
                counts = counted.atoms[t.target][track]
                assert (str(t.host), str(t.with_)) in {f.pair for f in counts.fresh}
                asked.add((track, t.target))
    # Every rule with a new pair in a sentence asked in production has a gate.
    made = {str(s.id) for u in compiled.units for s in u.gates or [] if s.production}
    for atom, by in counted.atoms.items():
        for track, c in by.items():
            if c.lack() != "one-value" and any(f.item in made for f in c.fresh):
                assert (track, atom) in asked


def test_a_choice_between_two_cases_differs_by_meaning() -> None:
    """sk na takes the locative for where, pod the instrumental: one value, not two."""
    chooses = {"atom": "phrase:case|motion", "by": "chooses", "feature": "Case"}
    where = [{**chooses, "value": v, "meaning": "location"} for v in ("Loc", "Ins")]
    assert {value_of(a) for a in where} == {"location"}
    assert value_of({**chooses, "value": "Acc", "meaning": "goal"}) == "goal"
