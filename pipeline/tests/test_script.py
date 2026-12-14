"""Script tracks read letters and marks as the orthography's profile does (ADR 0124): no script's
letters, marks or final forms are written into the track's compiler."""

from __future__ import annotations

from nabu.compiler import load_profiles
from nabu.compiler.script import Reader, Spelled, grapheme

from .conftest import CoreCli

PROFILES = load_profiles()
ACUTE, BREVE = "́", "̆"
# Biblical Hebrew: dagesh, segol, shewa; מֶלֶךְ "king" (its kaf final), בַּיִת "house".
DAGESH, SEGOL, SHEWA = "ּ", "ֶ", "ְ"
MELEKH = f"מ{SEGOL}ל{SEGOL}ך{SHEWA}"
BAYIT = "בַּיִת"


def reader(cli: CoreCli, orth: str) -> Reader:
    return Reader.of(cli, orth, PROFILES[orth])


def test_greek_letters_are_folded_as_grading_folds_them(core_cli: CoreCli) -> None:
    """Σ and the final ς are σ (the profile's case fold); the accent is a mark of its set."""
    read = reader(core_cli, "grc-Grek/polytonic")
    spelled = read("Σωκράτης")
    assert spelled.letters == ("σ", "ω", "κ", "ρ", "α", "τ", "η", "σ")
    assert spelled.marks == {ACUTE}
    sigma = grapheme("grapheme:σ", ["σ", "ς", "Σ"], read)
    assert sigma is not None and sigma.spellings == {("σ",)}


def test_a_mark_its_profile_does_not_list_stays_part_of_the_letter(core_cli: CoreCli) -> None:
    """Cyrillic й and ў keep their breve (no Cyrillic profile counts it a mark); Spanish ñ keeps
    its tilde, while the acute of está is a mark of es-Latn/standard's set."""
    assert reader(core_cli, "uz-Cyrl/standard")("йўл").letters == ("й", "ў", "л")
    assert BREVE not in reader(core_cli, "uz-Cyrl/standard").marks
    spanish = reader(core_cli, "es-Latn/standard")
    assert spanish("niño").letters == ("n", "i", "ñ", "o")
    assert spanish("está") == Spelled(("e", "s", "t", "a"), frozenset({ACUTE}))


def test_a_profile_s_multigraphs_are_single_letters(core_cli: CoreCli) -> None:
    """Uzbek sh is one letter: a word with sh has no s (the profile's `letters`)."""
    read = reader(core_cli, "uz-Latn/standard")
    shahar = read("Shahar")
    assert shahar.letters == ("sh", "a", "h", "a", "r")
    sh, s = grapheme("grapheme:sh", ["sh", "Sh"], read), grapheme("grapheme:s", ["s", "S"], read)
    assert sh is not None and sh.occurs(shahar)
    assert s is not None and not s.occurs(shahar)


def test_a_letter_carrying_marks_of_the_set_is_the_mark(core_cli: CoreCli) -> None:
    """Hebrew's dagesh is a mark of hbo-Hebr/tiberian's set: a letter (grapheme) written בּ is the
    dagesh, in every word with one; its letter is ב."""
    read = reader(core_cli, "hbo-Hebr/tiberian")
    dagesh = grapheme("grapheme:dagesh", [f"ב{DAGESH}", f"כ{DAGESH}"], read)
    assert dagesh is not None and dagesh.marks == {DAGESH} and not dagesh.spellings
    assert dagesh.occurs(read(BAYIT)) and not dagesh.occurs(read(MELEKH))
    assert read(BAYIT).letters == ("ב", "י", "ת")


def test_a_final_form_listed_with_its_letter_spells_it(core_cli: CoreCli) -> None:
    """No fold makes Hebrew's final kaf ך a kaf: listed among the letter's forms, it spells it."""
    read = reader(core_cli, "hbo-Hebr/tiberian")
    king = read(MELEKH)
    assert king.letters == ("מ", "ל", "ך")
    assert king.marks == {SEGOL, SHEWA}
    kaf = grapheme("grapheme:kaf", ["כ", "ך"], read)
    assert kaf is not None and kaf.occurs(king)
    only_kaf = grapheme("grapheme:kaf", ["כ"], read)
    assert only_kaf is not None and not only_kaf.occurs(king)


def test_a_form_with_no_letter_is_no_grapheme(core_cli: CoreCli) -> None:
    """The rough breathing written as its spacing sign stands on no letter (script.no-letter)."""
    assert grapheme("grapheme:rough", ["῾"], reader(core_cli, "grc-Grek/polytonic")) is None


def test_an_abugida_s_vowel_signs_are_its_track_s_marks(core_cli: CoreCli) -> None:
    """Marathi's vowel signs and virama are marks to its track alone (`scriptTrack.marks`): कि is
    the sign ि, found in every word with one; a conjunct is its letters (त्र is त and र), and the
    eyelash ra keeps its nukta. Grading never takes a vowel sign for a mark (no `match.marks`)."""
    read = reader(core_cli, "mr-Deva/standard")
    sign_i, virama = "ि", "्"
    match = PROFILES["mr-Deva/standard"].match
    assert match is None or match.marks is None
    mitra = read("मित्र")
    assert mitra.letters == ("म", "त", "र")
    assert mitra.marks == {sign_i, virama}
    i = grapheme("grapheme:sign-i", ["कि"], read)
    assert i is not None and i.marks == {sign_i} and i.occurs(mitra)
    ta = grapheme("grapheme:ta", ["त"], read)
    assert ta is not None and ta.occurs(mitra)
    assert read("दुसऱ्या").letters == ("द", "स", "ऱ", "य")


def test_a_letter_after_a_subjoining_mark_is_a_letter_of_its_own(core_cli: CoreCli) -> None:
    """Javanese's pasangan (`scriptTrack.subjoins`, ADR 0174 amendment): a letter after a pangkon
    inside a word is written under the one before it, in a shape of its own, so the track reads it
    as a letter of its own (꧀ꦧ in ꦲꦩ꧀ꦧꦺꦴꦠꦼꦤ꧀ mboten), never as ꦧ, and that pangkon as no mark of
    the word: a pangkon is one where it shows (the word's end). A grapheme shown on ꦏ (ꦏ꧀ꦧ) is the
    pasangan alone, as ꦏꦸ is the suku alone."""
    read = reader(core_cli, "jv-Java/simplified")
    pangkon, taling, tarung, pepet = "\ua9c0", "\ua9ba", "\ua9b4", "\ua9bc"
    mboten = read("ꦲꦩ꧀ꦧꦺꦴꦠꦼꦤ꧀")
    assert mboten.letters == ("ꦲ", "ꦩ", f"{pangkon}ꦧ", "ꦠ", "ꦤ")
    assert mboten.marks == {taling, tarung, pepet, pangkon}
    ngombe = read("ꦔꦺꦴꦩ꧀ꦧꦺ")
    assert ngombe.letters == ("ꦔ", "ꦩ", f"{pangkon}ꦧ")
    assert ngombe.marks == {taling, tarung}
    ba_under = grapheme("grapheme:pasangan-ba", ["ꦏ꧀ꦧ"], read)
    assert ba_under is not None and ba_under.spellings == {(f"{pangkon}ꦧ",)} and not ba_under.marks
    assert ba_under.occurs(mboten) and ba_under.occurs(ngombe)
    ba = grapheme("grapheme:ba", ["ꦧ"], read)
    assert ba is not None and not ba.occurs(mboten) and ba.occurs(read("ꦧꦥꦏ꧀"))
    pangkon_sign = grapheme("grapheme:pangkon", ["ꦏ꧀"], read)
    assert pangkon_sign is not None and pangkon_sign.marks == {pangkon}
    assert pangkon_sign.occurs(mboten) and not pangkon_sign.occurs(ngombe)
    # A Devanagari conjunct stays its letters: mr's track names no subjoining mark.
    assert reader(core_cli, "mr-Deva/standard")("मित्र").letters == ("म", "त", "र")


def test_a_sign_in_two_parts_is_not_its_first_part(core_cli: CoreCli) -> None:
    """A mark is found on a letter that carries all of it, and a taught mark of more marks takes
    them there: Javanese's taling (ꦺ) is é or è, the taling with the tarung (ꦴ) after the letter is
    o, so ꦮꦺꦴꦁ wong has the taling tarung and no taling, ꦠꦺꦃ tèh the taling and no taling tarung,
    and ꦏꦺꦏꦺꦴ both, one on each letter."""
    read = reader(core_cli, "jv-Java/simplified")
    taling = grapheme("grapheme:taling", ["ꦏꦺ"], read)
    tarung = grapheme("grapheme:taling-tarung", ["ꦏꦺꦴ"], read)
    assert taling is not None and tarung is not None and taling.marks < tarung.marks
    taught = [taling, tarung]
    wong, teh, both = read("ꦮꦺꦴꦁ"), read("ꦠꦺꦃ"), read("ꦏꦺꦏꦺꦴ")
    assert tarung.occurs(wong, taught) and not taling.occurs(wong, taught)
    assert taling.occurs(teh, taught) and not tarung.occurs(teh, taught)
    assert taling.occurs(both, taught) and tarung.occurs(both, taught)
    # Taught alone, the taling is found wherever a letter carries it.
    assert taling.occurs(wong)
