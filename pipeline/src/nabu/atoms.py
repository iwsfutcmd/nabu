"""What is taught (ADR 0172, step 1: measure, report only): each course's atoms and their hosts.

An atom is one allomorph of a bound lexeme that has several to choose among, the allomorphs of
one form (within one stated gender) being one atom, the ending as it sounds (core
`allomorphAtom`: `lexeme:dat|after.endsIn=k`, `else` for the one used where no condition holds,
`lexeme:ins.sg|form=ou;Gender=Fem` for several of one form),
one branch of a realisation or rewrite rule (`rule:uz-vowel-drop`, `rule|branch`), or one rule of
an orthography's `spell` statement where another rule of it would take the same text
(`spell:<profile>|find=…`). Core names them all and says which a token took (`realise-token`'s
`allomorphs` and `steps`, `spell`'s `atoms`); this module only counts.

Per track (the main track, then each other track): for each atom, the hosts written (the base
lexemes of the lesson sentences' tokens that take it), the hosts in stories (counted apart: a story
is read, not asked), and the askable hosts (lexemes the track introduces whose paradigm, over the
bundle's cells, takes the atom in a cell whose merged lexemes the track also introduces). An atom
chosen by the word's class (core `allomorphPattern`) is covered in lessons per pattern (ADR 0172's
ruling of 2026-12-15): written on one word whose pattern the track's lessons write on two. Then the
repeated alternations: bound lexemes whose allomorphs are chosen by the same conditions (uz's
-im/-m, -ing/-ng, …: one alternation stated three or more times). Nothing here realises or spells:
core-cli does, and this reads its answers.
"""

from __future__ import annotations

import re
from collections import Counter, defaultdict
from collections.abc import Iterable, Mapping
from dataclasses import dataclass, field
from functools import cache
from typing import Any, cast

from nabu.corecli import CoreCli
from nabu.forms import LAYER, TokenReport, language_args
from nabu.lexicon import Language
from nabu.profiles import read_profile
from nabu.schema.models import BundleLexicon, BundleUnit
from nabu.schemes import schemes

MAIN = "main"
#: The statuses that leave an atom on fewer than two lesson words of a track.
SHORT = frozenset({"sentences", "one-word", "no-word", "story-only"})
#: An atom's statuses on a track, the worst last (`Report.status`).
STATUSES = (
    "ok",
    "paired",
    "closed",
    "quirk",
    "gap",
    "sentences",
    "one-word",
    "story-only",
    "no-word",
    "-",
)


@dataclass
class Hosts:
    """One atom's hosts on one track."""

    written: dict[str, set[str]] = field(default_factory=lambda: defaultdict(set))
    """Base lexeme → the lesson sentences that write it taking the atom."""
    stories: dict[str, set[str]] = field(default_factory=lambda: defaultdict(set))
    """Base lexeme → the story lines that write it taking the atom."""
    askable: set[str] = field(default_factory=lambda: set())
    """Lexemes the track introduces whose paradigm takes the atom."""
    fresh: set[str] = field(default_factory=lambda: set())
    """A spelling's or reading's: lexemes the track introduces with a form no lesson or story of the
    track writes that takes the atom at more places than any form of theirs the track writes (a
    new site, in what the new form adds: ADR 0173's new host for a spelling rule, its stem's
    spelling being the word's)."""


@dataclass
class Alternation:
    """Conditions stated alike on several lexemes: one alternation, stated more than once."""

    conditions: tuple[str, ...]
    lexemes: list[str]


#: What a condition on an allomorph reads where it reads sound (core's `statedConditions`).
_SOUND = re.compile(r"(after|before|base)\.(endsIn|startsWith)=")


def by_sound(a: Alternation) -> bool:
    """Whether every condition of an alternation is a sound beside the lexeme (or none, `else`): a
    declension's classes, shared by its case endings, are a table and no rule stated again."""
    return all(c == "else" or _SOUND.match(c) is not None for c in a.conditions)


@dataclass(frozen=True)
class Cell:
    """A form of a lexeme's paradigm as core merges it: the bound lexemes written before and after
    the lexeme, and the atoms it takes (allomorphs, rules' branches)."""

    form: str
    before: tuple[str, ...]
    after: tuple[str, ...]
    atoms: tuple[str, ...]
    #: Whether rules alone give it (never a pinned or listed form: ADR 0172 §4, 3).
    given: bool


@dataclass
class Report:
    course: str
    tracks: list[str]
    #: kind (allomorph, rule, spell) → atom → track → hosts.
    atoms: dict[str, dict[str, dict[str, Hosts]]]
    #: The atoms the rules state (allomorphs and rule branches), whether or not anything takes them.
    stated: dict[str, set[str]]
    alternations: list[Alternation]
    #: Spell statements, by profile, that name no atom (one rule per text: the alphabet's).
    plain: list[str]
    #: Track → the lexemes it introduces.
    introduced: dict[str, set[str]] = field(default_factory=lambda: {})
    notes: list[str] = field(default_factory=lambda: [])
    #: Per scheme with no statement of its relation: each ruby base read more than one way.
    polyphones: dict[str, dict[str, set[str]]] = field(default_factory=lambda: {})
    #: Bound lexeme → track → the words it is merged onto (ADR 0173: a bound lexeme's gate needs
    #: a word never seen with it, as an atom's does).
    affixes: dict[str, dict[str, Hosts]] = field(default_factory=lambda: {})
    #: The lexicon's closed-class lexemes (language.yaml's `closed`, heads and bound lexemes).
    closed: set[str] = field(default_factory=lambda: set())
    #: The lexicon's bound lexemes (those with `realises`).
    bound: set[str] = field(default_factory=lambda: set())
    #: (track, host) → the forms its lessons and stories write of it; (track, host, atom) → the
    #: most places one of them takes a spelling's or reading's atom (a new site is past it).
    seen_forms: dict[tuple[str, str], set[str]] = field(default_factory=lambda: {})
    seen_counts: dict[tuple[str, str, str], int] = field(default_factory=lambda: {})
    #: (scheme, letter) → what the letter says across the course's texts (open where several).
    open_says: dict[tuple[str, str], set[str]] = field(default_factory=lambda: {})
    #: Scheme → its orthography's `shapes`: letters that are another shape of a letter.
    shapes: dict[str, dict[str, str]] = field(default_factory=lambda: {})
    #: Atom → the lexemes whose entries state it as their own (`quirks`).
    quirks: dict[str, set[str]] = field(default_factory=lambda: {})
    #: Lesson sentence → the (atom, host) pairs its words take: every kind's atoms and the bound
    #: lexemes merged onto a word (ADR 0173: what the bundle ships as a sentence's `atoms`).
    by_item: dict[str, set[tuple[str, str]]] = field(default_factory=lambda: {})
    #: Allomorph atoms that are gaps (`none`: the lexeme does not merge there, jv's voices before
    #: lunga): no word writes one, so none needs words or a gate.
    gaps: set[str] = field(default_factory=lambda: set())
    #: Lexeme → its paradigm's forms, in its category's order of cells.
    paradigm: dict[str, list[Cell]] = field(default_factory=lambda: {})
    #: Allomorph atoms that write nothing (core's `silent`), and host → the bound lexemes every
    #: complete form of it has, or has the values of (hbo's mayim, which has only plurals, free
    #: and bound): see `choosers`.
    silent: set[str] = field(default_factory=lambda: set())
    always: dict[str, set[str]] = field(default_factory=lambda: {})
    #: Allomorph atoms chosen by the word's class (core's `patterns`): covered per pattern.
    class_chosen: set[str] = field(default_factory=lambda: set())
    #: (track, atom) → the patterns its lesson words took it in; (track, pattern) → the lesson
    #: words (base lexemes) that took any allomorph of that pattern, in any cell.
    atom_patterns: dict[tuple[str, str], set[str]] = field(default_factory=lambda: {})
    pattern_words: dict[tuple[str, str], set[str]] = field(default_factory=lambda: {})

    def by_pattern(self, atom: str, track: str) -> bool:
        """Whether a class-chosen atom is covered per pattern on the track (ADR 0172's ruling of
        2026-12-15): its cell written on a lesson word whose pattern the lessons write on two
        words."""
        return atom in self.class_chosen and any(
            len(self.pattern_words.get((track, p), set())) >= 2
            for p in self.atom_patterns.get((track, atom), set())
        )

    def reachable(self, kind: str, atom: str, track: str) -> bool:
        """Whether the track can teach the atom at all: an allomorph's lexeme is one it
        introduces; a rule or a spelling, one its words take or its paradigms could."""
        h = self.atoms[kind][atom].get(track)
        if kind == "allomorph":
            return atom.split("|", 1)[0] in self.introduced.get(track, set())
        return h is not None and bool(h.written or h.stories or h.askable)

    def hosts_of(self, kind: str, atom: str) -> set[str]:
        """Every lexeme that takes the atom or could, on any track: written, in stories or
        askable."""
        out: set[str] = set()
        for h in self.atoms.get(kind, {}).get(atom, {}).values():
            out |= h.askable | set(h.written) | set(h.stories)
        return out

    def closed_own(self, kind: str, atom: str) -> bool:
        """Whether a rule's or allomorph's every host in the course is closed-class (uz's -ni
        and -ning after men and sen; sk's pronoun cases on sa and si): those lexemes' own, gated
        with them (`nabu gates`), never short of words (#231)."""
        if kind not in ("rule", "allomorph"):
            return False
        every = self.hosts_of(kind, atom)
        return bool(every) and every <= self.closed

    def quirk(self, kind: str, atom: str) -> bool:
        """Whether the atom is its words' own by their entries (`quirks`: the reading of hbo's
        divine name; the lost vowel of ben and shem, the two nouns that have it) and every word
        that takes it says so: no other word is asked for it, as for closed words' own
        (`closed_own`)."""
        hosts = self.hosts_of(kind, atom)
        return bool(hosts) and hosts <= self.quirks.get(atom, set())

    def status(self, kind: str, atom: str, track: str) -> str:
        """What the track lacks for the atom (`_status`), or, where it would be short, `quirk`
        for its words' own (`quirk`) and `closed` for closed words' own (`closed_own`): neither
        is short."""
        got = self._status(kind, atom, track)
        if got in SHORT and self.quirk(kind, atom):
            return "quirk"
        if got in SHORT and self.closed_own(kind, atom):
            return "closed"
        return got

    def choosers(self, atom: str) -> set[str]:
        """The words of an allomorph atom that ask anything of a learner: for an ending that writes
        nothing, those that have a form without it. On a word that never stands without it, nothing
        shows the ending and nothing is chosen (ADR 0172, amended 2026-12-25)."""
        hosts = self.hosts_of("allomorph", atom)
        if atom not in self.silent:
            return hosts
        bound = atom.split("|", 1)[0]
        return {h for h in hosts if bound not in self.always.get(h, set())}

    def _status(self, kind: str, atom: str, track: str) -> str:
        """What the track lacks for the atom (ADR 0172 §1a: two words a track): `-` not the
        track's, `no-word` no word it introduces could host it, `one-word` one could,
        `sentences` it has the words and writes fewer than two of them, `ok` (or, chosen by class,
        written on one word of a pattern the lessons write on two); `paired` where the track has
        two words for it and its lessons write one: the other is its gate's new host (the owner,
        2026-12-16, #167: of two candidates one teaches and one is the gate); `story-only` where
        only a story writes it and no word could be asked it; `gap` an allomorph no word writes."""
        if not self.reachable(kind, atom, track):
            return "-"
        if kind == "allomorph" and atom in self.gaps:
            return "gap"
        h = self.atoms[kind][atom].get(track) or Hosts()
        if kind == "allomorph" and h.written and self.by_pattern(atom, track):
            return "ok"
        candidates = set(h.written) | h.askable
        if not candidates:
            return "story-only" if h.stories else "no-word"
        if len(candidates) == 1:
            return "one-word"
        unwritten = candidates - set(h.written)
        if len(candidates) == 2 and len(h.written) == 1 and not unwritten & set(h.stories):
            return "paired"
        return "sentences" if len(h.written) < 2 else "ok"


def base_of(written: list[dict[str, Any]]) -> dict[str, Any] | None:
    return written[0] if len(written) == 1 else next((w for w in written if w.get("base")), None)


def _invariable(lang: Language, ident: str) -> bool:
    """Whether a lexeme's entry states it requires nothing (`requires: []`): a word that never
    changes, whatever its category's cells."""
    entry = lang.get(ident)
    return entry is not None and entry.requires is not None and len(entry.requires) == 0


def _cells_of(lang: Language, ident: str, cells: Iterable[Any]) -> list[dict[str, str]]:
    """A lexeme's cells of its category, less those that leave open a value it `chooses` where
    other cells of the category state it (#231): sk's on chooses its number, so `Case=Dat` with
    no number is no form of its (core would give the bare lemma with the case's `else`); its
    forms stand in `Case=Dat;Number=Sing` and the like."""
    parsed = [dict(kv.split("=", 1) for kv in str(c).split(";") if kv) for c in cells]
    entry = lang.get(ident)
    stated = {name for cell in parsed for name in cell}
    open_ = [str(c) for c in (entry.chooses or [])] if entry is not None else []
    needed = [name for name in open_ if name in stated]
    return [cell for cell in parsed if all(name in cell for name in needed)]


def step_id(step: Mapping[str, Any]) -> str:
    rule = str(step["rule"])
    return f"{rule}|{step['branch']}" if step.get("branch") else rule


def _where_items(units: Iterable[BundleUnit]) -> dict[str, tuple[str, str]]:
    """Item id → (track, lesson or story)."""
    out: dict[str, tuple[str, str]] = {}
    for u in units:
        track = str(u.track) if u.track else MAIN
        for s in u.sentences:
            out[str(s.id)] = (track, "lesson")
        for st in u.stories or []:
            out[str(st.id)] = (track, "story")
    return out


def _introduced(units: Iterable[BundleUnit]) -> dict[str, set[str]]:
    """Track → the lexemes its nodes introduce (the main track's script nodes are every track's)."""
    out: dict[str, set[str]] = defaultdict(set)
    for u in units:
        track = str(u.track) if u.track else MAIN
        for node in u.nodes:
            for part in node.introduces:
                ident = str(part)
                if ident.startswith("lexeme:"):
                    out[track].add(ident)
    return out


def _texts(
    node: Any, kind: str | None = None, item: str = ""
) -> Iterable[tuple[str, str, dict[str, Any]]]:
    """Every tagged text of a unit (dumped), with whether it is a lesson's or a story's and the
    id of the sentence or story it is in; a composed sentence's, a word's to build and a gate
    sentence's are left out (the rules made the first two, and no lesson shows the last)."""
    if isinstance(node, dict):
        d = cast(dict[str, Any], node)
        if "tokens" in d and "orthography" in d and kind is not None:
            yield kind, item, d
            return
        if "forms" in d and isinstance(d.get("id"), str):
            item = str(d["id"])
        for k, v in d.items():
            if k in ("composed", "builds", "contrasts", "gates"):
                continue
            here = {"sentences": "lesson", "stories": "story"}.get(k, kind)
            yield from _texts(v, here, item)
    elif isinstance(node, list):
        for v in cast(list[Any], node):
            yield from _texts(v, kind, item)


def token_base(token: Mapping[str, Any]) -> str | None:
    lexemes = cast(list[dict[str, Any]], token.get("lexemes") or [])
    base = base_of(lexemes)
    return None if base is None else str(base["lexeme"])


def letter_of(written: str, shapes: Mapping[str, str]) -> str:
    """The letter an atom is named by: a letter that is another shape of one (a profile's
    `shapes`: hbo's final ones) as its ordinary one. A word stated whole keeps its letters."""
    return shapes.get(written, written)


def reading_atom(scheme: str, letter: str, site: Mapping[str, Any]) -> str:
    """A reading's atom at one site: what its letter says there, `~free` where the scheme relates
    them freely."""
    free = "~free" if site.get("kind") == "free" else ""
    return f"reading:{scheme}|{letter}={site['says']}{free}"


def readings(
    units: list[BundleUnit],
    schemes: Mapping[str, str],
    cli: CoreCli,
    atoms: dict[str, dict[str, dict[str, Hosts]]],
    seen_counts: dict[tuple[str, str, str], int] | None = None,
    by_item: dict[str, set[tuple[str, str]]] | None = None,
    shapes: Mapping[str, Mapping[str, str]] | None = None,
) -> tuple[dict[str, dict[str, set[str]]], dict[tuple[str, str], set[str]]]:
    """The reading side (ADR 0172 §5). Where a scheme states the reading's relation to an
    orthography (`of`: schluessel, tiberian), each token's pinned reading is related to its
    spelling by core (core-cli `reading-spells`: the sites of the path, each what the letter
    written there says); a letter that says several things across the course is open, and each
    thing it says is an atom (`reading:<scheme>|<letter>=<says>`, the letter's shapes one letter:
    `shapes`; `~free` where the statement relates them freely: a scribe's spelling, a writer's
    choice). Elsewhere a piece's reading
    is its lexeme's: returned, per scheme, each ruby base read more than one way, with its
    readings (the polyphones, counted, not atoms)."""
    asks: list[tuple[str, str, str, dict[str, Any]]] = []
    items: list[str] = []
    poly: dict[str, dict[str, set[str]]] = defaultdict(lambda: defaultdict(set))
    for u in units:
        track = str(u.track) if u.track else MAIN
        for kind, item, text in _texts(u.model_dump(mode="json", by_alias=True)):
            orth = str(text["orthography"])
            for token in cast(list[dict[str, Any]], text["tokens"]):
                host = token_base(token)
                pinned = cast(dict[str, Any], token.get("readings") or {})
                for scheme, reading in pinned.items():
                    if schemes.get(scheme) == orth and host is not None:
                        items.append(item)
                        asks.append(
                            (
                                track,
                                kind,
                                host,
                                {
                                    "op": "reading-spells",
                                    "scheme": scheme,
                                    "reading": str(reading),
                                    "spelling": str(token["surface"]),
                                },
                            )
                        )
                for scheme, pieces in cast(dict[str, Any], token.get("ruby") or {}).items():
                    if scheme in schemes:
                        continue
                    for piece in cast(list[dict[str, Any]], pieces):
                        poly[scheme][str(piece["base"])].add(str(piece["text"]))
    answers = cli.batch([a for *_, a in asks]) if asks else []
    says: dict[tuple[str, str], set[str]] = defaultdict(set)
    taken: list[tuple[int, str, str, str, tuple[str, str], str]] = []
    for i, ((track, kind, host, ask), sites) in enumerate(zip(asks, answers, strict=True)):
        for site in cast(list[dict[str, Any]], sites or []):
            scheme = str(ask["scheme"])
            letter = letter_of(str(site["written"]), (shapes or {}).get(scheme, {}))
            says[(scheme, letter)].add(str(site["says"]))
            taken.append(
                (i, track, kind, host, (scheme, letter), reading_atom(scheme, letter, site))
            )
    per_token: dict[int, Counter[str]] = defaultdict(Counter)
    for i, track, kind, host, key, atom in taken:
        if len(says[key]) < 2:
            continue
        hosts = atoms["reading"][atom][track]
        (hosts.written if kind == "lesson" else hosts.stories)[host].add(kind)
        per_token[i][atom] += 1
        if by_item is not None and kind == "lesson":
            by_item.setdefault(items[i], set()).add((atom, host))
    if seen_counts is not None:
        for i, counts in per_token.items():
            track, _, host, _ = asks[i]
            for atom, n in counts.items():
                key = (track, host, atom)
                seen_counts[key] = max(seen_counts.get(key, 0), n)
    return {
        scheme: {b: r for b, r in bases.items() if len(r) > 1} for scheme, bases in poly.items()
    }, says


def _new_site(
    track: str,
    x: str,
    form: str,
    atom: str,
    n: int,
    have: set[str],
    form_needs: Mapping[str, Mapping[str, list[str]]],
    seen_forms: Mapping[tuple[str, str], set[str]],
    seen_counts: Mapping[tuple[str, str, str], int],
) -> bool:
    """Whether `form` of `x`, unwritten on the track and askable there, takes `atom` at more
    places than any form of `x` the track writes."""
    if form in seen_forms.get((track, x), set()):
        return False
    if not all(m in have for m in form_needs.get(x, {}).get(form, [])):
        return False
    return n > seen_counts.get((track, x, atom), 0)


def report(
    course: str,
    tokens: TokenReport,
    units: list[BundleUnit],
    lexicon: BundleLexicon,
    cli: CoreCli,
    schemes: Mapping[str, str] | None = None,
    answers_by_scheme: Mapping[str, str] | None = None,
) -> Report:
    lang: Language = tokens.lang
    source = language_args(lang)
    where = _where_items(units)
    shown = shown_only()
    tracks = list(dict.fromkeys([MAIN, *(str(u.track) for u in units if u.track)]))
    atoms: dict[str, dict[str, dict[str, Hosts]]] = {
        k: defaultdict(lambda: defaultdict(Hosts))
        for k in ("allomorph", "rule", "spell", "reading")
    }
    notes: list[str] = []
    bound = {str(e.id) for e in lang.lexicon.lexemes if e.realises is not None}
    affixes: dict[str, dict[str, Hosts]] = defaultdict(lambda: defaultdict(Hosts))
    #: (track, host) → the forms the track's texts write of it; (track, host, atom) → the most
    #: places one of them takes the atom (spellings and readings: a new site is past it).
    seen_forms: dict[tuple[str, str], set[str]] = defaultdict(set)
    seen_counts: dict[tuple[str, str, str], int] = {}
    by_item: dict[str, set[tuple[str, str]]] = {}
    atom_patterns: dict[tuple[str, str], set[str]] = defaultdict(set)
    pattern_words: dict[tuple[str, str], set[str]] = defaultdict(set)
    for check in tokens.checks:
        site = check.site
        item = site.item.split("#", 1)[0]
        track, kind = where.get(item, (None, None))
        if track is None:
            continue
        base = base_of(site.written)
        if base is None:
            continue
        host = str(base["lexeme"])
        taken: list[tuple[str, str]] = [("allomorph", a) for a in check.allomorphs]
        taken += [("rule", step_id(s)) for s in check.steps]
        taken += [("spell", a) for s in check.spellings if s.where not in shown for a in s.atoms]
        if kind == "lesson":
            for atom, pattern in check.patterns:
                atom_patterns[(track, atom)].add(pattern)
                pattern_words[(track, pattern)].add(host)
        if check.form is not None:
            seen_forms[(track, host)].add(check.form)
        for s in check.spellings:
            if s.where in shown:
                continue
            for atom, n in Counter(s.atoms).items():
                key = (track, host, atom)
                seen_counts[key] = max(seen_counts.get(key, 0), n)
        for k, atom in taken:
            hosts = atoms[k][atom][track]
            (hosts.written if kind == "lesson" else hosts.stories)[host].add(site.item)
            if kind == "lesson":
                by_item.setdefault(item, set()).add((atom, host))
        for w in site.merged or site.written:
            m = str(w["lexeme"])
            if m != host and m in bound:
                hosts = affixes[m][track]
                (hosts.written if kind == "lesson" else hosts.stories)[host].add(site.item)
                if kind == "lesson":
                    by_item.setdefault(item, set()).add((m, host))

    shapes = {scheme: letter_shapes(orth) for scheme, orth in (schemes or {}).items()}
    polyphones, open_says = readings(units, schemes or {}, cli, atoms, seen_counts, by_item, shapes)
    inventory = cast(dict[str, Any], cli.result("atoms", **source))
    stated: dict[str, set[str]] = {
        "allomorph": {str(a) for e in cast(list[Any], inventory["allomorphs"]) for a in e["atoms"]},
        "rule": {str(r) for r in cast(list[Any], inventory["rules"])},
    }
    for k, names in stated.items():
        for atom in names:
            atoms[k].setdefault(atom, defaultdict(Hosts))

    # Askable: each lexeme a track introduces, in each cell of its category.
    cells = cast(dict[str, Any], (lexicon.model_dump(mode="json").get("cells") or {}))
    introduced = _introduced(units)
    pos_of = {str(lx.id): str(lx.pos) for lx in lexicon.lexemes if lx.pos is not None}
    every_introduced = sorted({x for xs in introduced.values() for x in xs})
    # A lexeme whose entry says it never changes (`requires: []`: mr आजारी, नको) has no cells:
    # only its own form is asked (the spellings below).
    asked = [
        x for x in every_introduced if cells.get(pos_of.get(x, "")) and not _invariable(lang, x)
    ]
    # A cell of several values at once (`Case=Acc,Nom`: a neuter's one form for both) is a word's
    # only where an exponent makes it, so it is asked strictly: a masculine has no such form
    # (grc's pater). Any other cell may be made of zeros alone, and is still a form.
    halves = [
        (x, strict, half)
        for x in asked
        for strict in (False, True)
        if (
            half := [
                c
                for c in _cells_of(lang, x, cells[pos_of[x]])
                if any("," in v for v in c.values()) == strict
            ]
        )
    ]
    requests = [
        {
            "op": "paradigm",
            **source,
            "lexeme": x,
            "cells": half,
            "spellings": False,
            "strict": strict,
        }
        for x, strict, half in halves
    ]
    answers = cli.batch(requests) if requests else []
    forms: dict[str, set[str]] = {}
    #: lexeme → form → the lexemes merged to make it (a track can ask it where it has them all).
    form_needs: dict[str, dict[str, list[str]]] = defaultdict(dict)
    always: dict[str, set[str]] = {}
    paradigm: dict[str, list[Cell]] = defaultdict(list)
    brings = {
        str(e.id): {(k, v) for k, v in (e.realises or {}).items()}
        for e in lang.lexicon.lexemes
        if e.realises
    }

    @cache
    def had(merged: frozenset[str]) -> frozenset[str]:
        """The bound lexemes a form has, or has every value of by others: a plural bound to its
        owner (hbo's pl.cons) is plural as pl makes it."""
        values = set[tuple[str, Any]]().union(*(brings.get(m, set()) for m in merged))
        return merged | {b for b, own in brings.items() if own <= values}

    for (x, _, _), answer in zip(halves, answers, strict=True):
        for r in cast(list[Any], answer):
            result = cast(dict[str, Any], r.get("result") or {})
            if not result.get("ok"):
                continue
            value = cast(dict[str, Any], result["value"])
            merged = cast(dict[str, Any], value.get("merged") or {})
            sides = cast(list[Any], [*(merged.get("before") or []), *(merged.get("after") or [])])
            needs = [str(m) for m in sides]
            forms.setdefault(x, set()).add(str(value["form"]))
            has = had(frozenset(needs))
            always[x] = always.get(x, set(has)) & has
            form_needs[x].setdefault(str(value["form"]), needs)
            taken = [("allomorph", str(a)) for a in cast(list[Any], value.get("allomorphs") or [])]
            taken += [("rule", step_id(s)) for s in cast(list[Any], value.get("steps") or [])]
            paradigm[x].append(
                Cell(
                    str(value["form"]),
                    tuple(str(m) for m in cast(list[Any], merged.get("before") or [])),
                    tuple(str(m) for m in cast(list[Any], merged.get("after") or [])),
                    tuple(dict.fromkeys(a for _, a in taken)),
                    value.get("status") == "given",
                )
            )
            for track in tracks:
                have = introduced.get(track, set())
                if x in have and all(m in have for m in needs):
                    for k, atom in taken:
                        atoms[k][atom][track].askable.add(x)
                    for m in needs:
                        if m in bound:
                            affixes[m][track].askable.add(x)
    if not cells:
        notes.append("no paradigm cells: askable allomorphs and rules are not counted")

    # A word of its own that merges onto another (a part of speech and `realises`: chg's
    # copula, fa's clitics) is in no paradigm of its host: each host its `on` takes, in the
    # host's plainest complete form, is realised with it.
    merging = [
        e
        for e in lang.lexicon.lexemes
        if e.pos is not None and e.realises is not None and e.on is not None
    ]
    host_pos = {
        str(e.id): {str(p) for on in (e.on, *(e.on.or_ or [])) for p in (on.pos or [])}
        for e in merging
        if e.on is not None
    }
    plain = {x: min(f.values(), key=len) for x, f in form_needs.items() if f}
    # And a lexeme that needs what such a word brings (chg -lar after the copula's person).
    stacked = {
        str(e.id): [
            str(b.id)
            for b in lang.lexicon.lexemes
            if b.realises is not None
            and b.on is not None
            and any(str(n) in e.realises for n in b.on.needs or [])
        ]
        for e in merging
        if e.realises is not None
    }
    joins: list[tuple[str, str, list[str]]] = [
        (str(e.id), x, [*plain.get(x, []), *more])
        for e in merging
        for x in every_introduced
        if pos_of.get(x) in host_pos[str(e.id)] and x != str(e.id)
        for more in ([], *([b] for b in stacked.get(str(e.id), [])))
    ]
    joined = (
        cli.batch(
            [
                {
                    "op": "realise-token",
                    **source,
                    "lexemes": [
                        {"lexeme": x, "base": True},
                        *({"lexeme": m} for m in needs if m not in stacked.get(w, [])),
                        {"lexeme": w},
                        *({"lexeme": m} for m in needs if m in stacked.get(w, [])),
                    ],
                    "spellings": False,
                }
                for w, x, needs in joins
            ]
        )
        if joins
        else []
    )
    for (w, x, needs), result in zip(joins, joined, strict=True):
        result = cast(dict[str, Any], result or {})
        if not result.get("ok"):
            continue
        value = cast(dict[str, Any], result["value"])
        taken = [("allomorph", str(a)) for a in cast(list[Any], value.get("allomorphs") or [])]
        taken += [("rule", step_id(s)) for s in cast(list[Any], value.get("steps") or [])]
        for track in tracks:
            have = introduced.get(track, set())
            if x in have and w in have and all(m in have for m in needs):
                affixes[w][track].askable.add(x)
                for m in needs:
                    if m in stacked.get(w, []):
                        affixes[m][track].askable.add(x)
                for k, atom in taken:
                    atoms[k][atom][track].askable.add(x)

    # Askable spellings: each introduced lexeme's forms (its paradigm's, else its own lexical
    # form), spelled by each statement the course's tokens are spelled by.
    statements = sorted(
        {s.where for c in tokens.checks for s in c.spellings if LAYER not in s.where} - shown
    )
    notation = (
        lang.declared.notation.model_dump(mode="json", by_alias=True, exclude_none=True)
        if lang.declared.notation is not None
        else None
    )
    every = sorted({x for xs in introduced.values() for x in xs})
    for x in every:
        if x not in forms:
            entry = lang.get(x)
            if entry is not None and isinstance(entry.form, str):
                forms[x] = {entry.form}
    spell_asks = [
        (x, statement, form)
        for x in every
        for form in sorted(forms.get(x, set()))
        for statement in statements
    ]
    if notation is not None and spell_asks:
        spelled = cli.batch(
            [
                {"op": "spell", "profile": st, "notation": notation, "form": f}
                for _, st, f in spell_asks
            ]
        )
        for (x, _, form), got in zip(spell_asks, spelled, strict=True):
            counts = Counter(
                str(a) for a in cast(list[Any], cast(dict[str, Any], got).get("atoms") or [])
            )
            for atom, n in counts.items():
                for track in tracks:
                    have = introduced.get(track, set())
                    if x not in have:
                        continue
                    atoms["spell"][atom][track].askable.add(x)
                    if _new_site(
                        track, x, form, atom, n, have, form_needs, seen_forms, seen_counts
                    ):
                        atoms["spell"][atom][track].fresh.add(x)

    # Askable readings: where a scheme states its relation to an orthography and names the
    # orthography its answers are typed in (`answer`), each new form's reading (spelled in that
    # orthography) against its spelling, as the tokens' pinned readings are.
    spelled_in = {s.where for c in tokens.checks for s in c.spellings}
    for scheme, answer in sorted((answers_by_scheme or {}).items()):
        of = (schemes or {}).get(scheme)
        if of is None or of not in spelled_in or notation is None:
            continue
        unseen = [
            (x, form)
            for x in every
            for form in sorted(forms.get(x, set()))
            if any(
                x in introduced.get(tr, set()) and form not in seen_forms[(tr, x)] for tr in tracks
            )
        ]
        if not unseen:
            continue
        both = cli.batch(
            [
                {"op": "spell", "profile": p, "notation": notation, "form": f}
                for _, f in unseen
                for p in (of, answer)
            ]
        )
        reads: list[tuple[str, str, dict[str, Any]]] = []
        for k, (x, form) in enumerate(unseen):
            spelling = cast(dict[str, Any], both[2 * k] or {}).get("spelling")
            reading = cast(dict[str, Any], both[2 * k + 1] or {}).get("spelling")
            if spelling and reading:
                reads.append(
                    (
                        x,
                        form,
                        {
                            "op": "reading-spells",
                            "scheme": scheme,
                            "reading": str(reading),
                            "spelling": str(spelling),
                        },
                    )
                )
        sites_of = cli.batch([q for *_, q in reads]) if reads else []
        for (x, form, _), sites in zip(reads, sites_of, strict=True):
            counts = Counter[str]()
            for site in cast(list[dict[str, Any]], sites or []):
                letter = letter_of(str(site["written"]), shapes[scheme])
                if len(open_says.get((scheme, letter), set())) < 2:
                    continue
                counts[reading_atom(scheme, letter, site)] += 1
            for atom, n in counts.items():
                for track in tracks:
                    have = introduced.get(track, set())
                    if x not in have:
                        continue
                    atoms["reading"][atom][track].askable.add(x)
                    if _new_site(
                        track, x, form, atom, n, have, form_needs, seen_forms, seen_counts
                    ):
                        atoms["reading"][atom][track].fresh.add(x)

    # Repeated alternations: lexemes whose allomorphs are chosen by the same conditions.
    by_conditions: dict[tuple[str, ...], list[str]] = defaultdict(list)
    for e in cast(list[Any], inventory["allomorphs"]):
        ranges = cast(dict[str, list[str]], e.get("ranges") or {})
        key = tuple(sorted(str(c) for cs in ranges.values() for c in cs))
        by_conditions[key].append(str(e["lexeme"]))
    alternations = [
        Alternation(k, sorted(v)) for k, v in sorted(by_conditions.items()) if len(v) >= 3
    ]
    seen_spell = {a.split("|", 1)[0] for a in atoms["spell"]}
    plain = sorted(
        {s.where for c in tokens.checks for s in c.spellings} - {p[6:] for p in seen_spell} - shown
    )
    quirks: dict[str, set[str]] = defaultdict(set)
    for e in lang.lexicon.lexemes:
        for q in e.quirks or []:
            if str(q).removeprefix("spell:").split("|", 1)[0] not in shown:
                quirks[str(q)].add(str(e.id))
    out = Report(
        course,
        tracks,
        {k: dict(v) for k, v in atoms.items()},
        stated,
        alternations,
        plain,
        dict(introduced),
        notes,
        polyphones,
        {m: dict(v) for m, v in affixes.items()},
        {str(e.id) for e in lang.lexicon.lexemes if lang.is_closed(e)},
        bound,
        dict(seen_forms),
        seen_counts,
        dict(open_says),
        shapes,
        dict(quirks),
        by_item,
        gaps={
            str(a)
            for e in cast(list[dict[str, Any]], inventory["allomorphs"])
            for a in cast(list[Any], e.get("gaps") or [])
        },
        silent={
            str(a)
            for e in cast(list[dict[str, Any]], inventory["allomorphs"])
            for a in cast(list[Any], e.get("silent") or [])
        },
        always=always,
        class_chosen={
            str(a)
            for e in cast(list[dict[str, Any]], inventory["allomorphs"])
            for a in cast(dict[str, Any], e.get("patterns") or {})
        },
        atom_patterns=dict(atom_patterns),
        pattern_words=dict(pattern_words),
        paradigm=dict(paradigm),
    )
    # A quirk of an atom that a word not stating it takes too, or none does, is not one: said, not
    # hidden.
    for atom, stating in quirks.items():
        hosts = {h for kind in out.atoms for h in out.hosts_of(kind, atom)}
        taught = {x for x in stating if any(x in xs for xs in introduced.values())}
        if taught and (hosts - stating or not hosts):
            others = ", ".join(sorted(hosts - stating)[:4]) or "no word"
            names = ", ".join(sorted(taught))
            out.notes.append(f"{atom} is stated as their own by {names}, but is taken by {others}")
    return out


def letter_shapes(orthography: str) -> dict[str, str]:
    """An orthography's `shapes` (its profile's): each letter that is another shape of one, with
    its ordinary one."""
    d = read_profile(orthography)
    return {str(k): str(v) for k, v in cast(dict[str, Any], d.get("shapes") or {}).items()}


def scheme_relations() -> tuple[dict[str, str], dict[str, str]]:
    """Each reading scheme stating `of`: the orthography it reads, and the profile its answers
    are graded by (`answer`)."""
    of: dict[str, str] = {}
    answer: dict[str, str] = {}
    for name, scheme in schemes().items():
        if scheme.of:
            of[name] = str(scheme.of)
            if scheme.answer:
                answer[name] = str(scheme.answer)
    return of, answer


def shown_only() -> set[str]:
    """The orthographies nobody types (ADR 0172, amended 2026-12-31): a reading scheme's, where no
    scheme takes an answer in it (fa's and mr's transcriptions). Their rules are no atoms."""
    stated = schemes().values()
    return {str(s.latin) for s in stated if s.latin} - {str(s.answer) for s in stated if s.answer}


def summary(r: Report) -> dict[str, Any]:
    """The report as data (JSON): per kind, per atom, per track, the counts and a few hosts."""
    out: dict[str, Any] = {"course": r.course, "tracks": r.tracks, "notes": r.notes, "atoms": {}}
    for kind, by_atom in r.atoms.items():
        rows: dict[str, Any] = {}
        for atom in sorted(by_atom):
            per: dict[str, Any] = {}
            for track in r.tracks:
                h = by_atom[atom].get(track) or Hosts()
                per[track] = {
                    "written": len(h.written),
                    "stories": len(h.stories),
                    "askable": len(h.askable),
                    "hosts": sorted(h.written)[:6],
                    "storyHosts": sorted(set(h.stories) - set(h.written))[:4],
                    "status": r.status(kind, atom, track),
                }
            rows[atom] = {"stated": atom in r.stated.get(kind, set()), "tracks": per}
        out["atoms"][kind] = rows
    out["alternations"] = [
        {"conditions": list(a.conditions), "lexemes": a.lexemes} for a in r.alternations
    ]
    out["plainSpell"] = r.plain
    out["polyphones"] = {
        scheme: {b: sorted(rs) for b, rs in sorted(bases.items())}
        for scheme, bases in r.polyphones.items()
    }
    return out


def format_report(r: Report) -> list[str]:
    lines = [f"# {r.course}: atoms (ADR 0172)"]
    for note in r.notes:
        lines.append(f"  note: {note}")
    for kind, by_atom in r.atoms.items():
        if not by_atom:
            continue
        lines.append(f"## {kind}s: {len(by_atom)}")
        for track in r.tracks:
            counts: dict[str, int] = defaultdict(int)
            for atom in by_atom:
                counts[r.status(kind, atom, track)] += 1
            told = ", ".join(f"{counts[k]} {k}" for k in STATUSES if counts[k])
            lines.append(f"  {track}: {told}")
        for atom in sorted(by_atom):
            per = by_atom[atom]
            cols: list[str] = []
            for track in r.tracks:
                h = per.get(track) or Hosts()
                if not r.reachable(kind, atom, track):
                    cols.append(f"{track} -")
                    continue
                cols.append(f"{track} {len(h.written)}/{len(h.stories)}s/{len(h.askable)}a")
            covered = {"-", "ok", "paired", "closed", "quirk", "gap"}
            short = sorted({r.status(kind, atom, t) for t in r.tracks} - covered)
            flag = f" ! {','.join(short)}" if short else ""
            lines.append(f"  {atom}: {', '.join(cols)}{flag}")
    if r.alternations:
        lines.append(f"## repeated alternations: {len(r.alternations)}")
        for a in r.alternations:
            shown = " | ".join(a.conditions[:3]) + (
                f" … ({len(a.conditions)} conditions)" if len(a.conditions) > 3 else ""
            )
            lines.append(f"  {shown}: {', '.join(a.lexemes)}")
    if r.plain:
        lines.append(f"## spell statements naming no atom: {', '.join(r.plain)}")
    for scheme, bases in sorted(r.polyphones.items()):
        if bases:
            shown = ", ".join(f"{b} {'/'.join(sorted(rs))}" for b, rs in sorted(bases.items())[:12])
            lines.append(f"## {scheme}: {len(bases)} read more than one way (lexical): {shown}")
    return lines
