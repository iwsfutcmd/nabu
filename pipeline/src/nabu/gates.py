"""The gate (ADR 0173, step 1: measure, report only): what each track's reserve pool must hold.

The gate is how a learner finishes learning an atom, a rule's or a lexeme's: a sentence they
have never seen, produced from its meaning and, separately, another understood. A pass shows
the sentence, so each pass uses one up for that learner: a track's pool holds at least one
sentence per target, per direction the course's facets ask, per pass (`GATE.passes`, 1 to
begin with).

Targets, per track, from the atoms report (nabu.atoms):

- **A rule's atoms**: an allomorph of a bound lexeme, a rule's branch, a spelling or reading
  rule's atom, wherever the track can teach it. Its gate stands on a host the learner has never
  seen it on: a *new host* is one the track's paradigms take it on (askable) that no lesson or
  story of the track writes with it. An atom with none cannot be gated until the course gains a
  word (ADR 0172 §1a); one with a single one has no other for a retry. A reading atom's askable
  hosts are not measured (the report reads readings off tokens only).
- **A lexeme's atoms** (ADR 0173 §5): each lexeme the track introduces, zeros left out (never
  asked alone, ADR 0159) and bound lexemes whose allomorphs are rule atoms above; and a base's
  own allomorphs (chg män's meṉ-). Its gate needs no new host, only a sentence never seen.

Nothing here realises or spells: the atoms report asked core."""

from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass, field

from nabu.atoms import Hosts, Report
from nabu.schema.models import BundleLexicon

#: ADR 0173 §1: passes to learn, a setting in core (`GATE.passes`); mirrored here for the count.
PASSES = 1
#: The directions a gate asks, by the facet each needs (ADR 0173 §2).
DIRECTIONS = {"produce": "production", "recognize": "understanding"}


@dataclass
class RuleTarget:
    kind: str
    atom: str
    new: list[str]
    written: int


@dataclass
class Track:
    track: str
    rules: list[RuleTarget] = field(default_factory=lambda: [])
    lexemes: list[str] = field(default_factory=lambda: [])
    own: list[str] = field(default_factory=lambda: [])

    @property
    def targets(self) -> int:
        return len(self.rules) + len(self.lexemes) + len(self.own)


@dataclass
class Needs:
    course: str
    directions: list[str]
    tracks: list[Track]

    def pool(self, t: Track) -> int:
        return t.targets * len(self.directions) * PASSES


def measure(r: Report, lexicon: BundleLexicon, facets: list[str] | None) -> Needs:
    bound = {str(lx.id) for lx in lexicon.lexemes if lx.realises is not None}
    zero = {str(lx.id) for lx in lexicon.lexemes if lx.zero}
    directions = [d for f, d in DIRECTIONS.items() if facets is None or f in facets]
    with_atoms: set[str] = set()
    own_atoms: dict[str, list[str]] = defaultdict(list)
    for atom in r.atoms.get("allomorph", {}):
        lexeme = atom.split("|", 1)[0]
        if lexeme in bound:
            with_atoms.add(lexeme)
        else:
            own_atoms[lexeme].append(atom)
    out: list[Track] = []
    for track in r.tracks:
        t = Track(track)
        for kind, by_atom in r.atoms.items():
            for atom in sorted(by_atom):
                if kind == "allomorph" and atom.split("|", 1)[0] not in bound:
                    continue
                if not r.reachable(kind, atom, track):
                    continue
                h = by_atom[atom].get(track) or Hosts()
                new = sorted(h.askable - set(h.written) - set(h.stories))
                t.rules.append(RuleTarget(kind, atom, new, len(h.written)))
        introduced = r.introduced.get(track, set())
        for lexeme in sorted(introduced):
            if lexeme in zero or lexeme in with_atoms:
                continue
            t.lexemes.append(lexeme)
            t.own.extend(own_atoms.get(lexeme, []))
        out.append(t)
    return Needs(r.course, directions, out)


def format_needs(n: Needs, verbose: bool = False) -> list[str]:
    lines = [
        f"# {n.course}: gate sentences needed (ADR 0173), directions: {', '.join(n.directions)},"
        f" passes {PASSES}"
    ]
    for t in n.tracks:
        measured = [x for x in t.rules if x.kind != "reading"]
        none = [x for x in measured if not x.new]
        one = [x for x in measured if len(x.new) == 1]
        readings = len(t.rules) - len(measured)
        lines.append(f"## {t.track}")
        many = len(measured) - len(none) - len(one)
        lines.append(
            f"  targets {t.targets}: rule atoms {len(t.rules)} ({many}"
            f" with 2+ new hosts, {len(one)} with 1, {len(none)} with none, {readings} readings"
            f" unmeasured), lexemes {len(t.lexemes)}, a lexeme's own allomorphs {len(t.own)}"
        )
        lines.append(f"  pool, at least: {n.pool(t)} sentences")
        for x in none:
            lines.append(f"  no new host: {x.atom} (written on {x.written})")
        for x in one:
            lines.append(f"  one new host: {x.atom}: {x.new[0]}")
        if verbose:
            for x in t.rules:
                lines.append(f"  rule {x.atom}: new {len(x.new)} {', '.join(x.new[:5])}")
            for lexeme in t.lexemes:
                lines.append(f"  lexeme {lexeme}")
            for atom in t.own:
                lines.append(f"  own {atom}")
    return lines
