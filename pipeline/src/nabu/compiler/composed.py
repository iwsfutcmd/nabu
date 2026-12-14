"""Composed sentences in the bundle (ADR 0171): each sentence of the course with one word swapped
for another its head merges with, the head made again by the one merge across words, or a word of
a part of speech the course lists (`lexicalSwaps`) given another lexeme (nabu.compose, through
core-cli), compiled as an authored sentence's form is, and shipped in its unit's `composed` where
every part of it is taught at the sentence's place and it says nothing a gate sentence says (ADR
0173's `gate.seen`). No translation: its words' glosses stand in (the owner, 2026-12-07). Its
accept set is its text and its variants by the phrase rules.

Only a course that switches it on (`composed: true`) composes; a release build keeps none until a
person has read them (`release`)."""

from __future__ import annotations

import copy
import dataclasses
import unicodedata
from collections.abc import Mapping, Sequence
from typing import TYPE_CHECKING, Any

from nabu import notation
from nabu.compiler import tokens as tk
from nabu.compiler.diagnostics import Diagnostics
from nabu.compiler.gates import gate_texts, says
from nabu.compose import Composed, ComposedToken, compose, lexeme_key
from nabu.forms import language_args
from nabu.lexicon import LEXEME
from nabu.schema.models import BundleComposed, BundleUnit, SentenceForm, SourceToken, TokenLexeme

if TYPE_CHECKING:
    from nabu.compiler.build import Compiled, Ctx, Taught, Unit

#: Who composed it: the generator and its version (Provenance's `generated:` kind).
AUTHOR = "generated:compose@1"
CORRECT = ("CORRECT", "CORRECT_ALT")


def _wrote(ctx: Ctx, t: SourceToken) -> list[dict[str, Any]]:
    """Every lexeme a source token writes, as core takes them (merged ones included)."""
    return ctx.merged.get(id(t)) or [
        {k: v for k, v in part.items() if k in ("lexeme", "feats", "base")}
        for part in tk.written(t)
    ]


def _authored_tokens(
    ctx: Ctx, units: Sequence[Unit], orth: str
) -> dict[tuple[str, ...], dict[str, SourceToken]]:
    """Each word the course's sentences write in `orth` (its lexemes), by surface: the source token,
    as folded (`_fold_merged`), so it compiles as it does in its sentence."""
    out: dict[tuple[str, ...], dict[str, SourceToken]] = {}
    for unit in units:
        for s in unit.source.sentences:
            form = s.forms.get(orth)
            for t in form.tokens or [] if form is not None else []:
                wrote = _wrote(ctx, t)
                if wrote:
                    out.setdefault(lexeme_key(wrote), {}).setdefault(t.surface, t)
    return out


def _new_token(ctx: Ctx, orth: str, c: ComposedToken) -> SourceToken:
    """A source token for a word no sentence of the course writes, folded as an authored token is:
    its lexemes in the order it writes them, each with the piece core parts its surface into
    (core-cli `token-morphs`), the base and those it merges with no piece of their own left without
    a surface. A word core cannot part, or written by its base alone (män, its zero nom merged),
    lists its lexemes with no surfaces: merged into its base, as a word apc writes whole is."""
    from nabu.compiler.build import fold_token

    lexemes = list(c.lexemes)
    surfaces: list[str | None] = [None] * len(lexemes)
    declared = ctx.lang.declared.notation
    if len(lexemes) > 1 and declared is not None:
        morphs = ctx.cli.result(
            "token-morphs",
            **language_args(ctx.lang),
            lexemes=[
                {k: v for k, v in w.items() if k in ("lexeme", "feats", "base")} for w in lexemes
            ],
            spellings=False,
            profile=orth,
            notation=declared.model_dump(mode="json", by_alias=True, exclude_none=True),
            surface=c.surface,
        )
        if morphs and "".join(str(m["text"]) for m in morphs) == c.surface:
            order = list(dict.fromkeys(str(m["lexeme"]) for m in morphs))
            if sorted(order) == sorted(str(w["lexeme"]) for w in lexemes):
                lexemes.sort(key=lambda w: order.index(str(w["lexeme"])))
                texts = {
                    ident: "".join(str(m["text"]) for m in morphs if str(m["lexeme"]) == ident)
                    for ident in order
                }
                pieces = [texts[str(w["lexeme"])] or None for w in lexemes]
                if sum(1 for p in pieces if p is not None) > 1:
                    surfaces = pieces
    parts = [
        TokenLexeme.model_validate(
            {
                "lexeme": str(w["lexeme"]).removeprefix(LEXEME),
                **({"surface": s} if s is not None else {}),
                **({"base": True} if w.get("base") else {}),
                **({"feats": dict(w["feats"])} if w.get("feats") else {}),
            }
        )
        for w, s in zip(lexemes, surfaces, strict=True)
    ]
    readings = dict(c.readings) or None
    if len(parts) == 1:
        return SourceToken.model_validate(
            {
                "surface": c.surface,
                "lexeme": parts[0].lexeme,
                **({"feats": parts[0].feats} if parts[0].feats else {}),
                **({"readings": readings} if readings else {}),
            }
        )
    token = SourceToken.model_validate(
        {
            "surface": c.surface,
            "lexemes": [p.model_dump(exclude_none=True) for p in parts],
            **({"readings": readings} if readings else {}),
        }
    )
    return fold_token(ctx, token) or token


def _accept(lines: Sequence[str]) -> str:
    """An accept set of `lines`, each literal, its final punctuation left off (as authored
    `reverse` sets write them: the grader does not ask for it)."""
    out: list[str] = []
    for line in lines:
        while line and unicodedata.category(line[-1]).startswith("P"):
            line = line[:-1].rstrip()
        if line and line not in out:
            out.append(line)
    return "\n".join(notation.literal(x) for x in out)


def compose_into(
    ctx: Ctx, units: list[Unit], compiled: Compiled, taught: Taught, orthographies: Sequence[str]
) -> list[BundleUnit]:
    """The bundle's units, each with its sentences composed (ADR 0171)."""
    from nabu.compiler.build import compile_form, parts_of

    course = compiled.course
    report = compiled.tokens
    if not course.composed or report is None or not ctx.lang.declared.phrase:
        return compiled.units
    found: dict[str, list[Composed]] = {
        orth: compose(
            report,
            compiled.units,
            compiled.lexicon,
            orth,
            ctx.profiles,
            ctx.cli,
            lexical=course.lexicalSwaps,
        )
        for orth in orthographies
    }
    # What the gate pool says: a composed sentence saying it would show a gate (`gate.seen`).
    gated = gate_texts(compiled.units)
    # A swap is one in every orthography: the same sentence, word and lexeme.
    by_swap: dict[tuple[str, int, str], dict[str, Composed]] = {}
    for orth, composed in found.items():
        for c in composed:
            if c.authored is None and not c.untaught:
                by_swap.setdefault((c.item, c.n, c.lexeme), {})[orth] = c
    where = {
        str(s.id): (ui, si)
        for ui, unit in enumerate(units)
        for si, s in enumerate(unit.source.sentences)
    }
    authored = {orth: _authored_tokens(ctx, units, orth) for orth in orthographies}
    # Compiled as an authored form is, on a copy of what it records: its diagnostics say only
    # whether the composed form compiles, and nothing it observes reaches the course's.
    # Folded tokens are known by id() (`Ctx.merged`): the scratch keeps its own record, and every
    # token built here stays alive (`built_tokens`) until composing ends, so no id is reused for
    # another token while the record names it, and nothing of it reaches the course's.
    scratch = dataclasses.replace(
        ctx, diags=Diagnostics(), observed=copy.deepcopy(ctx.observed), merged=dict(ctx.merged)
    )
    built_tokens: list[SourceToken] = []
    texts: set[tuple[str, ...]] = set()
    out: dict[int, list[dict[str, Any]]] = {}
    pending: list[tuple[int, dict[str, Any]]] = []
    for (item, _n, lexeme), forms in by_swap.items():
        if set(forms) != set(orthographies) or item not in where:
            continue
        seen = tuple(forms[o].text for o in orthographies)
        if seen in texts:
            continue
        ui, si = where[item]
        unit = units[ui]
        s = unit.source.sentences[si]
        built: dict[str, dict[str, Any]] = {}
        parts: list[str] = []
        position = taught.node_pos.get(str(s.node))
        if position is None:
            continue
        for orth in orthographies:
            c = forms[orth]
            source = s.forms.get(orth)
            if source is None or not source.tokens:
                break
            changed = {t.n: t for t in c.changed}
            tokens: list[SourceToken] = []
            n = 0
            ok = True
            for t in source.tokens:
                if not tk.written(t):
                    tokens.append(t)
                    continue
                n += 1
                if n not in changed:
                    tokens.append(t)
                    continue
                new = changed[n]
                same = authored[orth].get(lexeme_key(new.lexemes), {}).get(new.surface)
                made = same if same is not None else _new_token(scratch, orth, new)
                built_tokens.append(made)
                tokens.append(made)
            if not ok:
                break
            form = SentenceForm.model_construct(text=c.text, tokens=tokens, reverse=None)
            errors = len(scratch.diags.errors)
            tagged = compile_form(
                scratch, course, unit.doc, ("sentences", si, "forms", orth), form, orth, warn=False
            )
            if tagged is None or len(scratch.diags.errors) != errors:
                break
            public = [
                {k: v for k, v in t.items() if not k.startswith("_")} for t in tagged["tokens"]
            ]
            # The tokens that are not the sentence's: those made of a changed word.
            ids = {id(tokens[k]) for k, t in enumerate(source.tokens) if tokens[k] is not t}
            wordtokens = [k for k, t in enumerate(tagged["tokens"]) if t.get("lexemes")]
            changed_at = [
                k
                for k, w in zip(wordtokens, [t for t in tokens if tk.written(t)], strict=False)
                if id(w) in ids
            ]
            if not changed_at or says({**tagged, "tokens": public}) in gated:
                break
            parts_of(ctx, taught, position, public, parts)
            built[orth] = {
                "text": {**tagged, "tokens": public},
                "reverse": _accept([c.text, *c.variants]),
                "changed": changed_at,
            }
        if set(built) != set(orthographies):
            continue
        texts.add(seen)
        first = forms[orthographies[0]]
        parts += [u for u in dict.fromkeys(str(u) for u in s.uses or []) if u not in parts]
        short = lexeme.removeprefix(LEXEME)
        pending.append(
            (
                ui,
                {
                    "id": f"{item}.c{first.n}-{short}",
                    "from": item,
                    "node": str(s.node),
                    "swap": {"replaced": first.replaced, "lexeme": lexeme},
                    "forms": built,
                    "parts": parts,
                    "provenance": {"author": AUTHOR, "status": "draft"},
                    "license": s.license or course.license,
                },
            )
        )
    # Each composed sentence's accept set takes its own text (a check on the notation).
    graded = ctx.cli.batch(
        [
            {"op": "grade", "profile": orth, "accept": c["forms"][orth]["reverse"], "answer": t}
            for _, c in pending
            for orth in orthographies
            for t in [_plain(c["forms"][orth]["text"])]
        ]
    )
    verdicts = iter(graded)
    for ui, c in pending:
        if all(next(verdicts)["verdict"] in CORRECT for _ in orthographies):
            out.setdefault(ui, []).append(c)
    return [
        unit.model_copy(update={"composed": [BundleComposed.model_validate(c) for c in out[ui]]})
        if ui in out
        else unit
        for ui, unit in enumerate(compiled.units)
    ]


def _plain(text: Mapping[str, Any]) -> str:
    return "".join(str(t["surface"]) for t in text["tokens"])
