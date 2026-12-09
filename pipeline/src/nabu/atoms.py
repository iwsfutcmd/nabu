"""What is taught (ADR 0172, step 1: measure, report only): each course's atoms and their hosts.

An atom is one allomorph of a bound lexeme that has several to choose among (core
`allomorphAtom`: `lexeme:dat|after.endsIn=k`, `else` for the one used where no condition holds),
one branch of a realisation or rewrite rule (`rule:uz-vowel-drop`, `rule|branch`), or one rule of
an orthography's `spell` statement where another rule of it would take the same text
(`spell:<profile>|find=…`). Core names them all and says which a token took (`realise-token`'s
`allomorphs` and `steps`, `spell`'s `atoms`); this module only counts.

Per track (the main track, then each other track): for each atom, the hosts written (the base
lexemes of the lesson sentences' tokens that take it), the hosts in stories (counted apart: a story
is read, not asked), and the askable hosts (lexemes the track introduces whose paradigm, over the
bundle's cells, takes the atom in a cell whose merged lexemes the track also introduces). Then the
repeated alternations: bound lexemes whose allomorphs are chosen by the same conditions (uz's
-im/-m, -ing/-ng, …: one alternation stated three or more times). Nothing here realises or spells:
core-cli does, and this reads its answers.
"""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Iterable, Mapping
from dataclasses import dataclass, field
from typing import Any, cast

from nabu.corecli import CoreCli
from nabu.forms import LAYER, TokenReport, language_args
from nabu.lexicon import Language
from nabu.schema.models import BundleLexicon, BundleUnit

MAIN = "main"
#: An atom's statuses on a track, the worst last (`Report.status`).
STATUSES = ("ok", "sentences", "one-word", "story-only", "no-word", "-")


@dataclass
class Hosts:
    """One atom's hosts on one track."""

    written: dict[str, set[str]] = field(default_factory=lambda: defaultdict(set))
    """Base lexeme → the lesson sentences that write it taking the atom."""
    stories: dict[str, set[str]] = field(default_factory=lambda: defaultdict(set))
    """Base lexeme → the story lines that write it taking the atom."""
    askable: set[str] = field(default_factory=lambda: set())
    """Lexemes the track introduces whose paradigm takes the atom."""


@dataclass
class Alternation:
    """Conditions stated alike on several lexemes: one alternation, stated more than once."""

    conditions: tuple[str, ...]
    lexemes: list[str]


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

    def reachable(self, kind: str, atom: str, track: str) -> bool:
        """Whether the track can teach the atom at all: an allomorph's lexeme is one it
        introduces; a rule or a spelling, one its words take or its paradigms could."""
        h = self.atoms[kind][atom].get(track)
        if kind == "allomorph":
            return atom.split("|", 1)[0] in self.introduced.get(track, set())
        return h is not None and bool(h.written or h.stories or h.askable)

    def status(self, kind: str, atom: str, track: str) -> str:
        """What the track lacks for the atom (ADR 0172 §1a: two words a track): `-` not the
        track's, `no-word` no word it introduces could host it, `one-word` one could,
        `sentences` it has the words and writes fewer than two of them, `ok`; `story-only` where
        only a story writes it and no word could be asked it."""
        if not self.reachable(kind, atom, track):
            return "-"
        h = self.atoms[kind][atom].get(track) or Hosts()
        candidates = set(h.written) | h.askable
        if not candidates:
            return "story-only" if h.stories else "no-word"
        if len(candidates) == 1:
            return "one-word"
        return "sentences" if len(h.written) < 2 else "ok"


def _base(written: list[dict[str, Any]]) -> dict[str, Any] | None:
    return written[0] if len(written) == 1 else next((w for w in written if w.get("base")), None)


def _step(step: Mapping[str, Any]) -> str:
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


def _conditions(atom: str) -> str:
    return atom.split("|", 1)[1].split("#", 1)[0]


def _texts(node: Any, kind: str | None = None) -> Iterable[tuple[str, dict[str, Any]]]:
    """Every tagged text of a unit (dumped), with whether it is a lesson's or a story's; a
    composed sentence's are left out (the rules made them)."""
    if isinstance(node, dict):
        d = cast(dict[str, Any], node)
        if "tokens" in d and "orthography" in d and kind is not None:
            yield kind, d
            return
        for k, v in d.items():
            here = {"sentences": "lesson", "stories": "story", "composed": None}.get(k, kind)
            if k == "composed":
                continue
            yield from _texts(v, here)
    elif isinstance(node, list):
        for v in cast(list[Any], node):
            yield from _texts(v, kind)


def _token_base(token: Mapping[str, Any]) -> str | None:
    lexemes = cast(list[dict[str, Any]], token.get("lexemes") or [])
    base = _base(lexemes)
    return None if base is None else str(base["lexeme"])


def readings(
    units: list[BundleUnit],
    schemes: Mapping[str, str],
    cli: CoreCli,
    atoms: dict[str, dict[str, dict[str, Hosts]]],
) -> dict[str, dict[str, set[str]]]:
    """The reading side (ADR 0172 §5). Where a scheme states the reading's relation to an
    orthography (`of`: schluessel, tiberian), each token's pinned reading is related to its
    spelling by core (core-cli `reading-spells`: the sites of the path, each what the letter
    written there says); a letter that says several things across the course is open, and each
    thing it says is an atom (`reading:<scheme>|<written>=<says>`; `~free` where the statement
    relates them freely: a scribe's spelling, a writer's choice). Elsewhere a piece's reading
    is its lexeme's: returned, per scheme, each ruby base read more than one way, with its
    readings (the polyphones, counted, not atoms)."""
    asks: list[tuple[str, str, str, dict[str, Any]]] = []
    poly: dict[str, dict[str, set[str]]] = defaultdict(lambda: defaultdict(set))
    for u in units:
        track = str(u.track) if u.track else MAIN
        for kind, text in _texts(u.model_dump(mode="json", by_alias=True)):
            orth = str(text["orthography"])
            for token in cast(list[dict[str, Any]], text["tokens"]):
                host = _token_base(token)
                pinned = cast(dict[str, Any], token.get("readings") or {})
                for scheme, reading in pinned.items():
                    if schemes.get(scheme) == orth and host is not None:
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
    taken: list[tuple[str, str, str, str, str, str]] = []
    for (track, kind, host, ask), sites in zip(asks, answers, strict=True):
        for site in cast(list[dict[str, Any]], sites or []):
            key = (str(ask["scheme"]), str(site["written"]))
            says[key].add(str(site["says"]))
            free = "~free" if site.get("kind") == "free" else ""
            taken.append((track, kind, host, key[0], key[1], str(site["says"]) + free))
    for track, kind, host, scheme, written, said in taken:
        if len(says[(scheme, written)]) < 2:
            continue
        hosts = atoms["reading"][f"reading:{scheme}|{written}={said}"][track]
        (hosts.written if kind == "lesson" else hosts.stories)[host].add(kind)
    return {
        scheme: {b: r for b, r in bases.items() if len(r) > 1} for scheme, bases in poly.items()
    }


def report(
    course: str,
    tokens: TokenReport,
    units: list[BundleUnit],
    lexicon: BundleLexicon,
    cli: CoreCli,
    schemes: Mapping[str, str] | None = None,
) -> Report:
    lang: Language = tokens.lang
    source = language_args(lang)
    where = _where_items(units)
    tracks = list(dict.fromkeys([MAIN, *(str(u.track) for u in units if u.track)]))
    atoms: dict[str, dict[str, dict[str, Hosts]]] = {
        k: defaultdict(lambda: defaultdict(Hosts))
        for k in ("allomorph", "rule", "spell", "reading")
    }
    notes: list[str] = []
    for check in tokens.checks:
        site = check.site
        item = site.item.split("#", 1)[0]
        track, kind = where.get(item, (None, None))
        if track is None:
            continue
        base = _base(site.written)
        if base is None:
            continue
        host = str(base["lexeme"])
        taken: list[tuple[str, str]] = [("allomorph", a) for a in check.allomorphs]
        taken += [("rule", _step(s)) for s in check.steps]
        taken += [("spell", a) for s in check.spellings for a in s.atoms]
        for k, atom in taken:
            hosts = atoms[k][atom][track]
            (hosts.written if kind == "lesson" else hosts.stories)[host].add(site.item)

    polyphones = readings(units, schemes or {}, cli, atoms)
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
    asked = sorted({x for xs in introduced.values() for x in xs if cells.get(pos_of.get(x, ""))})
    requests = [
        {
            "op": "paradigm",
            **source,
            "lexeme": x,
            "cells": [
                dict(kv.split("=", 1) for kv in str(c).split(";") if kv) for c in cells[pos_of[x]]
            ],
            "spellings": False,
            "strict": False,
        }
        for x in asked
    ]
    answers = cli.batch(requests) if requests else []
    forms: dict[str, set[str]] = {}
    for x, answer in zip(asked, answers, strict=True):
        for r in cast(list[Any], answer):
            result = cast(dict[str, Any], r.get("result") or {})
            if not result.get("ok"):
                continue
            value = cast(dict[str, Any], result["value"])
            merged = cast(dict[str, Any], value.get("merged") or {})
            sides = cast(list[Any], [*(merged.get("before") or []), *(merged.get("after") or [])])
            needs = [str(m) for m in sides]
            forms.setdefault(x, set()).add(str(value["form"]))
            taken = [("allomorph", str(a)) for a in cast(list[Any], value.get("allomorphs") or [])]
            taken += [("rule", _step(s)) for s in cast(list[Any], value.get("steps") or [])]
            for track in tracks:
                have = introduced.get(track, set())
                if x in have and all(m in have for m in needs):
                    for k, atom in taken:
                        atoms[k][atom][track].askable.add(x)
    if not cells:
        notes.append("no paradigm cells: askable allomorphs and rules are not counted")

    # Askable spellings: each introduced lexeme's forms (its paradigm's, else its own lexical
    # form), spelled by each statement the course's tokens are spelled by.
    statements = sorted(
        {s.where for c in tokens.checks for s in c.spellings if LAYER not in s.where}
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
        for (x, _, _), got in zip(spell_asks, spelled, strict=True):
            for atom in cast(list[Any], cast(dict[str, Any], got).get("atoms") or []):
                for track in tracks:
                    if x in introduced.get(track, set()):
                        atoms["spell"][str(atom)][track].askable.add(x)

    # Repeated alternations: lexemes whose allomorphs are chosen by the same conditions.
    by_conditions: dict[tuple[str, ...], list[str]] = defaultdict(list)
    for e in cast(list[Any], inventory["allomorphs"]):
        key = tuple(sorted(_conditions(str(a)) for a in e["atoms"]))
        by_conditions[key].append(str(e["lexeme"]))
    alternations = [
        Alternation(k, sorted(v)) for k, v in sorted(by_conditions.items()) if len(v) >= 3
    ]
    seen_spell = {a.split("|", 1)[0] for a in atoms["spell"]}
    plain = sorted(
        {s.where for c in tokens.checks for s in c.spellings} - {p[6:] for p in seen_spell}
    )
    return Report(
        course,
        tracks,
        {k: dict(v) for k, v in atoms.items()},
        stated,
        alternations,
        plain,
        dict(introduced),
        notes,
        polyphones,
    )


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
            short = sorted({r.status(kind, atom, t) for t in r.tracks} - {"-", "ok"})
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
