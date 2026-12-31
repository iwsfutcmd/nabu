"""The gate (ADR 0173): what each track's reserve pool must hold (`measure`, step 1: `nabu gates`
reports it), and what each gate sentence of a pool tests (`analyse`, step 2: the compiler ships it
as the sentence's `tests` and lints the pool, nabu.compiler.gates).

The gate is how a learner finishes learning an atom, a rule's or a lexeme's: a sentence they
have never seen, produced from its meaning and, separately, another understood. A pass shows
the sentence, so each pass uses one up for that learner: a track's pool holds at least one
sentence per target, per direction the course's facets ask, per pass (`GATE.passes`, 1 to
begin with).

Targets, per track, from the atoms report (nabu.atoms):

- **A rule's atoms**: an allomorph of a bound lexeme, a rule's branch, a spelling or reading rule's
  atom, wherever the track can teach it; an allomorph or branch only once the track's lessons or
  stories write it on some word (one they never write is the rules' debt, issue #359). Its gate
  stands on a host the learner has never seen it on: a *new host* is one the track's paradigms take
  it on (askable) that no lesson or story of the track writes with it. An atom with none cannot be
  gated until the course gains a word (ADR 0172 §1a); one with a single one has no other for a
  retry. A spelling or reading atom's new host is a *new site* (the report's `fresh`): a form of a
  word the track teaches that no text of the track writes (a new ending), in which the atom falls on
  a place none of the word's written forms had it (REVIEW). A stem's own letters belong to its
  lexeme: an atom no unseen form gives a site waits with the lexemes.
- **A bound lexeme of one form** (`affix`: chg's ablative, uz's -chi): used productively, so
  gated as an atom is, on a new host (a word its paradigms merge it onto that no text of the
  track writes with it).
- A rule's atom whose every host is one lexeme, or a derived word (a composite with a word among
  its parts, ADR 0170: never a verb, a root in its Form, #616), is those lexemes' own: no new
  host can be found for it, since each is learned whole. So is a rule, allomorph or bound lexeme
  whose every host is closed-class (yue's plural 哋); and an atom one word's entry states as its
  own (`quirks`: hbo's divine name), or each of the words that take it (ben and shem).
- An ending that writes nothing (core's `silent`), on words that never stand without it, is no
  target: nothing shows it and nothing is chosen (hbo's plural of mayim, which has no singular).
- **A lexeme's atoms** (ADR 0173 §5): each lexeme the track introduces, zeros left out (never
  asked alone, ADR 0159) and bound lexemes (above); and a base's own allomorphs (chg män's
  meṉ-). Its gate needs no new host, only a sentence never seen. The closed-class ones
  (language.yaml's `closed`) are in the first pool; the open-class ones are set aside until the
  composer (the owner, 2026-12-10), and until then a part with no gate stands at ready.

Nothing here realises or spells: the atoms report asked core."""

from __future__ import annotations

from collections import Counter, defaultdict
from collections.abc import Mapping, Sequence
from dataclasses import dataclass, field
from typing import Any, cast

from nabu.atoms import (
    MAIN,
    Hosts,
    Report,
    base_of,
    letter_of,
    reading_atom,
    shown_only,
    step_id,
    token_base,
)
from nabu.corecli import CoreCli
from nabu.forms import TokenCheck, TokenReport
from nabu.schema.models import BundleLexicon, BundleUnit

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
        # A gap is written on no word here either (chg's ezafe on a noun not marked as taking it).
        elif atom not in r.gaps:
            own_atoms[lexeme].append(atom)
    # A lexeme with one form left where it has any is that form: the lexeme's own gate asks it.
    for lexeme in {a.split("|", 1)[0] for a in r.gaps}:
        if len(own_atoms.get(lexeme, [])) == 1:
            del own_atoms[lexeme]
    # A rule whose every host in the course is closed-class, or one lexeme, is no rule a learner
    # can carry to a word never seen with it: it is those lexemes' own (the fleeting n of ul, bu,
    # män and sän; su's fleeting y), gated with a closed lexeme, set aside with an open one.
    # So is one taken only inside derived words (ADR 0170: composites, each learned whole as a
    # lexeme of its own, its form what its parts make): jv's suffix vowel (nukokaké, nunggoni).
    # A root in a Form (hbo's verbs, apc's) is no derived word: none of its parts is a word, with a
    # part of speech, so its rules are gated as any verb's (#616, the owner on #30).
    word = {str(lx.id) for lx in lexicon.lexemes if lx.pos}
    derived = {
        str(lx.id) for lx in lexicon.lexemes if lx.madeOf and any(str(m) in word for m in lx.madeOf)
    }
    # So is a bound lexeme's allomorph whose every host is closed-class (uz's -ni and -ning after
    # men and sen: meni, mening), gated with those lexemes.
    out: list[Track] = []
    for track in r.tracks:
        t = Track(track)
        for kind, by_atom in r.atoms.items():
            for atom in sorted(by_atom):
                if kind == "allomorph" and atom.split("|", 1)[0] not in bound:
                    continue
                # A gap (a `none` allomorph: jv's voices before lunga) is written on no word.
                if kind == "allomorph" and atom in r.gaps:
                    continue
                if not r.reachable(kind, atom, track):
                    continue
                # An allomorph or rule branch the track's lessons and stories write on no word is
                # the rules' debt (`nabu atoms`), never a gate's: a gate stands where the track
                # has written every atom it takes (issue #359: grc's neuter nom/acc cells, the
                # participle endings no lesson writes).
                if kind in ("allomorph", "rule"):
                    seen = by_atom[atom].get(track)
                    if seen is None or not (seen.written or seen.stories):
                        continue
                every = r.hosts_of(kind, atom) if kind in ("rule", "allomorph") else set[str]()
                if r.closed_own(kind, atom):
                    if every & r.introduced.get(track, set()):
                        t.closed_own.append(atom)
                    continue
                # So is what a word's entry states as its own (`quirks`), a reading's or a
                # spelling's too: it goes with that word, whatever forms of it are unwritten.
                if r.quirk(kind, atom):
                    if kind in ("spell", "reading"):
                        written = len((by_atom[atom].get(track) or Hosts()).written)
                        t.in_stems.append(RuleTarget(kind, atom, [], written))
                    else:
                        t.own.append(atom)
                    continue
                if kind == "rule" and (len(every) == 1 or (every and every <= derived)):
                    t.own.append(atom)
                    continue
                # An ending that writes nothing, on words that never stand without it, asks nothing
                # (hbo's plural of mayim and panim, which have no singular): no gate. Where one
                # word taking it has a form without it (elohim, God or gods), it is that word's.
                if kind == "allomorph" and every and not (every := r.choosers(atom)):
                    continue
                # So is a bound lexeme's allomorph that one lexeme alone takes (apc's -ki after
                # the b of shu biki?, #247: the owner, 2026-12-19, an atom Lebanese writes on one
                # word stays that word's own), set aside with it as a rule of one word is.
                if kind == "allomorph" and len(every) == 1:
                    t.own.append(atom)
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
                # A bound lexeme whose every host is closed-class (yue's plural 哋 on 我, 你,
                # 佢) is those lexemes' own, as such a rule or allomorph is: gated anywhere.
                every: set[str] = set[str]().union(
                    *(
                        h.askable | set(h.written) | set(h.stories)
                        for h in r.affixes.get(lexeme, {}).values()
                    )
                )
                if every and every <= r.closed:
                    t.closed_own.append(lexeme)
                    continue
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


# ---------------------------------------------------------------- the pool's analysis (§6, §7)


@dataclass
class Found:
    """One thing a gate sentence tests (the bundle's `BundleGateTest`)."""

    target: str
    kind: str
    host: str | None = None
    ready: list[str] = field(default_factory=lambda: [])


@dataclass
class GateSentence:
    id: str
    track: str
    production: bool
    tests: list[Found]
    #: Every gated target the sentence takes, tested or not: each must be learned (§6).
    involved: set[str]
    #: Each with the word it stands on (the base of its token): what the bundle ships as `atoms`.
    pairs: set[tuple[str, str]] = field(default_factory=lambda: set())
    #: Where its node stands in its track's lesson order (ADR 0181: cycles read in course order).
    position: int = 0


@dataclass
class Analysis:
    gates: list[GateSentence]
    #: (track, target, gate sentences matched to it, each serving one gate, how many it needs).
    missing: list[tuple[str, str, int, int]]
    #: (track, target): no gate of it can open while every other part must be learned.
    circular: list[tuple[str, str]]


def _targets(t: Track) -> dict[str, str]:
    out = {x.atom: x.kind for x in t.rules}
    out.update({lexeme: "closed" for lexeme in t.closed})
    out.update({atom: "own" for atom in t.closed_own})
    return out


def _seen_on(h: Hosts | None, host: str) -> bool:
    return h is not None and (host in h.written or host in h.stories)


def analyse(
    r: Report,
    needs: Needs,
    tokens: TokenReport,
    units: list[BundleUnit],
    cli: CoreCli,
    schemes: Mapping[str, str],
) -> Analysis:
    """What each gate sentence tests, what may stand at ready, and what the pool lacks.

    A sentence tests a target where its tokens take it as a gate must: a rule's atom or a bound
    lexeme on a host the track's texts never write with it; a spelling's or reading's atom at
    more places in its host's form than any written form of that host had it (a new site); a
    closed-class lexeme or its own allomorph anywhere. Every other target the sentence takes must
    be learned; the targets no gate can open while that holds (cycles) are found by a fixed
    point over the pool, and each of their gates lets the other stuck targets stand at ready."""
    targets = {t.track: _targets(t) for t in needs.tracks}
    shown = shown_only()
    checks: dict[str, list[TokenCheck]] = defaultdict(list)
    for c in tokens.checks:
        checks[c.site.item.split("#", 1)[0]].append(c)
    gates: list[GateSentence] = []
    asks: list[tuple[int, str, dict[str, Any]]] = []
    # Each node's place in its track's lesson order (units in path order, nodes in unit order).
    position: dict[str, int] = {}
    placed: Counter[str] = Counter()
    for u in units:
        track = str(u.track) if u.track else MAIN
        for node in u.nodes:
            position[str(node.id)] = placed[track]
            placed[track] += 1
    for u in units:
        track = str(u.track) if u.track else MAIN
        mine = targets.get(track, {})
        for s in u.gates or []:
            found: dict[str, Found] = {}
            involved: set[str] = set()
            pairs: set[tuple[str, str]] = set()
            on: list[str] = [""]

            def take(
                target: str,
                host: str | None,
                new: bool,
                mine: dict[str, str] = mine,
                found: dict[str, Found] = found,
                involved: set[str] = involved,
                pairs: set[tuple[str, str]] = pairs,
                on: list[str] = on,
            ) -> None:
                kind = mine.get(target)
                if kind is None:
                    return
                involved.add(target)
                pairs.add((target, on[0]))
                if new and target not in found:
                    found[target] = Found(target, kind, host)

            for c in checks.get(s.id, []):
                base = base_of(c.site.written)
                if base is None:
                    continue
                host = str(base["lexeme"])
                on[0] = host
                for atom in c.allomorphs:
                    own = atom.split("|", 1)[0] not in r.bound or mine.get(atom) == "own"
                    hosts = r.atoms.get("allomorph", {}).get(atom, {}).get(track)
                    take(atom, None if own else host, own or not _seen_on(hosts, host))
                for step in c.steps:
                    atom = step_id(step)
                    hosts = r.atoms.get("rule", {}).get(atom, {}).get(track)
                    own = mine.get(atom) == "own"
                    take(atom, None if own else host, own or not _seen_on(hosts, host))
                for spelling in c.spellings:
                    if spelling.where in shown:
                        continue
                    for atom, n in Counter(spelling.atoms).items():
                        seen = r.seen_counts.get((track, host, atom), 0)
                        take(atom, host, n > seen)
                for w in c.site.merged or c.site.written:
                    m = str(w["lexeme"])
                    if m == host or m in r.bound:
                        if m != host:
                            own = mine.get(m) == "own"
                            seen = _seen_on(r.affixes.get(m, {}).get(track), host)
                            take(m, None if own else host, own or not seen)
                        continue
                    take(m, None, True)
                take(host, None, True)
            n = len(gates)
            gates.append(
                GateSentence(
                    s.id, track, bool(s.production), [], involved, pairs, position.get(s.node, 0)
                )
            )
            gates[-1].tests = list(found.values())
            # Readings at new sites: the sentence's pinned readings against their spellings.
            for orth, form in s.forms.items():
                for token in form.text.model_dump(mode="json", by_alias=True)["tokens"]:
                    host_id = token_base(token)
                    for scheme, reading in cast(
                        dict[str, Any], token.get("readings") or {}
                    ).items():
                        if schemes.get(scheme) == orth and host_id is not None:
                            asks.append(
                                (
                                    n,
                                    host_id,
                                    {
                                        "op": "reading-spells",
                                        "scheme": scheme,
                                        "reading": str(reading),
                                        "spelling": str(token["surface"]),
                                    },
                                )
                            )
    answers = cli.batch([a for *_, a in asks]) if asks else []
    for (n, host, ask), sites in zip(asks, answers, strict=True):
        g = gates[n]
        mine = targets.get(g.track, {})
        counts = Counter[str]()
        for site in cast(list[dict[str, Any]], sites or []):
            scheme = str(ask["scheme"])
            letter = letter_of(str(site["written"]), r.shapes.get(scheme, {}))
            if len(r.open_says.get((scheme, letter), set())) < 2:
                continue
            counts[reading_atom(scheme, letter, site)] += 1
        for atom, k in counts.items():
            if atom not in mine:
                continue
            g.involved.add(atom)
            g.pairs.add((atom, host))
            if k > r.seen_counts.get((g.track, host, atom), 0) and all(
                f.target != atom for f in g.tests
            ):
                g.tests.append(Found(atom, mine[atom], host))
    return _settle(gates, needs, targets)


def _unmatched(
    gates: list[GateSentence], targets: list[str], directions: list[str]
) -> list[tuple[str, int, int]]:
    """The targets whose gates cannot all be given sentences of their own (§7): a passed gate
    shows its sentence, so a sentence serves one gate, one direction of one target, once. Each
    target needs a sentence per direction and pass, a production gate one that asks production;
    a maximum matching of those slots to the pool's sentences (augmenting paths) says which stay
    empty. Each such target with the sentences it got and the number it needs."""
    slots = [(t, d) for t in targets for d in directions for _ in range(PASSES)]
    testing: dict[str, list[int]] = defaultdict(list)
    for i, g in enumerate(gates):
        for f in g.tests:
            testing[f.target].append(i)
    fits = [[i for i in testing[t] if d != "production" or gates[i].production] for t, d in slots]
    held: dict[int, int] = {}  # sentence -> slot
    for slot in range(len(slots)):
        came: dict[int, int | None] = {}  # sentence reached -> the sentence before it on the path
        frontier = [(i, None) for i in fits[slot]]
        end: int | None = None
        while frontier and end is None:
            nxt: list[tuple[int, int | None]] = []
            for i, before in frontier:
                if i in came:
                    continue
                came[i] = before
                if i not in held:
                    end = i
                    break
                nxt += [(j, i) for j in fits[held[i]] if j not in came]
            frontier = nxt
        # The path back from the free sentence: each on it takes the slot the one before it held.
        at = end
        while at is not None:
            before = came[at]
            held[at] = slot if before is None else held[before]
            at = before
    got = Counter(slots[k][0] for k in held.values())
    need = len(directions) * PASSES
    return [(t, got[t], need) for t in targets if got[t] < need]


def _learnable(
    gates: Sequence[GateSentence], gated: set[str], start: set[str] | None = None
) -> set[str]:
    """The targets these gates can open, by a fixed point from `start` (what fewer of them
    could open already): a gate opens its target once every other gated target its sentence
    takes is learnable."""
    testing: dict[str, list[GateSentence]] = defaultdict(list)
    for g in gates:
        for f in g.tests:
            testing[f.target].append(g)
    learnable: set[str] = set(start or ())
    changed = True
    while changed:
        changed = False
        for target in sorted(set(testing) - learnable):
            if any((g.involved & gated) - {target} <= learnable for g in testing[target]):
                learnable.add(target)
                changed = True
    return learnable


def _settle(
    gates: list[GateSentence], needs: Needs, targets: Mapping[str, Mapping[str, str]]
) -> Analysis:
    """The cycles (§6, read in course order: ADR 0181), then what the pool lacks (§7).

    A target is stuck at a node when no gate on or before that node can open it; each test of a
    gate there lists the stuck targets its sentence takes (`ready`), which may stand at ready.
    The cycles reported (`gate.circular`) are the whole pool's: no gate anywhere opens them."""
    circular: list[tuple[str, str]] = []
    for track in targets:
        mine = [g for g in gates if g.track == track]
        gated = {f.target for g in mine for f in g.tests}
        circular += [(track, t) for t in sorted(gated - _learnable(mine, gated))]
        stuck_at: dict[int, set[str]] = {}
        learnable: set[str] = set()
        for at in sorted({g.position for g in mine}):
            before = [g for g in mine if g.position <= at]
            learnable = _learnable(before, gated, learnable)
            stuck_at[at] = gated - learnable
        for g in mine:
            for f in g.tests:
                f.ready = sorted((g.involved & stuck_at[g.position]) - {f.target})
    missing: list[tuple[str, str, int, int]] = []
    if gates:
        for track, mine in targets.items():
            on = [g for g in gates if g.track == track]
            missing += [(track, *m) for m in _unmatched(on, sorted(mine), needs.directions)]
    return Analysis(gates, missing, circular)
