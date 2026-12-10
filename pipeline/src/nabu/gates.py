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
  word (ADR 0172 §1a); one with a single one has no other for a retry. A spelling or reading
  atom's new host is a *new site* (the report's `fresh`): a form of a word the track teaches
  that no text of the track writes (a new ending), in which the atom falls on a place none of
  the word's written forms had it (REVIEW). A stem's own letters belong to its lexeme: an
  atom no unseen form gives a site waits with the lexemes.
- **A bound lexeme of one form** (`affix`: chg's ablative, uz's -chi): used productively, so
  gated as an atom is, on a new host (a word its paradigms merge it onto that no text of the
  track writes with it).
- **A lexeme's atoms** (ADR 0173 §5): each lexeme the track introduces, zeros left out (never
  asked alone, ADR 0159) and bound lexemes (above); and a base's own allomorphs (chg män's
  meṉ-). Its gate needs no new host, only a sentence never seen. The closed-class ones
  (language.yaml's `closed`) are in the first pool; the open-class ones are set aside until the
  composer (the owner, 2026-12-10), and until then a part with no gate stands at ready.

Nothing here realises or spells: the atoms report asked core."""

from __future__ import annotations

from collections import Counter, defaultdict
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
    #: Rule atoms, and bound lexemes of one form (kind `affix`): each needs a new host.
    rules: list[RuleTarget] = field(default_factory=lambda: [])
    #: Free closed-class lexemes, and their own allomorphs: each needs a sentence never seen.
    closed: list[str] = field(default_factory=lambda: [])
    closed_own: list[str] = field(default_factory=lambda: [])
    #: Open-class lexemes and their own allomorphs: set aside until the composer.
    lexemes: list[str] = field(default_factory=lambda: [])
    own: list[str] = field(default_factory=lambda: [])
    #: Spelling and reading atoms no unseen form gives a new site: so far only in stems,
    #: which belong to their lexemes (set aside with them).
    in_stems: list[RuleTarget] = field(default_factory=lambda: [])


@dataclass
class Needs:
    course: str
    directions: list[str]
    tracks: list[Track]

    def pool(self, t: Track) -> int:
        """The first pool, written by hand: rule atoms, bound lexemes, closed-class lexemes."""
        n = len(t.rules) + len(t.closed) + len(t.closed_own)
        return n * len(self.directions) * PASSES

    def deferred(self, t: Track) -> int:
        return (len(t.lexemes) + len(t.own)) * len(self.directions) * PASSES


def _new(h: Hosts) -> list[str]:
    return sorted(h.askable - set(h.written) - set(h.stories))


def measure(r: Report, lexicon: BundleLexicon, facets: list[str] | None) -> Needs:
    bound = r.bound or {str(lx.id) for lx in lexicon.lexemes if lx.realises is not None}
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
                # A spelling or reading atom's new site is a form of a known word the track
                # never writes, where the atom falls on a place no written form had.
                new = sorted(h.fresh) if kind in ("spell", "reading") else _new(h)
                target = RuleTarget(kind, atom, new, len(h.written))
                if kind in ("spell", "reading") and not new:
                    t.in_stems.append(target)
                else:
                    t.rules.append(target)
        introduced = r.introduced.get(track, set())
        for lexeme in sorted(introduced):
            if lexeme in zero or lexeme in with_atoms:
                continue
            if lexeme in bound:
                # A bound lexeme of one form is used productively: its gate, as an atom's,
                # puts it on a word never seen with it.
                h = r.affixes.get(lexeme, {}).get(track) or Hosts()
                t.rules.append(RuleTarget("affix", lexeme, _new(h), len(h.written)))
            elif lexeme in r.closed:
                t.closed.append(lexeme)
                t.closed_own.extend(own_atoms.get(lexeme, []))
            else:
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
        none = [x for x in t.rules if not x.new]
        one = [x for x in t.rules if len(x.new) == 1]
        kinds = Counter(x.kind for x in t.rules)
        by_kind = ", ".join(f"{k} {v}" for k, v in sorted(kinds.items()))
        lines.append(f"## {t.track}")
        many = len(t.rules) - len(none) - len(one)
        lines.append(
            f"  rule atoms {len(t.rules)} ({by_kind};"
            f" {many} with 2+ new hosts, {len(one)} with 1, {len(none)} with none)"
        )
        lines.append(
            f"  closed-class lexemes {len(t.closed)}, their own allomorphs {len(t.closed_own)}"
        )
        lines.append(f"  pool, at least: {n.pool(t)} sentences")
        lines.append(
            f"  set aside until the composer: open-class lexemes {len(t.lexemes)}, a lexeme's own"
            f" allomorphs {len(t.own)} ({n.deferred(t)} sentences); spelling and reading atoms"
            f" only in stems so far, which go with their lexemes: {len(t.in_stems)}"
        )
        for x in none:
            lines.append(f"  no new host: {x.atom} (written on {x.written})")
        for x in one:
            lines.append(f"  one new host: {x.atom}: {x.new[0]}")
        if verbose:
            for x in t.rules:
                lines.append(f"  rule {x.atom}: new {len(x.new)} {', '.join(x.new[:5])}")
            for x in t.in_stems:
                lines.append(f"  in stems {x.atom} (written on {x.written})")
            for lexeme in t.closed:
                lines.append(f"  closed {lexeme}")
            for atom in t.closed_own:
                lines.append(f"  closed own {atom}")
            for lexeme in t.lexemes:
                lines.append(f"  lexeme {lexeme}")
            for atom in t.own:
                lines.append(f"  own {atom}")
    return lines
