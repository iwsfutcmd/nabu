"""Where each sentence uses the rules of phrases (ADR 0172, amendment of 2026-12-30): each form's
`phrases`, for the memories a learner's answers build of them (core `replayAtoms`).

Core reads them off a form's words and heads (`phrase-atoms`). A composed sentence stands on its
source's heads, with the words the composer made in place of the source's.

And which of them a gate sentence tests (its `tests` of kind `phrase`): a rule its track's lessons
write (with more than one value, where it has values), on two words that no lesson, story or
composed sentence of the track puts together so. Of several in one sentence, one whose noun does
not show its own value first, for that is the one a rhyme does not pass."""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Mapping, Sequence
from typing import TYPE_CHECKING, Any, cast

from nabu.forms import language_args
from nabu.heads import heads_of, place, words_of
from nabu.phrases import Pair, pair_of, teaches, told_apart, value_of, where_of
from nabu.schema.models import (
    BundleComposed,
    BundleGateTest,
    BundlePhrase,
    BundleSentence,
    BundleUnit,
    TaggedText,
)

if TYPE_CHECKING:
    from nabu.compiler.build import Compiled, Ctx

#: (item, orthography) → where it uses each rule.
Uses = Mapping[tuple[str, str], list[BundlePhrase]]


def phrases_into(ctx: Ctx, compiled: Compiled) -> None:
    """Each sentence, gate sentence and composed sentence with the uses it makes of its language's
    rules of phrases, in every orthography; nothing for a language that states none."""
    report = compiled.tokens
    if report is None or not report.lang.declared.phrase:
        return
    texts: dict[tuple[str, str], TaggedText] = {}
    composed: dict[tuple[str, str], list[BundleComposed]] = {}
    for unit in compiled.units:
        for s in [*unit.sentences, *(unit.gates or []), *(unit.composed or [])]:
            for orth, form in s.forms.items():
                texts[(str(s.id), orth)] = form.text
                if isinstance(s, BundleComposed):
                    composed.setdefault((str(s.from_), orth), []).append(s)
    where = where_of(compiled.units)
    asked: list[tuple[str, str]] = []
    words: list[list[dict[str, Any]]] = []
    for orth, found in compiled.found.items():
        for f in place(report, found, ctx.cli):
            if f.item.split("#", 1)[0] not in where:
                continue
            its = words_of(f.sites, heads_of(f))
            asked.append((f.item, orth))
            words.append(its)
            for c in composed.get((f.item, orth), []):
                put = compiled.composed_words[(str(c.id), orth)]
                asked.append((str(c.id), orth))
                words.append(
                    [w if w["n"] not in put else {**w, "lexemes": put[w["n"]]} for w in its]
                )
    source = language_args(report.lang)
    made = ctx.cli.batch(
        [{"op": "phrase-atoms", **source, "words": w, "spellings": False} for w in words]
    )
    uses: dict[tuple[str, str], list[BundlePhrase]] = {}
    pairs: dict[str, list[_Found]] = defaultdict(list)
    for key, its, atoms in zip(asked, words, made, strict=True):
        for a in cast(list[dict[str, Any]], atoms):
            pair = pair_of(its[int(a["n"]) - 1]["lexemes"], its[int(a["with"]) - 1]["lexemes"])
            if pair is not None:
                pairs[key[0]].append((str(a["atom"]), pair, value_of(a), a.get("noun")))
        if key not in texts:  # a story's line: its pairs are seen, and it ships no uses
            continue
        # Word n of a form is its nth token that writes a lexeme.
        at = [k for k, t in enumerate(texts[key].tokens) if t.lexemes]
        if atoms and len(at) == len(its):
            uses[key] = [_use(a, at) for a in cast(list[dict[str, Any]], atoms)]
    tests = _tests(pairs, where, compiled.units)
    compiled.units = [_with(u, uses, tests) for u in compiled.units]


#: A use of a rule: the rule, the two words, the value and what the noun shows of its own.
_Found = tuple[str, Pair, str | None, str | None]


def _tests(
    pairs: Mapping[str, Sequence[_Found]],
    where: Mapping[str, tuple[str, str]],
    units: Sequence[BundleUnit],
) -> dict[str, list[BundleGateTest]]:
    """What each gate sentence asked in production tests of the rules of phrases."""
    taught: dict[tuple[str, str], set[str]] = defaultdict(set)
    seen: set[tuple[str, str, Pair]] = set()
    for item, found in pairs.items():
        track, kind = where[item.split("#", 1)[0]]
        for atom, pair, value, _ in found:
            if kind == "gate":
                continue
            seen.add((track, atom, pair))
            if kind == "lesson":
                taught[(track, atom)] |= set() if value is None else {value}
    out: dict[str, list[BundleGateTest]] = {}
    for unit in units:
        for s in unit.gates or []:
            item = str(s.id)
            if not s.production or item not in pairs:
                continue
            track = where[item][0]
            tests: dict[str, BundleGateTest] = {}
            for atom, pair, *_ in sorted(pairs[item], key=lambda f: not told_apart(f[3])):
                values = taught.get((track, atom))
                if atom in tests or values is None or not teaches(values):
                    continue
                if (track, atom, pair) not in seen:
                    tests[atom] = BundleGateTest.model_validate(
                        {"target": atom, "kind": "phrase", "host": pair[0], "with": pair[1]}
                    )
            if tests:
                out[item] = [tests[atom] for atom in sorted(tests)]
    return out


def _use(atom: Mapping[str, Any], at: Sequence[int]) -> BundlePhrase:
    """Core's atom, its words by their tokens."""
    return BundlePhrase.model_validate(
        {
            "atom": atom["atom"],
            "shows": at[int(atom["n"]) - 1],
            "decides": at[int(atom["with"]) - 1],
            **{
                k: atom[k]
                for k in ("feature", "value", "meaning", "noun")
                if atom.get(k) is not None
            },
        }
    )


def _with(unit: BundleUnit, uses: Uses, tests: Mapping[str, list[BundleGateTest]]) -> BundleUnit:
    return unit.model_copy(
        update={
            "sentences": [_using(s, uses) for s in unit.sentences],
            **(
                {"gates": [_testing(_using(s, uses), tests) for s in unit.gates]}
                if unit.gates
                else {}
            ),
            **({"composed": [_using(s, uses) for s in unit.composed]} if unit.composed else {}),
        }
    )


def _testing(s: BundleSentence, tests: Mapping[str, list[BundleGateTest]]) -> BundleSentence:
    more = tests.get(str(s.id))
    return s if more is None else s.model_copy(update={"tests": [*(s.tests or []), *more]})


def _using[S: (BundleSentence, BundleComposed)](s: S, uses: Uses) -> S:
    forms = {
        orth: form.model_copy(update={"phrases": uses.get((str(s.id), orth))})
        for orth, form in s.forms.items()
    }
    return s.model_copy(update={"forms": forms})
