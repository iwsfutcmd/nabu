"""Sentences composed from a course's own (step 2 of recombination: docs/rules/chg.md, "Composed
sentences"; the owner's rulings of 2026-12-07 and 2026-12-08).

A composed sentence is a course sentence with one word put in another's place, its head made again
by the one merge across words: a subject swapped (män kättim → ular kättilär). Core does it all
(core-cli `find-heads` for the relations, `phrase-swaps` for each lexeme that can stand in the
word's place and the phrase the merge then makes, `spell` for each word that changed); this module
puts the spelled words back into the sentence's text and says what a learner would need to have
been taught at the sentence's place. Nothing here realises, spells or matches. A composed sentence
is grammatical by the rules; whether it is sensible is not asked (absurd ones are welcome).
"""

from __future__ import annotations

from collections import Counter
from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass, field
from typing import Any, cast

from nabu.corecli import CoreCli
from nabu.forms import Site, TokenReport, language_args
from nabu.heads import FormHeads, find, word_of
from nabu.schema import OrthographyProfile
from nabu.schema.models import BundleLexicon, BundleUnit
from nabu.schemes import schemes


@dataclass(frozen=True)
class ComposedToken:
    """A word of a composed sentence that is not the course's: its surface, the lexemes it writes
    (base first marked), and its readings in each scheme whose Latin orthography spells forms."""

    n: int
    surface: str
    lexemes: list[dict[str, Any]]
    readings: dict[str, str] = field(default_factory=lambda: {})


@dataclass(frozen=True)
class Composed:
    """A course sentence with word `n`'s base `replaced` by `lexeme`: its text, the words that
    changed, and the lexemes it needs that are not taught at the sentence's place (none: a learner
    there could be asked it)."""

    item: str
    orth: str
    file: str
    line: int
    n: int
    replaced: str
    lexeme: str
    text: str
    changed: list[ComposedToken]
    untaught: list[str]
    #: The course's own sentence with this text, where it has one (no new sentence, then).
    authored: str | None = None
    #: Each changed word the course writes (the same lexemes) as core spells none of its ways:
    #: the course's surface, which it is written as, and core's (a spelling to look at).
    differs: list[tuple[str, list[str]]] = field(default_factory=lambda: [])


def _taught(units: Sequence[BundleUnit]) -> dict[str, tuple[str, set[str]]]:
    """Each sentence's node, and what its track has introduced up to and including that node."""
    out: dict[str, tuple[str, set[str]]] = {}
    seen: dict[str, set[str]] = {}
    for unit in units:
        track = str(unit.track or "main")
        taught = seen.setdefault(track, set())
        for node in unit.nodes:
            taught.update(str(i) for i in node.introduces or [])
            for sid in node.sentences or []:
                out[str(sid)] = (str(node.id), set(taught))
    return out


def _texts(units: Sequence[BundleUnit], orth: str) -> dict[str, list[tuple[str, str]]]:
    """Each sentence's tokens in `orth` as the bundle has them: (kind, surface)."""
    return {
        str(s.id): [(str(t.kind), str(t.surface)) for t in s.forms[orth].text.tokens]
        for unit in units
        for s in unit.sentences
        if orth in s.forms
    }


def _latin(
    orth_sites: Iterable[Site], profiles: Mapping[str, OrthographyProfile]
) -> dict[str, str]:
    """The schemes whose readings the form spells (their `latin` orthography states `spell`), by
    that orthography: chg's Schluessel."""
    used = {latin for site in orth_sites for latin, _ in site.readings}
    out: dict[str, str] = {}
    for sid, scheme in schemes().items():
        latin = None if scheme.latin is None else str(scheme.latin)
        profile = None if latin is None else profiles.get(latin)
        if latin in used and profile is not None and profile.spell is not None:
            out[latin] = sid
    return out


def _key(lexemes: Iterable[Mapping[str, Any]]) -> tuple[str, ...]:
    """A word's lexemes, whatever their order, with the values each chooses."""
    out: list[str] = []
    for w in lexemes:
        feats = cast(Mapping[str, str], w.get("feats") or {})
        out.append(f"{w['lexeme']}{sorted(feats.items())}")
    return tuple(sorted(out))


def _put(tokens: list[tuple[str, str]], sites: list[Site], words: Mapping[int, str]) -> str | None:
    """The sentence's text with word n written as `words[n]`: its lexical tokens are its sites in
    order (None where they do not line up)."""
    out: list[str] = []
    k = 0
    for kind, surface in tokens:
        if kind == "lexical" and k < len(sites) and sites[k].surface == surface:
            k += 1
            out.append(words.get(k, surface))
        elif kind == "lexical":
            return None
        else:
            out.append(surface)
    return "".join(out) if k == len(sites) else None


def compose(
    report: TokenReport,
    units: Sequence[BundleUnit],
    lexicon: BundleLexicon,
    orth: str,
    profiles: Mapping[str, OrthographyProfile],
    cli: CoreCli,
    forms: Sequence[FormHeads] | None = None,
) -> list[Composed]:
    """Every sentence of the course in `orth` with each found dependent swapped (`find-heads`,
    then `phrase-swaps`), spelled. Story lines are left as they are."""
    heads = list(find(report, orth, cli) if forms is None else forms)
    texts = _texts(units, orth)
    written = {"".join(t for _, t in tokens): sid for sid, tokens in texts.items()}
    taught = _taught(units)
    zeros = {str(x.id) for x in lexicon.lexemes if x.zero}
    source = language_args(report.lang)
    declared = report.lang.declared.notation
    notation: dict[str, Any] = (
        {"sets": {}}
        if declared is None
        else declared.model_dump(mode="json", by_alias=True, exclude_none=True)
    )
    latin = _latin((s for f in heads for s in f.sites), profiles)
    # How the course writes each word (its lexemes, whatever their order): surface and readings,
    # by how often. A composed word the course writes is written as the course writes it.
    course: dict[tuple[str, ...], Counter[tuple[str, tuple[tuple[str, str], ...]]]] = {}
    for check in report.checks:
        site = check.site
        if site.orth == orth:
            readings = tuple(sorted((latin[x], r) for x, r in site.readings if x in latin))
            course.setdefault(_key(site.merged or site.written), Counter())[
                (site.surface, readings)
            ] += 1
    asks: list[tuple[FormHeads, int, dict[str, Any]]] = []
    for f in heads:
        if f.error is not None or not f.found or f.item not in texts:
            continue
        joined = {r.n: r for r in f.found}
        words = [
            {
                **word_of(n, s),
                **({"head": joined[n].head, "rel": joined[n].rel} if n in joined else {}),
            }
            for n, s in enumerate(f.sites, 1)
        ]
        for r in f.found:
            ask = {"op": "phrase-swaps", **source, "words": words, "n": r.n, "spellings": False}
            asks.append((f, r.n, ask))
    swapped = cli.batch([a for _, _, a in asks])
    # Each changed word spelled in the orthography and in each Latin orthography its readings are.
    pending: list[tuple[FormHeads, int, str, str, list[dict[str, Any]], list[str]]] = []
    spells: list[dict[str, Any]] = []
    for (f, n, _), result in zip(asks, swapped, strict=True):
        if not result["ok"]:
            continue
        base = next(
            (str(w["lexeme"]) for w in word_of(n, f.sites[n - 1])["lexemes"] if w.get("base")),
            str(word_of(n, f.sites[n - 1])["lexemes"][0]["lexeme"]),
        )
        for swap in result["value"]:
            changed = [w for w in swap["words"] if w["n"] == n or w["added"] or w["removed"]]
            pending.append((f, n, base, str(swap["lexeme"]), changed, []))
            for w in changed:
                for profile in [orth, *latin]:
                    spells.append(
                        {
                            "op": "spell",
                            "profile": profile,
                            "notation": notation,
                            "form": w["realisation"]["form"],
                        }
                    )
    spelled = iter(cli.batch(spells))
    out: list[Composed] = []
    for f, n, base, lexeme, changed, _ in pending:
        tokens: list[ComposedToken] = []
        differs: list[tuple[str, list[str]]] = []
        for w in changed:
            got = next(spelled)
            ways = {str(got["spelling"]), *(str(x["spelling"]) for x in got["alternatives"])}
            surface = str(got["spelling"])
            readings = {latin[lat]: str(next(spelled)["spelling"]) for lat in latin}
            writes = course.get(_key(w["lexemes"]))
            if writes:
                (surface, pinned), _ = writes.most_common(1)[0]
                readings = {**readings, **dict(pinned)}
                if surface not in ways:
                    differs.append((surface, sorted(ways)))
            tokens.append(ComposedToken(int(w["n"]), surface, list(w["lexemes"]), readings))
        text = _put(texts[f.item], f.sites, {t.n: t.surface for t in tokens})
        if text is None:
            continue
        _node, known = taught.get(f.item, ("", set()))
        needed = [lexeme] + [str(a) for w in changed for a in w["added"]]
        untaught = sorted({x for x in needed if x not in known and x not in zeros})
        out.append(
            Composed(
                f.item,
                f.orth,
                f.file,
                f.line,
                n,
                base,
                lexeme,
                text,
                tokens,
                untaught,
                written.get(text),
                differs,
            )
        )
    return out


def format_report(composed: Sequence[Composed]) -> list[str]:
    """Counts, then each composed sentence as file:line, the item, the swap and its text; those a
    learner at the sentence's place could not yet be asked marked with what they lack."""
    new = [c for c in composed if c.authored is None]
    ready = [c for c in new if not c.untaught]
    items = {c.item for c in composed}
    texts = {c.text for c in ready}
    differs = sum(1 for c in composed if c.differs)
    lines = [
        f"{len(composed)} sentences composed from {len(items)}: {len(new)} not the course's own, "
        f"{len(ready)} of them taught at their place ({len(texts)} distinct); "
        f"{differs} with a word the course writes otherwise"
    ]
    for c in composed:
        short = c.lexeme.removeprefix("lexeme:")
        was = c.replaced.removeprefix("lexeme:")
        lack = (
            ""
            if not c.untaught
            else f"  (untaught: {', '.join(u.removeprefix('lexeme:') for u in c.untaught)})"
        )
        for here, there in c.differs:
            lack += f"  (the course writes {here}, core {' or '.join(there)})"
        if c.authored is not None:
            lack += f"  (the course's {c.authored})"
        readings = " ".join(r for t in c.changed for r in t.readings.values())
        lines.append(f"{c.file}:{c.line}: {c.item} {was} → {short}: {c.text} {readings}{lack}")
    return lines
