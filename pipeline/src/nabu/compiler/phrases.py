"""Where each sentence uses the rules of phrases (ADR 0172, amendment of 2026-12-30): each form's
`phrases`, for the memories a learner's answers build of them (core `replayAtoms`).

Core reads them off a form's words and heads (`phrase-atoms`). A composed sentence stands on its
source's heads, with the words the composer made in place of the source's."""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from typing import TYPE_CHECKING, Any, cast

from nabu.forms import language_args
from nabu.heads import heads_of, place, words_of
from nabu.schema.models import BundleComposed, BundlePhrase, BundleSentence, BundleUnit, TaggedText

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
    asked: list[tuple[str, str]] = []
    words: list[list[dict[str, Any]]] = []
    for orth, found in compiled.found.items():
        for f in place(report, found, ctx.cli):
            if (f.item, orth) not in texts:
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
    for key, its, atoms in zip(asked, words, made, strict=True):
        # Word n of a form is its nth token that writes a lexeme.
        at = [k for k, t in enumerate(texts[key].tokens) if t.lexemes]
        if atoms and len(at) == len(its):
            uses[key] = [_use(a, at) for a in cast(list[dict[str, Any]], atoms)]
    compiled.units = [_with(u, uses) for u in compiled.units]


def _use(atom: Mapping[str, Any], at: Sequence[int]) -> BundlePhrase:
    """Core's atom, its words by their tokens."""
    return BundlePhrase.model_validate(
        {
            "atom": atom["atom"],
            "shows": at[int(atom["n"]) - 1],
            "decides": at[int(atom["with"]) - 1],
            **{k: atom[k] for k in ("feature", "value", "noun") if atom.get(k) is not None},
        }
    )


def _with(unit: BundleUnit, uses: Uses) -> BundleUnit:
    return unit.model_copy(
        update={
            "sentences": [_using(s, uses) for s in unit.sentences],
            **({"gates": [_using(s, uses) for s in unit.gates]} if unit.gates else {}),
            **({"composed": [_using(s, uses) for s in unit.composed]} if unit.composed else {}),
        }
    )


def _using[S: (BundleSentence, BundleComposed)](s: S, uses: Uses) -> S:
    forms = {
        orth: form.model_copy(update={"phrases": uses.get((str(s.id), orth))})
        for orth, form in s.forms.items()
    }
    return s.model_copy(update={"forms": forms})
