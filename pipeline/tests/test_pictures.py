"""One meaning per picture (courses/images/README.md): the sense rule, and the shared folder."""

from __future__ import annotations

from nabu.compiler.pictures import Pictured, folder_users, meaning, one_meaning, sense, senses


def _p(language: str, gloss: str, concept: str | None = None) -> Pictured:
    return Pictured(language=language, id=f"lexeme:{gloss}", concept=concept, gloss={"en": gloss})


def test_a_qualifier_says_how_a_word_is_said() -> None:
    assert sense("sun (Persian)") == "sun"
    assert sense("(university) student") == "student"
    assert sense("name (honouring)") == "name"


def test_senses_split_on_semicolons_and_commas() -> None:
    assert senses("house, home (honouring)") == {"house, home", "house", "home"}
    assert senses("day; sun") == {"day", "sun"}


def test_in_a_course_one_gloss_is_a_sense_of_the_other() -> None:
    assert one_meaning(_p("chg", "day; sun"), _p("chg", "sun (Persian)"), ["en"])
    assert one_meaning(_p("jv", "house, home"), _p("jv", "house"), ["en"])
    assert not one_meaning(_p("jv", "sun"), _p("jv", "day"), ["en"])
    assert one_meaning(_p("jv", "hot", "concept:hot"), _p("jv", "warm", "concept:hot"), ["en"])


def test_across_courses_every_user_has_the_meaning() -> None:
    sun = [_p("bar", "sun"), _p("chg", "day; sun"), _p("tok", "sun; light; shine, bright")]
    assert meaning(sun, ["en"]) == "sun"
    assert meaning([*sun, _p("grc", "day")], ["en"]) is None
    moon = [_p("chg", "month; moon"), _p("tok", "moon, star; light in the night sky")]
    assert meaning(moon, ["en"]) == "moon"


def test_every_picture_of_the_folder_has_one_meaning() -> None:
    # What `image.meanings-across` warns of, over every lexicon (courses/images/README.md).
    users = folder_users()
    assert users
    unmeant = {
        path.name: [f"{u.language} {u.id} ({u.gloss.get('en')})" for u in us]
        for path, us in users.items()
        if meaning(us, ["en"]) is None
    }
    assert unmeant == {}
