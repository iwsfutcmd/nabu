"""Release builds (ADR 0073): a course as learners outside the demo get it, with only what a
reviewer has signed off (ADR 0072).

`nabu build --release` keeps the sentences, stories and roleplay scenarios whose provenance is
reviewed or published (generated drills are reviewed by construction), and then:

- **Nodes:** a lesson or convert node keeps its reviewed sentences, and goes when none is left; a
  story node goes with its story; a practice node stays while its unit keeps a lesson or it keeps
  reviewed sentences of its own (generated drills, issue #197); a scenario stays while the node it
  follows does.
- **Script tracks** (ADR 0073's amendment, D51): an alphabet node stays, with its letters, which
  are the profile's. It keeps the lexemes its reviewed sentences or stories use; with none, it
  teaches its letters alone. Tracks, like drills, go along with reviewed content: with nothing
  reviewed there is no release.
- **Composed sentences** (ADR 0171, the owner's rulings of 2026-12-15): by the kind of their swap.
  A grammatical one (a subject swapped, its head made again) goes with the sentence it was made
  from, unread. A lexical one (`lexicalSwaps`: another lexeme in a word's place) goes with it only
  while the course's read sample holds (courses/<id>/composed-review.yaml, which `nabu review
  apply` and `nabu review reject` write; ADR 0184): at least 20 of its sign-offs are lexical swaps
  still composed as they were read (an entry composed otherwise now is dropped, not counted), and
  no rejection is still composed as it was read; else none does.
- **Units:** a unit with no node left goes.
- **The lexicon:** the lexemes the kept units name (a node's, a token's, an alphabet's).
- **Media:** only the clips of what is kept (sentences, story lines, kept lexemes), and the
  pictures of kept lexemes.
- **The manifest** says `release: true`; its provenance and license counts are of what is kept.

The demo's bundles (pnpm bundles) stay full builds: drafts are what reviewers read.
"""

from __future__ import annotations

from dataclasses import dataclass, field, replace

from nabu.compiler.build import Compiled
from nabu.compiler.counts import add_count
from nabu.items import Content, iter_items
from nabu.lexicon import LEXEME
from nabu.provenance import signed_off
from nabu.review import sample_of
from nabu.schema.models import BundleNode, BundleUnit, Provenance


@dataclass
class ReleaseReport:
    kept: dict[str, int] = field(default_factory=lambda: {})
    dropped: dict[str, int] = field(default_factory=lambda: {})
    #: Sign-offs of the course's read sample of composed sentences that the build no longer
    #: composes as they were read: dropped, not counted toward the minimum.
    stale: list[str] = field(default_factory=lambda: [])
    #: Lexical sign-offs that still count, and the rejections still composed as they were read.
    signed: int = 0
    rejected: list[str] = field(default_factory=lambda: [])
    #: Whether the course's lexical swaps ship.
    lexical: bool = False


def _reviewed(provenance: Provenance | None) -> bool:
    return signed_off(provenance.status if provenance is not None else None)


def _count(table: dict[str, int], key: str, by: int = 1) -> None:
    table[key] = table.get(key, 0) + by


def _nodes(
    unit: BundleUnit, sentences: set[str], stories: set[str], own: set[str]
) -> list[BundleNode]:
    """The unit's nodes that keep content: lessons and convert nodes with a kept sentence, story
    nodes with their story, alphabet nodes, and practice nodes while a lesson stays or while they
    keep sentences of their own (`own`: the nodes kept sentences name)."""
    nodes: list[BundleNode] = []
    for node in unit.nodes:
        if node.alphabet is not None:
            nodes.append(node)  # its lexemes are chosen once the units are (_alphabet_lexemes)
        elif node.kind in ("lesson", "script"):
            node = node.model_copy(
                update={"sentences": [s for s in node.sentences if s in sentences]}
            )
            if node.sentences:
                nodes.append(node)
        elif node.kind == "story":
            if node.id in stories:
                nodes.append(node)
        else:
            nodes.append(node)
    lessons = [n for n in nodes if n.kind in ("lesson", "script") and n.alphabet is None]
    return [n for n in nodes if n.kind in ("lesson", "script", "story") or lessons or n.id in own]


def _alphabet_lexemes(unit: BundleUnit, kept: set[str], report: ReleaseReport) -> BundleUnit:
    """The unit with each alphabet node's lexemes cut to those in `kept`."""
    if all(n.alphabet is None for n in unit.nodes):
        return unit
    nodes: list[BundleNode] = []
    for node in unit.nodes:
        if node.alphabet is None:
            nodes.append(node)
            continue
        lexemes = [w for w in node.alphabet.lexemes if str(w.id) in kept]
        _count(report.kept, "alphabet words", len(lexemes))
        _count(report.dropped, "alphabet words", len(node.alphabet.lexemes) - len(lexemes))
        alphabet = node.alphabet.model_copy(update={"lexemes": lexemes})
        nodes.append(node.model_copy(update={"alphabet": alphabet}))
    return unit.model_copy(update={"nodes": nodes})


def _named(units: list[BundleUnit]) -> set[str]:
    """The lexemes the units name: those a node introduces or reinforces, a sentence or a story
    writes, or an alphabet node practises."""
    out: set[str] = set()
    for unit in units:
        for node in unit.nodes:
            out.update(str(t) for t in [*node.introduces, *node.reinforces])
            if node.alphabet is not None:
                out.update(str(w.id) for w in node.alphabet.lexemes)
        for s in unit.sentences:
            out.update(str(part).partition("|")[0] for part in s.parts)
        for story in unit.stories or []:
            out.update(str(part).partition("|")[0] for part in story.parts)
            for step in story.steps:
                for option in (step.line.options or []) if step.line is not None else []:
                    for text in option.values():
                        for t in text.tokens:
                            out.update(str(part.lexeme) for part in t.lexemes or [])
    return {name for name in out if name.startswith(LEXEME)}


def release(compiled: Compiled) -> tuple[Compiled, ReleaseReport]:
    """The compiled course with only reviewed content; the original is left as it was. With
    nothing reviewed, it has no units."""
    report = ReleaseReport()
    # A lexical swap ships only once a read sample of the course's has been signed off.
    sample = sample_of(compiled.composed_review, compiled.units)
    report.stale = sample.stale
    report.signed = len(sample.lexical)
    report.rejected = sample.rejected
    report.lexical = sample.holds
    # What each unit keeps is counted once the unit is known to ship: a unit that goes drops it.
    parts: list[tuple[BundleUnit, list[BundleNode], dict[str, int]]] = []
    for unit in compiled.units:
        kept = [s for s in unit.sentences if _reviewed(s.provenance)]
        stories = [s for s in unit.stories or [] if _reviewed(s.provenance)]
        mine: dict[str, int] = {}
        nodes = _nodes(
            unit, {s.id for s in kept}, {s.node for s in stories}, {s.node for s in kept}
        )
        # A gate sentence (ADR 0173) ships reviewed, on a node that ships.
        on = {n.id for n in nodes}
        gates = [s for s in unit.gates or [] if _reviewed(s.provenance) and s.node in on]
        _count(mine, "gates", len(gates))
        _count(report.dropped, "gates", len(unit.gates or []) - len(gates))
        _count(mine, "sentences", len(kept))
        _count(report.dropped, "sentences", len(unit.sentences) - len(kept))
        _count(mine, "stories", len(stories))
        _count(report.dropped, "stories", len(unit.stories or []) - len(stories))
        update: dict[str, object] = {"sentences": kept, "nodes": nodes}
        if unit.stories is not None:
            update["stories"] = stories
        if unit.gates is not None:
            update["gates"] = gates or None
        if unit.composed is not None:
            # A composed sentence goes with the sentence it was made from: a grammatical swap read
            # by a person or not (ADR 0171: the owner, 2026-12-08, "we're still very alpha"), a
            # lexical one once the course's sample of them is signed off (2026-12-15).
            ids = {s.id for s in kept}
            for kind in ("grammatical", "lexical"):
                of_kind = [c for c in unit.composed if c.swap.kind == kind]
                if kind == "lexical" and not sample.holds:
                    kept_of_kind = 0
                else:
                    kept_of_kind = sum(1 for c in of_kind if c.from_ in ids)
                _count(mine, f"composed ({kind})", kept_of_kind)
                _count(report.dropped, f"composed ({kind})", len(of_kind) - kept_of_kind)
            composed = [
                c
                for c in unit.composed
                if c.from_ in ids and (c.swap.kind == "grammatical" or sample.holds)
            ]
            update["composed"] = composed or None
        parts.append((unit.model_copy(update=update), nodes, mine))
    # Script tracks and drills go along with reviewed content: alone, they make no release.
    reviewed = any(
        n.alphabet is None and n.kind != "practice" for _, nodes, _ in parts for n in nodes
    )
    units: list[BundleUnit] = []
    for unit, nodes, mine in parts:
        if not nodes or not reviewed:
            for key, n in mine.items():
                _count(report.dropped, key, n)
            _count(report.dropped, "units")
            _count(report.dropped, "scenarios", len(unit.scenarios or []))
            continue
        units.append(unit)
        for key, n in mine.items():
            _count(report.kept, key, n)
        _count(report.kept, "units")
    # An alphabet node's lexemes: those reviewed content uses.
    used = {str(part) for u in units for s in u.sentences for part in s.parts}
    used |= {str(part) for u in units for s in u.stories or [] for part in s.parts}
    units = [_alphabet_lexemes(u, used, report) for u in units]
    # A scenario follows a lesson or story node, of any unit: it stays while that node does.
    kept_nodes = {n.id for u in units for n in u.nodes}
    for i, unit in enumerate(units):
        if unit.scenarios is None:
            continue
        scenarios = [s for s in unit.scenarios if _reviewed(s.provenance) and s.after in kept_nodes]
        units[i] = unit.model_copy(update={"scenarios": scenarios})
        _count(report.kept, "scenarios", len(scenarios))
        _count(report.dropped, "scenarios", len(unit.scenarios) - len(scenarios))
    # The lexicon: the lexemes the kept units name.
    named = _named(units)
    lexemes = [lexeme for lexeme in compiled.lexicon.lexemes if str(lexeme.id) in named]
    lexicon = compiled.lexicon.model_copy(update={"lexemes": lexemes})
    # What a kept unit has (its sentences, its stories' lines, its lexemes) keeps its clips.
    items = {item.id for item in iter_items(Content(units, lexicon))}
    images = {lexeme.image for lexeme in lexemes if lexeme.image}
    audio_items = {k: v for k, v in compiled.audio_items.items() if k in items}
    files = {clip.path for item in audio_items.values() for clip in item.values()}
    # The summary counts sentences, stories, quoted lines and clips by item id, images by their
    # bundle path.
    items |= {s.id for u in units for s in [*(u.gates or []), *(u.stories or [])]}
    counted = [c for c in compiled.counted if c.item in items or c.item in images]
    licenses: dict[str, int] = {}
    provenance: dict[str, int] = {}
    for c in counted:
        add_count(licenses, provenance, c)
    out = replace(
        compiled,
        units=units,
        lexicon=lexicon,
        provenance=provenance,
        licenses=licenses,
        counted=counted,
        images={k: v for k, v in compiled.images.items() if k in images},
        audio_items=audio_items,
        audio_files={k: v for k, v in compiled.audio_files.items() if k in files},
    )
    return out, report
