"""Each lexeme's lexical form against what the course writes (docs/rules-design.md, stage 1).

A lexeme's `form` (languages/<lang>/lexemes.yaml) is spelled by each orthography's `spell` statement
(its profile's, and its vocalization layer's: the marked text the voices read), with the language's
notation (language.yaml). The spelling, or one of the statement's free alternatives, must be what
the lexicon spells the lexeme first in that orthography; the marked text must be the course's
vocalization of that spelling. An allomorph with a form is checked against its own first spelling.
A verb's form is its radicals (a `RadicalForm`): it is checked through its citation cell (its own
`citation`, else its category's in language.yaml: apc's he-past), realised by the rules first
(core-cli `realise`, forms that pin spellings only passed over), so a lemma is what the rules give.
So is a string form of a category the language declares `stemmed` (bar's verbs: the stem red, whose
lemma is the infinitive redn).

@nabu/core spells and compares (core-cli `spell`, one batch for the course): never here. The
compiler reports each mismatch as the warning `form.projection`; `nabu forms` lists every lexeme.
"""

from __future__ import annotations

import json
import unicodedata
from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass, field, replace
from pathlib import Path
from typing import Any, cast

from nabu import yamlio
from nabu.corecli import CoreCli
from nabu.formkey import form_key
from nabu.lexicon import Language
from nabu.paths import COURSES, LANGUAGES
from nabu.schema import OrthographyProfile
from nabu.schema.models import Lexeme, LexemeForm, RadicalForm

#: The suffix naming a vocalization layer's spelling: `apc-Arab/standard#vocalized`.
LAYER = "#"


@dataclass(frozen=True)
class Check:
    """One spelling of a form: where (an orthography, or an orthography's layer), what the statement
    writes, what the course has there (None where it has nothing to compare with), and whether
    that is the spelling, an alternative or neither."""

    where: str
    spelling: str
    expected: str | None
    found: str | None
    #: The allomorph's index, for an allomorph's form.
    allomorph: int | None = None

    @property
    def mismatch(self) -> bool:
        return self.expected is not None and self.found is None


@dataclass(frozen=True)
class Entry:
    """A lexeme: its form as stored (a string, or a verb's radicals), and its checks."""

    lexeme: str
    kind: str  # string, stem (a string of a `stemmed` category), radical, other, none
    form: str | None
    checks: list[Check] = field(default_factory=lambda: [])


@dataclass(frozen=True)
class Report:
    entries: list[Entry]
    #: What could not be checked at all (no notation, a statement that does not compile).
    problems: list[str] = field(default_factory=lambda: [])

    def counts(self) -> dict[str, int]:
        kinds = [e.kind for e in self.entries]
        checked = [c for e in self.entries for c in e.checks if c.expected is not None]
        allomorphs = {
            (e.lexeme, c.allomorph)
            for e in self.entries
            for c in e.checks
            if c.allomorph is not None
        }
        return {
            "stored": len(kinds) - kinds.count("none"),
            "string": kinds.count("string") + kinds.count("stem"),
            "allomorphs": len(allomorphs),
            "checked": len(checked),
            "radical": kinds.count("radical"),
            "skipped, another kind": kinds.count("other"),
            "mismatched": sum(1 for c in checked if c.found is None),
            "lexemes mismatched": sum(1 for e in self.entries if any(c.mismatch for c in e.checks)),
            "no form": kinds.count("none"),
        }


def derive_spellings(
    lang: Language,
    orthographies: Iterable[str],
    profiles: Mapping[str, OrthographyProfile],
    cli: CoreCli,
    pointed: Iterable[str] = (),
) -> None:
    """Each lexeme's lemma as its form spells it in each orthography whose profile states `spell`
    (in one in `pointed`, which writes its marks in its own text, as its vocalization layer spells
    it: hbo's points)
    (the owner, 2026-12-09: an entry stores nothing the rules derive): kept in `lang.derived`, and
    written into the entries, as `compose` writes a composite's fields, where an entry stores no
    spelling in that orthography (an empty list is stored: it is never written alone there). A
    stored spelling stands: one equal to the derived one is `lexicon.redundant`, one that differs
    `form.projection`. Its allomorphs keep their own."""
    marked = set(pointed)
    report = check(lang, orthographies, profiles, {}, cli, list(marked), layers=bool(marked))
    derived: dict[str, dict[str, str]] = {}
    for entry in report.entries:
        for c in entry.checks:
            orth, _, layer = c.where.partition(LAYER)
            if c.allomorph is None and c.spelling and bool(layer) == (orth in marked):
                derived.setdefault(entry.lexeme, {})[orth] = c.spelling
    lang.derived = derived
    lexemes = list(lang.lexicon.lexemes)
    changed = False
    for i, entry in enumerate(lexemes):
        own = derived.get(str(entry.id))
        if not own:
            continue
        data = entry.model_dump(mode="json", by_alias=True, exclude_none=True)
        stored: dict[str, list[str]] = data.get("spelled") or {}
        # An orthography it stores nothing in, not one it never writes it alone in (`[]`).
        added = {o: [x] for o, x in own.items() if o not in stored}
        if added:
            lang.filled.update((str(entry.id), o) for o in added)
            lexemes[i] = Lexeme.model_validate({**data, "spelled": {**stored, **added}})
            changed = True
    if changed:
        lang.lexicon = lang.lexicon.model_copy(update={"lexemes": lexemes})


def courses_beside(folder: Path) -> Path:
    """Where the courses that draw on a lexicon are: the repo's courses/, or, of a copy of the
    lexicon (a test's), the courses/ beside its lexicons/."""
    return COURSES if folder.parent == LANGUAGES else folder.parent.parent / "courses"


def pointed_in(folder: Path, profiles: Mapping[str, OrthographyProfile]) -> list[str]:
    """The orthographies a lexicon's courses write with their marks in their own text (the
    compiler's `_pointed`: a vocalization layer that states `spell`, and no course of the lexicon
    names a vocalization)."""
    vocalized = False
    for course in courses_beside(folder).glob("*/course.yaml"):
        source = cast(dict[str, Any], yamlio.load(course.read_text(encoding="utf-8")) or {})
        if source.get("lexicon") == folder.name and source.get("vocalization"):
            vocalized = True
    if vocalized:
        return []
    return sorted(
        o
        for o, p in profiles.items()
        if any(a.kind == "vocalization" and a.spell is not None for a in p.annotations or [])
    )


def _vocalized(words: Mapping[str, str], marks: Any, spelling: str) -> str | None:
    """The course's marked text for a spelling: its own entry, else the entry of the same letters
    (a spelling written with a shadda, an entry without)."""
    if spelling in words:
        return words[spelling]
    bare = marks.sub("", spelling)
    for key, marked in words.items():
        if marks.sub("", key) == bare:
            return marked
    return None


def check(
    lang: Language,
    orthographies: Iterable[str],
    profiles: Mapping[str, OrthographyProfile],
    vocalization: Mapping[str, tuple[Mapping[str, str], Any]]
    | Mapping[str, tuple[Mapping[str, str], Any, Mapping[str, str]]],
    cli: CoreCli,
    pointed: Iterable[str] = (),
    layers: bool = True,
) -> Report:
    """Every lexeme of the lexicon with its form spelled in each of the course's orthographies whose
    profile states `spell` (and in each layer that states one, against `vocalization`: per
    orthography its words, the marks pattern they are compared without and, optionally, its
    entries by lexeme for a first spelling). An orthography in `pointed` writes its marks in its
    own text (hbo's points): a layer's spelling of a lemma is checked against its first spelling.
    Without `layers`, only the orthographies' own spellings."""
    marked_in_text = set(pointed)
    notation = lang.declared.notation
    spelling: list[tuple[str, str | None]] = []  # (orthography, layer)
    for orth in orthographies:
        profile = profiles.get(orth)
        if profile is None:
            continue
        if profile.spell is not None:
            spelling.append((orth, None))
        for layer in profile.annotations or [] if layers else []:
            if layer.spell is not None:
                spelling.append((orth, layer.id))
    entries: list[Entry] = []
    problems: list[str] = []
    # (entry index, where, allomorph, expected, request)
    asks: list[tuple[int, str, int | None, str | None, dict[str, Any]]] = []
    dumped = (
        notation.model_dump(mode="json", by_alias=True, exclude_none=True) if notation else None
    )
    citations = lang.declared.citation or {}
    stemmed = {str(c) for c in lang.declared.stemmed or []}
    # A radical form's lemma, or a stem's: (entry index, its spellings), realised in its citation
    # cell below.
    cited: list[tuple[int, Mapping[str, list[str]], dict[str, Any]]] = []
    targets_of: dict[int, list[tuple[int | None, str, Mapping[str, list[str]]]]] = {}
    for lexeme in lang.lexicon.lexemes:
        ident = str(lexeme.id)
        form = lexeme.form
        allomorphs = [(i, a) for i, a in enumerate(lexeme.allomorphs or []) if a.form]
        if form is None and not allomorphs:
            entries.append(Entry(ident, "none", None))
            continue
        if form is not None and not isinstance(form, str):
            kind = "radical" if isinstance(form, RadicalForm) else "other"
            entries.append(Entry(ident, kind, None))
            cell = lexeme.citation or (
                citations.get(lexeme.pos) if lexeme.pos is not None else None
            )
            if kind == "radical" and cell is not None and dumped is not None:
                spelled = {str(k): v for k, v in (lexeme.spelled or {}).items()}
                request = {
                    "op": "realise",
                    **language_args(lang),
                    "lexeme": ident,
                    "cell": {str(k): str(v) for k, v in dict(cell).items()},
                    "spellings": False,
                }
                cited.append((len(entries) - 1, spelled, request))
            continue
        cell = lexeme.citation or (citations.get(lexeme.pos) if lexeme.pos is not None else None)
        # A lexeme that never inflects (`requires: []`: mr पाहिजे) has no stem: its form is its word.
        # A lexeme cited in a cell of its own (`citation`: hbo רָעָה, a feminine whose form is רַע) is
        # checked as a stem is, through that cell.
        stem = (
            form is not None
            and (str(lexeme.pos) in stemmed or lexeme.citation is not None)
            and cell is not None
            and lexeme.requires != []
        )
        kind = "stem" if stem else "string" if form is not None else "none"
        entries.append(Entry(ident, kind, form))
        if dumped is None:
            problems.append(f"{ident}: a form, and {lang.code} declares no notation")
            continue
        targets: list[tuple[int | None, str, Mapping[str, list[str]]]] = []
        spelled = {str(k): v for k, v in (lexeme.spelled or {}).items()}
        if stem and cell is not None:
            # A stem: its lemma is its citation cell as the rules give it (a target below).
            request = {
                "op": "realise",
                **language_args(lang),
                "lexeme": ident,
                "cell": {str(k): str(v) for k, v in dict(cell).items()},
                "spellings": False,
            }
            cited.append((len(entries) - 1, spelled, request))
        elif form is not None:
            targets.append((None, form, spelled))
        for i, a in allomorphs:
            targets.append((i, str(a.form), {str(k): v for k, v in (a.spelled or {}).items()}))
        targets_of[len(entries) - 1] = targets
    if cited:
        realised = cli.batch([c[2] for c in cited])
        for (index, spelled, request), result in zip(cited, realised, strict=True):
            if not result["ok"]:
                problems.append(
                    f"{entries[index].lexeme}: its citation cell {request['cell']} does not "
                    f"realise: {json.dumps(result['error'], ensure_ascii=False)}"
                )
                continue
            text = str(result["value"]["form"])
            if entries[index].kind == "radical":
                entries[index] = Entry(entries[index].lexeme, "radical", text)
                targets_of[index] = [(None, text, spelled)]
            else:
                # A stem: its lemma first, then its allomorphs' forms as they are.
                targets_of[index] = [(None, text, spelled), *targets_of.get(index, [])]
    for index in sorted(targets_of):
        for allomorph, text, spelled in targets_of[index]:
            for orth, layer in spelling:
                first = (spelled.get(orth) or [None])[0]
                expected: str | None = first
                where = orth
                if layer is not None and orth in marked_in_text:
                    where = f"{orth}{LAYER}{layer}"
                    # The lemma as written is its marked text; an allomorph is a piece of a word,
                    # checked where tokens write it.
                    expected = first if allomorph is None else None
                elif layer is not None:
                    where = f"{orth}{LAYER}{layer}"
                    found = vocalization.get(orth)
                    # An allomorph is a piece of a word: the vocalization marks words, never it (its
                    # marks are checked where tokens write it).
                    expected = (
                        _vocalized(found[0], found[1], first)
                        if found and first and allomorph is None
                        else None
                    )
                    by_lexeme: Mapping[str, str] = found[2] if found and len(found) > 2 else {}
                    if allomorph is None and entries[index].lexeme in by_lexeme:
                        expected = by_lexeme[entries[index].lexeme]
                request: dict[str, Any] = {
                    "op": "spell",
                    "profile": orth,
                    "notation": dumped,
                    "form": text,
                }
                if layer is not None:
                    request["layer"] = layer
                if expected is not None:
                    request["expected"] = expected
                asks.append((index, where, allomorph, expected, request))
    if asks:
        results = cli.batch([a[4] for a in asks])
        for (index, where, allomorph, expected, _), result in zip(asks, results, strict=True):
            entries[index].checks.append(
                Check(where, str(result["spelling"]), expected, result.get("expected"), allomorph)
            )
        _at_the_end(lang, entries, asks, cli)
    return Report(entries, problems)


def _at_the_end(
    lang: Language,
    entries: Sequence[Entry],
    asks: Sequence[tuple[int, str, int | None, str | None, dict[str, Any]]],
    cli: CoreCli,
) -> None:
    """An ending spelled alone may miss what a word's end writes (hbo's final letters: ך, whose form
    is כ): each that differs from its stored spelling is spelled again as the end of a word, the
    first free word of the lexicon, and is what that word gains by it."""
    from nabu.compiler.text import graphemes

    at_end = {
        str(x.id) for x in lang.lexicon.lexemes if x.on is not None and str(x.on.at) == "after"
    }
    word = next(
        (x.form for x in lang.lexicon.lexemes if x.on is None and isinstance(x.form, str)), None
    )
    if word is None:
        return
    places: dict[tuple[int, str, int | None], int] = {}
    for index, entry in enumerate(entries):
        for k, c in enumerate(entry.checks):
            if c.mismatch and c.allomorph is not None and entry.lexeme in at_end:
                places[(index, c.where, c.allomorph)] = k
    again = [a for a in asks if (a[0], a[1], a[2]) in places]
    if not again:
        return
    requests = [
        {**request, "form": form}
        for _, _, _, _, request in again
        for form in (word, f"{word}+{request['form']}")
    ]
    spelled = [str(r["spelling"]) for r in cli.batch(requests)]
    for i, (index, where, allomorph, expected, _) in enumerate(again):
        # The word's own last letter may change too, the ending now after it: what is alike goes.
        alone, whole = spelled[2 * i], spelled[2 * i + 1]
        if (
            expected is not None
            and whole.endswith(expected)
            and (len(graphemes(whole)) - len(graphemes(alone)) == len(graphemes(expected)))
        ):
            entries[index].checks[places[(index, where, allomorph)]] = Check(
                where, expected, expected, "spelling", allomorph
            )


def format_report(report: Report) -> list[str]:
    """Every lexeme with its form and what each orthography spells from it; mismatches marked;
    the counts last."""
    lines: list[str] = []
    for e in report.entries:
        if e.kind == "none":
            lines.append(f"{e.lexeme}: no form")
            continue
        if e.kind == "other" or (e.kind == "radical" and e.form is None):
            lines.append(f"{e.lexeme}: {e.kind} form (not checked: no citation cell realised)")
            continue
        cited = (
            " (radicals, in its citation cell)"
            if e.kind == "radical"
            else " (a stem: its lemma, then its allomorphs)"
            if e.kind == "stem"
            else ""
        )
        lines.append(f"{e.lexeme}: {escaped(e.form or '')}{cited}")
        for c in e.checks:
            of = "" if c.allomorph is None else f" (allomorph {c.allomorph})"
            if c.expected is None:
                verdict = "nothing to compare"
            elif c.found is None:
                verdict = f"MISMATCH: the course has {c.expected}"
            else:
                verdict = (
                    "the course's" if c.found == "spelling" else "an alternative is the course's"
                )
            lines.append(f"  {c.where}{of}: {c.spelling} ({verdict})")
    lines.extend(report.problems)
    counts = report.counts()
    lines.append(", ".join(f"{n} {what}" for what, n in counts.items()))
    return lines


def escaped(text: str) -> str:
    """The notation's three signs and invisibles shown as escapes, so a review list is readable."""
    return "".join(f"\\u{ord(c):04x}" if c in "\u065c\u065d\u06df\u200c\u200d" else c for c in text)


# ------------------------------------------------------------ stage 2: the course's tokens


@dataclass(frozen=True)
class Site:
    """One token of the course in one orthography, as its source writes it: where (the item, the
    file and line), its surface, the marked text the course's vocalization gives it (None where it
    gives none, or the orthography has no vocalization), and the lexemes it writes, each with the
    feature values chosen there (`{lexeme, feats?, base?}`, as core-cli's `realise-token` takes
    them)."""

    item: str
    orth: str
    file: str
    line: int
    surface: str
    marked: str | None
    written: list[dict[str, Any]]
    #: The base lexeme of the next token of the same text, if any, where only space stands between
    #: them (an allomorph's `before`; punctuation ends the phrase).
    following: str | None = None
    #: What the token writes of its base lexeme (its part's surface, or the whole token's).
    base_surface: str | None = None
    #: The contexts it stands in, which are no feature values: its `context` (hbo pause, nesiga),
    #: and `bound` where a scheme's reading binds it to the next word (a maqaf).
    context: tuple[str, ...] = ()
    #: In a language that merges lexemes (ADR 0158), every lexeme the token writes where some are
    #: merged into its base (apc's shereb + imp + pl.verb): what the realiser is given. `written`
    #: is the token as every other step reads it, those lexemes' values on its base.
    merged: list[dict[str, Any]] | None = None
    #: Its pinned readings whose scheme's `latin` orthography states `spell` (chg's Schluessel,
    #: whose reading the form is): (that orthography, the reading), each checked against what the
    #: form spells there (`form.reading`).
    readings: tuple[tuple[str, str], ...] = ()
    #: The next token as written, where `following` is given: what an allomorph's textual `before`
    #: reads where nothing follows in the token (hbo מָה before א).
    following_text: str | None = None
    #: What each lexeme it writes says of the form's relations (`n`, `head`, `rel`, None where
    #: unsaid), in order: a head is the `n` of another lexeme of the form.
    relations: tuple[tuple[int | None, int | None, str | None], ...] = ()
    #: Whether a mark parts it from the token before (Encantado, señora): any but one that binds the
    #: two (a maqaf).
    apart: bool = False

    @property
    def key(self) -> str:
        """The token's form key: its lexemes, each with its values (`nabu.formkey`)."""
        return form_key([(str(w["lexeme"]), w.get("feats")) for w in self.written])


@dataclass(frozen=True)
class Spelling:
    """What a statement spells from the realised form (where: the orthography, or its layer), what
    the course has there, and whether it is the spelling, an alternative, or neither (None)."""

    where: str
    spelling: str
    alternatives: list[str]
    expected: str
    found: str | None
    #: A free form's spelling (another form of the cell, ADR 0145), not the first form's.
    free: bool = False
    #: A pinned reading's (`Site.readings`): it never decides the verdict, only which form is the
    #: token's where several spell as it is written, and `form.reading`.
    reading: bool = False
    #: The statement's rules the spelling took where another rule would take the same text (core's
    #: `Spelled.atoms`, ADR 0172 §5).
    atoms: tuple[str, ...] = ()


@dataclass(frozen=True)
class TokenCheck:
    """A token's verdict. `given`: the rules give what it writes; `form`: a pinned or listed form of
    its lexeme does; `unaccounted`: neither (the lint `form.unaccounted`), with `reason` where the
    rules give nothing (no rule for the cell, a lexeme it writes with no form). `variant`: the free
    variant (a form the token's free allomorphs give, core's `alternatives`) that accounts for it,
    where the form the rules choose does not."""

    site: Site
    verdict: str
    reason: str = ""
    form: str | None = None
    status: str | None = None
    steps: list[dict[str, str]] = field(default_factory=lambda: [])
    spellings: list[Spelling] = field(default_factory=lambda: [])
    variant: str | None = None
    #: The allomorph each place of the token chose where its lexeme had several (core's
    #: `Realisation.allomorphs`, ADR 0172's atoms beside the rewrites' `steps`).
    allomorphs: tuple[str, ...] = ()
    #: For each of those chosen by the word's class, the pattern its allomorph stands for (core's
    #: `Realisation.patterns`, ADR 0172's ruling of 2026-12-15: lesson coverage counts per pattern).
    patterns: tuple[tuple[str, str], ...] = ()
    #: In a language that merges lexemes, the features the token still lacks (core's
    #: `Realisation.missing`: its base's category and its lexemes require them, no lexeme of it
    #: brings them): an incomplete token (`form.incomplete`).
    missing: tuple[str, ...] = ()

    @property
    def missed(self) -> list[Spelling]:
        return [s for s in self.spellings if s.found is None and not s.reading]

    @property
    def misread(self) -> list[Spelling]:
        """Its pinned readings the form does not spell (`form.reading`)."""
        return [s for s in self.spellings if s.found is None and s.reading]


@dataclass(frozen=True)
class TokenReport:
    checks: list[TokenCheck]
    #: The language checked, and how core-cli is told it (`language_args`).
    lang: Language
    source: dict[str, Any] = field(default_factory=lambda: {})

    def counts(self) -> dict[str, int]:
        verdicts = [c.verdict for c in self.checks]
        return {
            "tokens": len(verdicts),
            "given exactly": verdicts.count("given"),
            "by a pinned or listed form": verdicts.count("form"),
            "of them by a free variant": sum(
                1 for c in self.checks if c.variant is not None and c.verdict != "unaccounted"
            ),
            "unaccounted": verdicts.count("unaccounted"),
            "read otherwise than the form spells": sum(
                1 for c in self.checks if c.verdict != "unaccounted" and c.misread
            ),
        }


def language_args(lang: Language) -> dict[str, Any]:
    """How core-cli is told a language: by its code and the folder its files are in (languages/,
    read once and kept), or, for a language kept elsewhere (a one-file course's own), whole."""
    folder = lang.folder
    if folder.name == lang.code and (folder / "language.yaml").is_file():
        return {"lang": lang.code, "lexicons": str(folder.parent)}
    return {
        "language": lang.declared.model_dump(mode="json", by_alias=True, exclude_none=True),
        "lexicon": lang.lexicon.model_dump(mode="json", by_alias=True, exclude_none=True),
    }


def check_tokens(
    lang: Language,
    sites: Iterable[Site],
    profiles: Mapping[str, OrthographyProfile],
    cli: CoreCli,
) -> TokenReport | None:
    """Every token of the course against what the rules give (docs/rules-design.md, stages 2 and
    3), whatever its part of speech: its lexemes realised by @nabu/core (core-cli `realise-token`,
    with the values chosen on each; an uninflected word stands in its citation cell, given by its
    form with no rule; forms that pin spellings only are passed over: they are copies of the
    course, not an account of it), and the form spelled by its orthography's `spell` statement
    (and its layers', against the marked text). A phrase lexeme (a form with a space, written over
    several tokens) is realised once for each of its words, the token's other lexemes joined to
    it, and the token is the word that spells as it is written. A token of several lexemes, none of
    them its base, is a token of equals (yue 十 + 八): each in its own cell, joined (core's
    `realiseToken`). Where blocking took one of several free forms of the cell (ADR 0145), each of
    them may be the one the token writes (each is spelled as it is, and the token is realised
    around each again: core's `variant`, its other lexemes joined and the rewrites run); a token
    in its lexeme's own form, no rule taken, may be written as any of the lexicon's spellings of
    it; a token's free variants (its lexemes' free allomorphs) are tried after the form the rules
    choose. It is `given` where each spelling is the
    course's or a free alternative of it (compared as core's `spelledAs` does; the marked layer
    exactly), `form` where blocking took a pinned or listed form of its lexeme to give it,
    `unaccounted` otherwise, with the reason where the rules give nothing. Its contexts go to the
    realiser (a rewrite may hold only of a token in one: hbo pause, bound). None for a language
    with neither realisation rules nor a notation: nothing is checked, nothing asked. A language
    that declares a notation and no rules (one that does not inflect: yue, lzh, tok) is checked
    all the same: each token stands in its citation cell, given by its lexeme's form."""
    declared = lang.declared
    if not declared.realisation and declared.notation is None:
        return None
    source = language_args(lang)
    notation = (
        declared.notation.model_dump(mode="json", by_alias=True, exclude_none=True)
        if (declared.notation is not None)
        else None
    )
    sites = list(sites)
    # Each site's candidates: one realisation, or one per word of a phrase lexeme.
    candidates: list[list[dict[str, Any]]] = []
    early: dict[int, TokenCheck] = {}
    for n, site in enumerate(sites):
        parts = site.written
        base = parts[0] if len(parts) == 1 else next((p for p in parts if p.get("base")), None)
        if base is None and len(parts) < 2:
            early[n] = TokenCheck(site, "unaccounted", "no base lexeme")
            candidates.append([])
            continue
        # A token of several lexemes, none its base, is a token of equals (yue 十 + 八): core
        # realises each in its own cell and joins them; none of them is a phrase's word.
        entry = None if base is None else lang.get(str(base["lexeme"]))
        request: dict[str, Any] = {
            "op": "realise-token",
            **source,
            "lexemes": site.merged or parts,
            "spellings": False,
        }
        if site.following is not None:
            request["next"] = site.following
        if site.following_text is not None:
            request["nextText"] = site.following_text
        if site.context:
            request["context"] = list(site.context)
        words = phrase_words(entry, lang)
        if words > 1:
            # The phrase whole (one token where an orthography writes it as one word: inshalla),
            # or a word of it.
            candidates.append([request, *({**request, "word": k} for k in range(words))])
        else:
            candidates.append([request])
    phrase = [len(c) > 1 for c in candidates]
    flat = [r for c in candidates for r in c]
    realised = iter(_batched(cli, flat))
    results: list[list[Any]] = [[next(realised) for _ in c] for c in candidates]
    # The token realised around each other free form of its base's cell (core's `variant`): where
    # the token writes more than its base, the free form's lexical form alone is not the token's.
    more: list[tuple[int, dict[str, Any]]] = []
    for n, c in enumerate(candidates):
        for request, result in zip(c, results[n], strict=True):
            free = cast(list[Any], result["value"].get("free") or []) if result["ok"] else []
            more.extend((n, {**request, "variant": k}) for k in range(1, len(free) + 1))
    for (n, request), result in zip(more, _batched(cli, [r for _, r in more]), strict=True):
        candidates[n].append(request)
        results[n].append(result)
    # (site, try, variant: 0 the form the rules choose, then each free variant's), what to spell.
    spell: list[tuple[int, int, int, Spelling, dict[str, Any]]] = []
    tried: dict[tuple[int, int], TokenCheck] = {}
    variants: dict[tuple[int, int], list[tuple[str, list[dict[str, str]]]]] = {}
    for n, site in enumerate(sites):
        for j, result in enumerate(results[n]):
            if not result["ok"]:
                error = result["error"]
                kind = str(error["kind"])
                lexeme = str(error.get("lexeme", ""))
                if kind in ("form", "unknown-lexeme") and lexeme and lexeme != _base_id(site):
                    reason = f"no form of {lexeme} here"
                elif kind == "no-rule":
                    reason = "no rule for the cell"
                elif kind == "form":
                    reason = "no form"
                else:
                    reason = f"the rules give nothing ({kind})"
                tried[(n, j)] = TokenCheck(site, "unaccounted", reason)
                continue
            value = result["value"]
            form = str(value["form"])
            status = str(value["status"])
            tried[(n, j)] = TokenCheck(
                site,
                "given" if status == "given" else "form",
                "",
                form,
                status,
                list(value["steps"]),
                allomorphs=tuple(str(a) for a in cast(list[Any], value.get("allomorphs") or [])),
                patterns=tuple(
                    (str(p["atom"]), str(p["pattern"]))
                    for p in cast(list[dict[str, Any]], value.get("patterns") or [])
                ),
                missing=tuple(str(f) for f in cast(list[Any], value.get("missing") or [])),
            )
            alternatives = cast(list[dict[str, Any]], value.get("alternatives") or [])
            variants[(n, j)] = [(str(a["form"]), list(a["steps"])) for a in alternatives]
            profile = profiles.get(site.orth)
            if profile is None or notation is None:
                continue
            # (where, the statement's profile, its layer, what the course has, a reading's).
            wheres: list[tuple[str, str, str | None, str, bool]] = []
            if profile.spell is not None:
                wheres.append((site.orth, site.orth, None, site.surface, False))
            for layer in profile.annotations or []:
                if layer.spell is not None and site.marked is not None:
                    wheres.append(
                        (f"{site.orth}{LAYER}{layer.id}", site.orth, layer.id, site.marked, False)
                    )
            if wheres:
                wheres.extend((latin, latin, None, read, True) for latin, read in site.readings)
            # A phrase realised whole: the token is one word of its spelling.
            part = phrase[n] and j == 0
            forms = [form, *(f for f, _ in variants[(n, j)])]
            # Free forms of the cell (ADR 0145: both accepted, the first shown): any may be the
            # token's.
            free = [str(f) for f in cast(list[Any], value.get("free") or [])]
            # A token in its lexeme's own form, no rule taken (an uninflected word, a lemma): any
            # of the lexicon's spellings of it is the token's (Slovak's vo beside v, its variant).
            others_spelled: list[str] = []
            if len(site.written) == 1 and status == "given" and not value["steps"]:
                entry = lang.get(str(site.written[0]["lexeme"]))
                if entry is not None:
                    others_spelled = lang.spelled(entry, site.orth)[1:]
            for v, chosen in enumerate(forms):
                for where, statement, layer, expected, reading in wheres:
                    # Around the form the rules choose only: a free variant stands as it is.
                    own = others_spelled if layer is None and not reading else []
                    others = [*free, *own] if v == 0 else []
                    for k, text in enumerate([chosen, *others]):
                        ask: dict[str, Any] = {
                            "op": "spell",
                            "profile": statement,
                            "notation": notation,
                            "form": text,
                            "expected": expected,
                        }
                        if layer is not None:
                            ask["layer"] = layer
                        if part:
                            ask["part"] = True
                        spelling = Spelling(where, "", [], expected, None, k > 0, reading)
                        spell.append((n, j, v, spelling, ask))
    spelled = _batched(cli, [a for _, _, _, _, a in spell], results=True)
    found: dict[tuple[int, int, int], list[Spelling]] = {}
    for (n, j, v, s, _), result in zip(spell, spelled, strict=True):
        got = Spelling(
            s.where,
            str(result["spelling"]),
            [str(a["spelling"]) for a in result["alternatives"]],
            s.expected,
            result.get("expected"),
            reading=s.reading,
            atoms=tuple(str(a) for a in cast(list[Any], result.get("atoms") or [])),
        )
        listed = found.setdefault((n, j, v), [])
        if s.free and listed and listed[-1].where == s.where:
            # A free form's spelling stands for its place where the first form's does not.
            if listed[-1].found is None and got.found is not None:
                listed[-1] = got
            continue
        listed.append(got)
    out: list[TokenCheck] = []
    for n in range(len(sites)):
        if n in early:
            out.append(early[n])
            continue
        verdicts: list[TokenCheck] = []
        for j in range(len(results[n])):
            c = tried[(n, j)]
            spellings = found.get((n, j, 0), [])
            if c.verdict in ("given", "form"):
                # The form the rules choose, else the first free variant that spells as written;
                # of those, the first that also spells the token's pinned readings.
                tries = [
                    (None, c.steps, spellings),
                    *(
                        (f, steps, found.get((n, j, v), []))
                        for v, (f, steps) in enumerate(variants.get((n, j), []), start=1)
                    ),
                ]
                matched = next(
                    (t for t in tries if all(s.found is not None for s in t[2])),
                    next(
                        (t for t in tries if all(s.found is not None or s.reading for s in t[2])),
                        None,
                    ),
                )
                if matched is not None and matched[0] is None:
                    c = replace(c, spellings=matched[2])
                elif matched is not None:
                    f, steps, theirs = matched
                    c = replace(c, steps=steps, spellings=theirs, variant=f)
                else:
                    c = replace(c, verdict="unaccounted", spellings=spellings)
            verdicts.append(c)
        # A phrase's token is the word that spells as it is written; else the first try.
        out.append(next((c for c in verdicts if c.verdict != "unaccounted"), verdicts[0]))
    return TokenReport(out, lang, source)


def phrase_words(entry: Any, lang: Language) -> int:
    """A lexeme's words: a form's, split at spaces, or a phrase's (ADR 0170: free words with no
    head, the affixes it lists joined to them, as core's composites find them)."""
    if entry is None:
        return 1
    form = getattr(entry, "form", None)
    if isinstance(form, str):
        return len(form.split(" "))
    words = lang.composites.get(str(entry.id), {}).get("words")
    return len(words) if words else 1


def _base_id(site: Site) -> str | None:
    parts = site.written
    base = parts[0] if len(parts) == 1 else next((p for p in parts if p.get("base")), None)
    return None if base is None else str(base["lexeme"])


def _batched(cli: CoreCli, requests: list[dict[str, Any]], results: bool = False) -> list[Any]:
    """One round trip, each distinct request asked once. Realisations come back as values
    (`{ok, value}` or `{ok: false, error}`); spellings (`results`) as their results."""
    keys = [json.dumps(r, sort_keys=True, ensure_ascii=False) for r in requests]
    distinct = list(dict.fromkeys(keys))
    by_key = dict(zip(distinct, cli.batch([json.loads(k) for k in distinct]), strict=True))
    return [by_key[k] for k in keys]


# ------------------------------------------------------------ stage 3: the pinned forms


@dataclass(frozen=True)
class Pinned:
    """A pinned form of a lexeme (`forms[index]`), weighed against the rules and the course: whether
    the rules alone (every pinned form passed over) give each spelling it pins, in each orthography
    it pins one (`redundant`: it can go, `nabu forms prune`); the spellings it pins that no token of
    its lexeme in its cell writes (`differs`, by orthography); whether it pins spellings only."""

    lexeme: str
    index: int
    feats: dict[str, str]
    spelled_only: bool
    redundant: bool
    differs: list[tuple[str, str]]
    rules: dict[str, str]
    #: Its lexical form is what the rules give its cell, every pinned form passed over: a copy
    #: (a free form beside it stands beside the rules' form all the same, core `realise`).
    copy: bool = False


def _has_values(cell: Mapping[str, str], feats: Mapping[str, str]) -> bool:
    """Whether a token's cell has every value a form names (a comma: one of them)."""
    for k, v in feats.items():
        value = cell.get(k)
        if value is None or not set(str(value).split(",")) <= set(str(v).split(",")):
            return False
    return True


def check_pinned(
    lang: Language,
    sites: Iterable[Site],
    profiles: Mapping[str, OrthographyProfile],
    cli: CoreCli,
) -> list[Pinned]:
    """Every pinned form of the language's lexicon: realised by @nabu/core in its cell with every
    pinned form passed over (core-cli `realise`, `pinned: false`), spelled by each orthography it
    pins a spelling in, each pinned spelling compared as core's `spelledAs` does; and each pinned
    spelling against what the course's tokens of its lexeme, in a cell with its values, write of it
    (letters compared without the vowel marks the orthography may leave out)."""
    from nabu.paradigms import stress_marks
    from nabu.vocalization import unmarker

    prosodic = stress_marks(lang)
    declared = lang.declared
    if declared.notation is None or not (declared.realisation or declared.requires is not None):
        return []
    source = language_args(lang)
    notation = declared.notation.model_dump(mode="json", by_alias=True, exclude_none=True)
    contexts = sorted(
        {
            str(r.when.context)
            for r in declared.phonology or []
            if r.when is not None and r.when.context
        }
    )
    sites = list(sites)
    course_given = bool(sites)
    written: dict[tuple[str, str], list[tuple[dict[str, str], str]]] = {}
    #: The contexts each token of a lexeme stands in, with its cell.
    standing: dict[str, list[tuple[dict[str, str], frozenset[str]]]] = {}
    for site in sites:
        base = _base_id(site)
        if base is None or site.base_surface is None:
            continue
        part = next(
            (
                w
                for w in site.written
                if str(w["lexeme"]) == base and (len(site.written) == 1 or w.get("base"))
            ),
            None,
        )
        chosen = cast(dict[str, Any], (part or {}).get("feats") or {})
        cell = {str(k): str(v) for k, v in chosen.items()}
        written.setdefault((base, site.orth), []).append((cell, site.base_surface))
        standing.setdefault(base, []).append((cell, frozenset(site.context)))
    found: list[tuple[str, int, dict[str, str], LexemeForm]] = []
    for lexeme in lang.lexicon.lexemes:
        for i, form in enumerate(lexeme.forms or []):
            if form.status != "pinned":
                continue
            feats = {str(k): str(v) for k, v in (form.feats or {}).items()}
            found.append((str(lexeme.id), i, feats, form))

    def candidates(ident: str, feats: dict[str, str]) -> list[dict[str, Any]]:
        request: dict[str, Any] = {
            "op": "realise",
            **source,
            "lexeme": ident,
            "cell": feats,
            "pinned": False,
        }
        entry = lang.get(ident)
        words = phrase_words(entry, lang)
        # A phrase's word stands in a token of its own (volať sa: volám), as the token check has it.
        alone = [request, *({**request, "word": k} for k in range(words) if words > 1)]
        # And in each context a rule reads (hbo's pause): what the rules give there is theirs.
        return [*alone, *({**r, "context": [c]} for c in contexts for r in alone)]

    def context_of(request: Mapping[str, Any]) -> str | None:
        return cast(list[str], request["context"])[0] if "context" in request else None

    def holds(n: int, matched: set[str | None]) -> bool:
        """Whether the rules give the form wherever the course writes it: alone (no context), or
        in contexts that every token of its cell stands in. With no course given (`prune` without
        one), a context counts for nothing: a token outside it may need the form."""
        if None in matched:
            return True
        if not matched or not course_given:
            return False
        ident, _, feats, _ = found[n]
        return all(
            ctx & matched for cell, ctx in standing.get(ident, []) if _has_values(cell, feats)
        )

    requests = [candidates(ident, feats) for ident, _, feats, _ in found]
    flat = iter(_batched(cli, [r for rs in requests for r in rs]))
    realised = [[next(flat) for _ in rs] for rs in requests]
    asks: list[tuple[int, str, str, str | None, dict[str, Any]]] = []
    out: list[Pinned] = []
    rules: list[dict[str, str]] = []
    for n, ((_ident, _i, _feats, form), results) in enumerate(zip(found, realised, strict=True)):
        rules.append({})
        pinned = {str(o): [str(x) for x in v] for o, v in (form.spelled or {}).items()}
        for orth, spellings in pinned.items():
            if orth not in profiles or profiles[orth].spell is None:
                continue
            for spelling in spellings:
                for request, result in zip(requests[n], results, strict=True):
                    if not result["ok"]:
                        continue
                    # A cell's free forms (ADR 0145) give it too.
                    value = cast(dict[str, Any], result["value"])
                    free = [str(f) for f in cast(list[Any], value.get("free") or [])]
                    for text in [str(value["form"]), *free]:
                        asks.append(
                            (
                                n,
                                orth,
                                spelling,
                                context_of(request),
                                {
                                    "op": "spell",
                                    "profile": orth,
                                    "notation": notation,
                                    "form": text,
                                    "expected": spelling,
                                },
                            )
                        )
    answers = _batched(cli, [a[4] for a in asks], results=True)
    gave: dict[tuple[int, str, str], set[str | None]] = {}
    for (n, orth, spelling, context, _), answer in zip(asks, answers, strict=True):
        key = (n, orth, spelling)
        gave.setdefault(key, set())
        if answer.get("expected") is not None:
            gave[key].add(context)
        rules[n].setdefault(orth, str(answer["spelling"]))
    given: dict[int, list[set[str | None]]] = {}
    for (n, _, _), contexts_given in gave.items():
        given.setdefault(n, []).append(contexts_given)

    def mine_of(n: int) -> list[tuple[str | None, Mapping[str, Any]]]:
        """The rules' forms for the pinned form's cell, the whole word's, each with its context."""
        return [
            (context_of(q), cast(Mapping[str, Any], r["value"]))
            for q, r in zip(requests[n], realised[n], strict=True)
            if r["ok"] and "word" not in q
        ]

    # A pinned form spelled as the rules' form is spelled, in every orthography of the language,
    # is a copy too: lexical forms may differ in what no spelling shows (a final letter's shape).
    lang_id = str(declared.id)
    # (orthography, layer): each statement of the language's, its marked layers' too (hbo's points).
    orths: list[tuple[str, str | None]] = []
    for o, p in profiles.items():
        if str(p.lang).split("-")[0] != lang_id:
            continue
        if p.spell is not None:
            orths.append((o, None))
        orths.extend((o, layer.id) for layer in p.annotations or [] if layer.spell is not None)
    spell_asks: list[tuple[int, int, tuple[str, str | None], dict[str, Any]]] = []
    for n, (_ident, _i, _feats, form) in enumerate(found):
        if not isinstance(form.form, str) or form.before is not None:
            continue
        values = [value for _, value in mine_of(n)]
        for orth in orths:
            for v, text in [(-1, form.form), *((k, str(x["form"])) for k, x in enumerate(values))]:
                ask: dict[str, Any] = {
                    "op": "spell",
                    "profile": orth[0],
                    "notation": notation,
                    "form": text,
                }
                if orth[1] is not None:
                    ask["layer"] = orth[1]
                spell_asks.append((n, v, orth, ask))
    spelled_as: dict[tuple[int, int, tuple[str, str | None]], str | None] = {}
    for (n, v, orth, _), answer in zip(
        spell_asks, _batched(cli, [a[3] for a in spell_asks], results=True), strict=True
    ):
        spelling = answer.get("spelling")
        spelled_as[(n, v, orth)] = None if spelling is None else str(spelling)

    def spelled_copy(n: int) -> set[str | None]:
        """The contexts in which the rules' form spells as the pinned one in every orthography."""
        own = [spelled_as.get((n, -1, o)) for o in orths]
        if not orths or any(x is None for x in own):
            return set()
        return {
            context
            for k, (context, _) in enumerate(mine_of(n))
            if [spelled_as.get((n, k, o)) for o in orths] == own
        }

    for n, (ident, i, feats, form) in enumerate(found):
        pinned = {str(o): [str(x) for x in v] for o, v in (form.spelled or {}).items()}
        differs: list[tuple[str, str]] = []
        for orth, spellings in pinned.items():
            strip = unmarker(orth)
            # Case aside: a sentence's first word is capitalized (Izby, izby).
            course = {
                strip(surface).casefold()
                for cell, surface in written.get((ident, orth), [])
                if _has_values(cell, feats)
            }
            # A phrase's spelling is written word by word, a token each.
            differs.extend(
                (orth, sp)
                for sp in spellings
                if not all(strip(w).casefold() in course for w in sp.split(" "))
            )
        checks = given.get(n, [])

        # The rules mark the stress they compute (hbo); a stored form that marks none leaves it to
        # them, so their marks aside it is a copy. One that marks it is compared as it stands. The
        # rules' form in a context they read counts where every token of the cell stands in it
        # (a pausal form: `holds`).
        def made(value: Mapping[str, Any], form: LexemeForm = form) -> str:
            text = str(value["form"]).replace("+", "")
            if isinstance(form.form, str) and not any(c in prosodic for c in form.form):
                text = "".join(c for c in text if c not in prosodic)
            return unicodedata.normalize("NFC", text)

        copy = (
            isinstance(form.form, str)
            and form.before is None
            and holds(
                n,
                {
                    context
                    for context, v in mine_of(n)
                    if made(v) == unicodedata.normalize("NFC", form.form)
                }
                | spelled_copy(n),
            )
        )
        out.append(
            Pinned(
                ident,
                i,
                feats,
                form.form is None and form.stem is None,
                bool(checks)
                and holds(n, set[str | None].intersection(*checks))
                and any(r["ok"] for r in realised[n]),
                differs,
                rules[n],
                copy,
            )
        )
    return out


def _without(text: str, drop: set[tuple[str, int]]) -> str:
    """lexemes.yaml's text with the forms `drop` names (lexeme, index among its `forms`) taken out,
    each one line of its entry's `forms`; an emptied `forms:` goes too."""
    lines = text.split("\n")
    out: list[str] = []
    entry: str | None = None
    index = -1
    in_forms = False
    for line in lines:
        if line.startswith("- id: "):
            entry, index, in_forms = line[len("- id: ") :].strip(), -1, False
        elif line == "  forms:":
            in_forms, index = True, -1
        elif in_forms and line.startswith("  - "):
            index += 1
            if (entry, index) in drop:
                continue
        elif not line.startswith("    ") and not line.startswith("  #"):
            in_forms = False
        out.append(line)
    # An emptied `forms:` goes too (comments between its items do not count as items).
    cleaned: list[str] = []
    for i, line in enumerate(out):
        rest = [x for x in out[i + 1 :] if not x.startswith("  #")]
        if line == "  forms:" and not (rest and rest[0].startswith("  - ")):
            continue
        cleaned.append(line)
    return "\n".join(cleaned)


def _unneeded_stems(
    folder: Path,
    text: str,
    drop: set[tuple[str, int]],
    sites: list[Site],
    profiles: Mapping[str, OrthographyProfile],
    cli: CoreCli,
) -> set[tuple[str, int]]:
    """The pinned forms that hold only before what follows them (`before`: a stem before a suffix)
    which no token of the courses needs: each is taken out of a copy of the lexicon, the tokens are
    checked against it (`check_tokens`), and a lexeme some token of which the rules no longer give
    keeps its stems; again, until every token is given. prune's own copy test passes over such a
    stem (it is no cell's form), so this is how the rules' stems replace pinned ones."""
    import shutil
    import tempfile

    from nabu.lexicon import load_language

    if not sites:
        return set()
    loaded = cast(dict[str, Any], yamlio.load(text) or {})
    entries = cast(list[dict[str, Any]], loaded.get("lexemes") or [])
    candidates = {
        (str(e["id"]), i)
        for e in entries
        for i, f in enumerate(cast(list[dict[str, Any]], e.get("forms") or []))
        if f.get("status") == "pinned" and f.get("before") is not None and (e["id"], i) not in drop
    }
    while candidates:
        with tempfile.TemporaryDirectory() as tmp:
            copy = Path(tmp) / folder.name
            shutil.copytree(folder, copy)
            (copy / "lexemes.yaml").write_text(_without(text, drop | candidates), encoding="utf-8")
            lang, errors = load_language(copy.parent, copy.name)
            if lang is None:
                raise ValueError("; ".join(e.message for e in errors))
            report = check_tokens(lang, sites, profiles, cli)
        if report is None:
            return set()
        needed = {
            str(w["lexeme"])
            for c in report.checks
            if c.verdict == "unaccounted"
            for w in c.site.written
        }
        kept = {(lx, i) for lx, i in candidates if lx in needed}
        if not kept:
            return candidates
        candidates -= kept
    return candidates


def course_sites(
    folder: Path, profiles: Mapping[str, OrthographyProfile], cli: CoreCli
) -> list[Site]:
    """The tokens of every course (`courses_beside`) whose lexicon is this folder's, as the
    compiler reads them: what a form the rules give
    only in a context (hbo's pause) is checked against. A course that does not compile gives
    none."""
    from nabu.analyzers import analyzers_by_tool
    from nabu.compiler import compile_course

    sites: list[Site] = []
    for course_file in sorted(courses_beside(folder).glob("*/course.yaml")):
        data = yamlio.load(course_file.read_text(encoding="utf-8"))
        if not isinstance(data, dict) or cast(dict[str, Any], data).get("lexicon") != folder.name:
            continue
        _, compiled = compile_course(
            course_file.parent, cli, dict(profiles), analyzers_by_tool(), audio=False
        )
        if compiled is not None and compiled.tokens is not None:
            sites.extend(c.site for c in compiled.tokens.checks)
    return sites


def prune(
    folder: Path, profiles: Mapping[str, OrthographyProfile], cli: CoreCli
) -> tuple[list[str], list[str]]:
    """`nabu forms prune <languages/lang>` (docs/rules-design.md, section 5): removes from
    lexemes.yaml each pinned form that pins spellings only and whose cell the rules give, every
    pinned form passed over, in each spelling it pins (`check_pinned`'s `redundant`). Written with
    targeted edits (each form is one line of its entry's `forms`; an emptied `forms` goes too),
    proved by parsing the file before and after. Returns (what it removed, the pinned forms it
    kept), each as `lexeme|form:values`. ValueError where the lexicon does not load or the edit
    would change anything else."""
    from nabu.lexicon import load_language

    lang, errors = load_language(folder.parent, folder.name)
    if lang is None:
        raise ValueError("; ".join(e.message for e in errors))
    path = folder / "lexemes.yaml"
    text = path.read_text(encoding="utf-8")
    before = cast(dict[str, Any], yamlio.load(text))
    sites = course_sites(folder, profiles, cli)
    pinned = check_pinned(lang, sites, profiles, cli)
    drop = {(p.lexeme, p.index) for p in pinned if p.redundant and p.spelled_only}
    # A copy of the rules' own form goes too, where at most one other free form of its cell
    # stays: that one then stands beside the rules' form (core `realise`), as the copy and it did;
    # with two or more left, they would block the rules' form and show the first of them.
    forms_of = {str(e.id): list(e.forms or []) for e in lang.lexicon.lexemes}
    for p in pinned:
        if not p.copy:
            continue
        forms = forms_of[p.lexeme]
        mine = forms[p.index]
        others = [
            f
            for j, f in enumerate(forms)
            if j != p.index
            and f.free
            and f.before == mine.before
            and (f.feats or {}) == (mine.feats or {})
            and (p.lexeme, j) not in drop
        ]
        if len(others) <= 1:
            drop.add((p.lexeme, p.index))

    drop |= _unneeded_stems(folder, text, drop, sites, profiles, cli)

    def key(p: Pinned) -> str:
        return f"{p.lexeme}|form:" + ";".join(f"{k}={v}" for k, v in sorted(p.feats.items()))

    removed = [key(p) for p in pinned if (p.lexeme, p.index) in drop]
    kept = [key(p) for p in pinned if (p.lexeme, p.index) not in drop]
    result = _without(text, drop)
    after = cast(dict[str, Any], yamlio.load(result))
    expected: list[dict[str, Any]] = []
    for e in cast(list[dict[str, Any]], before["lexemes"]):
        forms = [
            f
            for i, f in enumerate(cast(list[Any], e.get("forms") or []))
            if (e["id"], i) not in drop
        ]
        kept_keys = {k: v for k, v in e.items() if k != "forms"}
        expected.append(kept_keys | ({"forms": forms} if forms else {}))
    rest = {k: v for k, v in after.items() if k != "lexemes"}
    if after["lexemes"] != expected or rest != {k: v for k, v in before.items() if k != "lexemes"}:
        raise ValueError("the edit would change more than the pruned forms: nothing written")
    path.write_text(result, encoding="utf-8")
    return removed, kept


def prune_spellings(
    folder: Path, profiles: Mapping[str, OrthographyProfile], cli: CoreCli
) -> tuple[list[str], list[str]]:
    """`nabu forms prune` too removes each spelling an entry stores that its form gives
    (`derive_spellings`: its only spelling in an orthography, equal to the derived one; the owner,
    2026-12-09: an entry stores nothing the rules derive). Each is one pair of the entry's
    one-line `spelled` mapping; an emptied `spelled` goes too. Proved by parsing the file before
    and after. Returns (what it removed, what it could not edit), each as `lexeme orthography`.
    ValueError where the lexicon does not load or the edit would change anything else."""
    import re

    from nabu.lexicon import load_language

    lang, errors = load_language(folder.parent, folder.name)
    if lang is None:
        raise ValueError("; ".join(e.message for e in errors))
    orthographies = sorted(
        {str(o) for e in lang.lexicon.lexemes for o in (e.spelled or {})}
        | {str(o) for e in lang.lexicon.lexemes for f in e.forms or [] for o in f.spelled or {}}
    )
    derive_spellings(lang, orthographies, profiles, cli, pointed_in(folder, profiles))
    drop: dict[str, set[str]] = {}
    for entry in lang.lexicon.lexemes:
        for path, _ in lang.redundant(entry):
            if path[0] == "spelled":
                drop.setdefault(str(entry.id), set()).add(str(path[1]))
    path = folder / "lexemes.yaml"
    text = path.read_text(encoding="utf-8")
    before = cast(dict[str, Any], yamlio.load(text))
    lines = text.split("\n")
    out: list[str] = []
    removed: list[str] = []
    entry_id: str | None = None
    # A block `spelled:` (an orthography a line, its spellings below it or in […]): where in it.
    block: int | None = None  # the index in `out` of its `  spelled:` line
    skipping = False
    for line in lines:
        if line.startswith("- id: "):
            entry_id = line[len("- id: ") :].strip()
        orths = drop.get(entry_id or "", set())
        if block is not None:
            if line.startswith("    ") and not line.startswith("    - ") and ":" in line:
                orth = line.strip().split(":", 1)[0].strip("'\"")
                skipping = orth in orths
                if skipping:
                    removed.append(f"{entry_id} {orth}")
                    continue
            elif line.startswith("    - ") or line.startswith("      "):
                if skipping:
                    continue
            else:
                if len(out) == block + 1:
                    out.pop()  # an emptied `spelled:` goes too
                block, skipping = None, False
        if orths and line == "  spelled:":
            block, skipping = len(out), False
            out.append(line)
            continue
        if orths and line.startswith("  spelled: {") and line.endswith("}"):
            inner = line[len("  spelled: {") : -1]
            for orth in sorted(orths):
                pair = re.escape(orth) + r": \[[^\[\]]*\]"
                inner, n = re.subn(r"(^|, )" + pair + r"(?=, |$)", "", inner, count=1)
                if n:
                    removed.append(f"{entry_id} {orth}")
            inner = inner.removeprefix(", ")
            if not inner:
                continue
            line = "  spelled: {" + inner + "}"
        out.append(line)
    result = "\n".join(out)
    gone = {tuple(r.split(" ", 1)) for r in removed}
    after = cast(dict[str, Any], yamlio.load(result))
    expected: list[dict[str, Any]] = []
    for e in cast(list[dict[str, Any]], before["lexemes"]):
        spelled = {
            o: v
            for o, v in cast(dict[str, Any], e.get("spelled") or {}).items()
            if (e["id"], o) not in gone
        }
        rest = {k: v for k, v in e.items() if k != "spelled"}
        expected.append(rest | ({"spelled": spelled} if spelled else {}) if "spelled" in e else e)
    if after["lexemes"] != expected or {k: v for k, v in after.items() if k != "lexemes"} != {
        k: v for k, v in before.items() if k != "lexemes"
    }:
        raise ValueError("the edit would change more than the pruned spellings: nothing written")
    path.write_text(result, encoding="utf-8")
    kept = sorted(f"{i} {o}" for i, os in drop.items() for o in os if (i, o) not in gone)
    return removed, kept


def format_tokens(report: TokenReport) -> list[str]:
    """The token report: the counts; every unaccounted token grouped by its lexemes and cell, with
    what the rules give and what the course writes, and its items; the tokens a pinned or listed
    form gives; the unaccounted tokens the rules give nothing for, by reason."""
    counts = report.counts()
    lines = [
        "Tokens (sentences and story lines, each orthography): "
        + ", ".join(f"{n} {what}" for what, n in counts.items())
    ]
    groups: dict[tuple[str, str, str, str, str], list[str]] = {}
    for c in report.checks:
        if c.verdict != "unaccounted":
            continue
        missed = c.missed or [Spelling(c.site.orth, "", [], c.site.surface, None)]
        for s in missed:
            gave = s.spelling or c.reason
            key = (c.site.key, s.where, escaped(c.form or ""), gave, s.expected)
            groups.setdefault(key, []).append(c.site.item)
    lines.append(f"Unaccounted (form.unaccounted), by lexeme and cell: {len(groups)} groups")
    for (key, where, form, gave, course), items in sorted(groups.items()):
        lines.append(f"  {key}")
        lines.append(
            f"    {where}: the rules give {form or 'nothing'}, spelled {escaped(gave)}; the course "
            f"writes {escaped(course)} ({len(items)}: {', '.join(items)})"
        )
    by_form: dict[tuple[str, str], int] = {}
    for c in report.checks:
        if c.verdict == "form":
            k = (c.site.key, c.status or "")
            by_form[k] = by_form.get(k, 0) + 1
    lines.append("By a pinned or listed form:")
    for (key, status), n in sorted(by_form.items()):
        lines.append(f"  {key}: {status}, {n}")
    by_variant: dict[tuple[str, str, str], int] = {}
    for c in report.checks:
        if c.variant is not None and c.verdict != "unaccounted":
            k = (c.site.key, escaped(c.form or ""), escaped(c.variant))
            by_variant[k] = by_variant.get(k, 0) + 1
    lines.append(
        "By a free variant (the rules choose the first form; the course writes the other):"
    )
    for (key, form, variant), n in sorted(by_variant.items()):
        lines.append(f"  {key}: {form} / {variant}, {n}")
    reasons: dict[str, int] = {}
    for c in report.checks:
        if c.verdict == "unaccounted" and c.reason:
            reasons[c.reason] = reasons.get(c.reason, 0) + 1
    lines.append("Unaccounted where the rules give nothing, by reason:")
    for reason, n in sorted(reasons.items(), key=lambda x: (-x[1], x[0])):
        lines.append(f"  {reason}: {n}")
    return lines


def _full_id(ident: str) -> str:
    return ident if ident.startswith("lexeme:") else f"lexeme:{ident}"


def paradigm(
    report: TokenReport,
    lexeme: str,
    profiles: Mapping[str, OrthographyProfile],
    orthographies: Iterable[str],
    cli: CoreCli,
) -> list[str]:
    """A lexeme's cells as the rules give them (`nabu forms --paradigm`), in each orthography and
    layer that states `spell`: the cells are those the course's tokens choose on any lexeme of its
    part of speech (the rules give it in each); beside each, what the course writes of this lexeme
    there, if anything. Forms that pin spellings only are passed over, as the token check does."""
    lang = report.lang
    ident = lexeme if lexeme.startswith("lexeme:") else f"lexeme:{lexeme}"
    entry = lang.get(ident)
    if entry is None:
        return [f"{ident}: not in the lexicon of {lang.code}"]
    notation = lang.declared.notation
    if notation is None:
        return [f"{lang.code} declares no notation"]
    dumped = notation.model_dump(mode="json", by_alias=True, exclude_none=True)
    from nabu.paradigms import token_cell, written_affixes

    # A token's cell as the bundle's paradigms count it: its base's values, and those of the affix
    # lexemes the category's rules write (uz); a token of nothing else writes the cell's form.
    affixes = written_affixes(lang)
    named = affixes.get(str(entry.pos), {})
    cells: dict[str, dict[str, str]] = {}
    written: dict[tuple[str, str], set[str]] = {}
    for c in report.checks:
        parts = c.site.written
        base = parts[0] if len(parts) == 1 else next((p for p in parts if p.get("base")), None)
        if base is None:
            continue
        other = lang.get(str(base["lexeme"]))
        if other is None or other.pos != entry.pos:
            continue
        feats = token_cell(parts, str(entry.pos), affixes)
        if not feats:
            continue
        cell = form_key([(ident, feats)])
        cells.setdefault(cell, feats)
        alone = all(p is base or _full_id(str(p["lexeme"])) in named for p in parts)
        if str(base["lexeme"]) == ident and (len(parts) == 1 or alone):
            written.setdefault((cell, c.site.orth), set()).add(c.site.surface)
    # In the order the language declares its dimensions and their values (language.yaml).
    declared = lang.declared
    dims: list[str] = []
    for pos, named in (declared.dimensions or {}).items():
        if str(pos) == str(entry.pos):
            dims = [str(d) for d in named]
    values = {str(k): [str(x) for x in v] for k, v in (declared.features or {}).items()}

    def order(feats: dict[str, str]) -> list[int]:
        return [
            values.get(d, []).index(feats[d]) if feats.get(d) in values.get(d, []) else 99
            for d in dims
        ]

    ordered = sorted(cells.items(), key=lambda kv: (order(kv[1]), kv[0]))
    results = cli.result(
        "paradigm",
        **report.source,
        lexeme=ident,
        cells=[feats for _, feats in ordered],
        spellings=False,
    )
    wheres: list[tuple[str, str | None]] = []
    for orth in orthographies:
        profile = profiles.get(orth)
        if profile is None:
            continue
        if profile.spell is not None:
            wheres.append((orth, None))
        for layer in profile.annotations or []:
            if layer.spell is not None:
                wheres.append((orth, layer.id))
    asks: list[dict[str, Any]] = []
    for r in results:
        if not r["result"]["ok"]:
            continue
        for orth, layer in wheres:
            ask: dict[str, Any] = {
                "op": "spell",
                "profile": orth,
                "notation": dumped,
                "form": r["result"]["value"]["form"],
            }
            if layer is not None:
                ask["layer"] = layer
            asks.append(ask)
    spelled = iter(cli.batch(asks))
    lines = [f"{ident} ({entry.pos}): {len(ordered)} cells, as the rules give them"]
    for (cell, feats), r in zip(ordered, results, strict=True):
        label = ";".join(f"{k}={feats[k]}" for k in sorted(feats)) or "(no values)"
        result = r["result"]
        if not result["ok"]:
            lines.append(f"  {label}: {json.dumps(result['error'], ensure_ascii=False)}")
            continue
        value = result["value"]
        steps = ", ".join(
            s["rule"].removeprefix("rule:") + (f"|{s['branch']}" if s.get("branch") else "")
            for s in value["steps"]
        )
        lines.append(
            f"  {label}: {escaped(value['form'])} ({value['status']}; {steps or 'no rule'})"
        )
        for orth, layer in wheres:
            s = next(spelled)
            alts = [str(a["spelling"]) for a in s["alternatives"]]
            where = orth if layer is None else f"{orth}{LAYER}{layer}"
            line = f"    {where}: {s['spelling']}"
            if alts:
                line += f" (also {', '.join(alts[:6])}{', …' if len(alts) > 6 else ''})"
            course = written.get((cell, orth)) if layer is None else None
            if course:
                line += f"; the course writes {', '.join(sorted(course))}"
            lines.append(line)
    return lines
