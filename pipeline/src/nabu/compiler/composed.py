"""Composed sentences in the bundle (ADR 0171): each sentence of the course with one word swapped
for another its head merges with, the head made again by the one merge across words, or a word of
a part of speech the course lists (`lexicalSwaps`) given another lexeme (nabu.compose, through
core-cli), compiled as an authored sentence's form is, and shipped in its unit's `composed` where
every part of it is taught at the sentence's place and it says nothing a gate sentence says (ADR
0173's `gate.seen`). No translation: its words' glosses stand in (the owner, 2026-12-07). Its
accept set is its text and its variants by the phrase rules.

Only a course that switches it on (`composed: true`) composes. Each says which kind of swap it is
(`swap.kind`): a release build keeps a grammatical one (a subject) with its reviewed source
sentence, unread, and a lexical one only once the course's sample of them has been read and signed
off (compiler/release.py; the owner, 2026-12-15)."""

from __future__ import annotations

import copy
import dataclasses
import unicodedata
from collections.abc import Mapping, Sequence
from typing import TYPE_CHECKING, Any, cast

from nabu import notation
from nabu.compiler import tokens as tk
from nabu.compiler.diagnostics import Diagnostics
from nabu.compiler.gates import gate_texts, says
from nabu.compose import Composed, ComposedToken, compose, lexeme_key, plain_line, reverse_lines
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
                    have = out.setdefault(lexeme_key(wrote), {})
                    # One read in no context first (#292: hbo's pause is its place's).
                    if t.surface not in have or (have[t.surface].context and not t.context):
                        have[t.surface] = t
    return out


def _pinned(units: Sequence[Unit], orth: str) -> set[str]:
    """The reading schemes every word of the course's sentences pins in `orth` (hbo's tiberian, from
    the Codex): a word composed there needs each, else its sentence is not composed (a reading the
    rules do not make is never guessed). Empty where some word goes without one."""
    out: set[str] | None = None
    for unit in units:
        for s in unit.source.sentences:
            form = s.forms.get(orth)
            for t in form.tokens or [] if form is not None else []:
                if tk.written(t):
                    have = set((t.readings or {}).keys())
                    out = have if out is None else out & have
    return out or set()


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
    marked = _vocalized(ctx, orth, c)
    pinned = {"vocalized": marked} if marked is not None else {}
    if len(parts) == 1:
        return SourceToken.model_validate(
            {
                "surface": c.surface,
                "lexeme": parts[0].lexeme,
                **({"feats": parts[0].feats} if parts[0].feats else {}),
                **({"readings": readings} if readings else {}),
                **pinned,
            }
        )
    token = SourceToken.model_validate(
        {
            "surface": c.surface,
            "lexemes": [p.model_dump(exclude_none=True) for p in parts],
            **({"readings": readings} if readings else {}),
            **pinned,
        }
    )
    return fold_token(ctx, token) or token


def _vocalized(ctx: Ctx, orth: str, c: ComposedToken) -> str | None:
    """A word no sentence writes, with its vowel marks, where the course keeps a vocalization
    file (ADR 0053: apc, fa) that has no entry for it: as the orthography's vocalization layer
    spells its form (as the gate builder pins one, `vocalized`), where those are its letters with
    marks. Else None: the vocalization file marks it, or it stays as written (#38)."""
    lex = ctx.vocalization.get(orth)
    profile = ctx.profiles.get(orth)
    if lex is None or profile is None or c.form is None:
        return None
    if c.surface in lex.words or lex.marks.sub("", c.surface) in lex.words:
        return None
    declared = ctx.lang.declared.notation
    notation_: dict[str, Any] = (
        {"sets": {}}
        if declared is None
        else declared.model_dump(mode="json", by_alias=True, exclude_none=True)
    )
    for layer in profile.annotations or []:
        if layer.kind != "vocalization" or layer.spell is None:
            continue
        got = ctx.cli.result(
            "spell",
            profile=orth,
            notation=notation_,
            form=c.form,
            layer=str(layer.id),
        )
        marked = unicodedata.normalize("NFC", str(got["spelling"]))
        if marked != c.surface and lex.marks.sub("", marked) == lex.marks.sub("", c.surface):
            return marked
        return None
    return None


def _accept(lines: Sequence[str], written: Sequence[str] = ()) -> str:
    """An accept set of `lines`, each literal, its final punctuation left off (as authored
    `reverse` sets write them: the grader does not ask for it): the first, then the lines
    `written` in the notation already (`reverse_lines`), then the rest of `lines`."""
    own: list[str] = []
    for line in lines:
        while line and unicodedata.category(line[-1]).startswith("P"):
            line = line[:-1].rstrip()
        if line:
            own.append(notation.literal(line))
    out: list[str] = []
    for line in [*own[:1], *written, *own[1:]]:
        if line not in out:
            out.append(line)
    return "\n".join(out)


@dataclasses.dataclass(frozen=True)
class _Ask:
    """What a composed sentence's accept set is made of in one orthography: its source's reverse
    set and words, the words put in their place for the sentence and for each variant (by
    number; None: left out), and its own lines (its text, then its variants)."""

    reverse: str
    surfaces: list[str]
    puts: list[dict[int, str | None]]
    lines: list[str]


def _reverses(
    ctx: Ctx, compiled: Compiled, asks: Mapping[tuple[int, str], _Ask]
) -> dict[tuple[int, str], str]:
    """Each composed sentence's accept set (ADR 0085): its text and its variants, and every line
    of its source's reverse set that writes the source's words one by one, with the changed words
    put in (`reverse_lines`: the alternatives the author gave the other words kept, hbo's
    (אנכי|אנוכי), es [Yo]). Where the course writes its marks in the text and not in its reverse
    sets (`Compiled.pointed`: hbo), its own lines are written without them (`plain_line`)."""
    out: dict[tuple[int, str], str] = {}
    for orth in sorted({o for _, o in asks}):
        keys = [k for k in asks if k[1] == orth]
        plain = orth in compiled.pointed
        flat = [(asks[k].reverse, asks[k].surfaces, put) for k in keys for put in asks[k].puts]
        made = iter(reverse_lines(ctx.cli, orth, flat, plain=plain))
        for k in keys:
            a = asks[k]
            written = [line for _ in a.puts for line in next(made)]
            lines = [plain_line(ctx.cli, orth, x) for x in a.lines] if plain else a.lines
            out[k] = _accept(lines, written)
    return out


def compose_into(
    ctx: Ctx, units: list[Unit], compiled: Compiled, taught: Taught, orthographies: Sequence[str]
) -> list[BundleUnit]:
    """The bundle's units, each with its sentences composed (ADR 0171)."""
    from nabu.compiler.build import check_relations, compile_form, parts_of, word_mark

    course = compiled.course
    report = compiled.tokens
    if not course.composed or report is None:
        return compiled.units
    found: dict[str, list[Composed]] = {
        orth: compose(
            report,
            compiled.units,
            compiled.lexicon,
            orth,
            ctx.profiles,
            ctx.cli,
            # The heads `_variant_accepts` found in the first orthography, not found again.
            forms=compiled.heads if orth == compiled.orthographies[0] else None,
            lexical=course.lexicalSwaps,
            written=compiled.written,
            pointed=compiled.pointed,
        )
        for orth in orthographies
    }
    # What the gate pool says: a composed sentence saying it would show a gate (`gate.seen`).
    gated = gate_texts(compiled.units)
    # A swap is one in every orthography: the same sentence, word, lexeme, kind and values chosen
    # for the lexeme (sk on je tam, oni sú tam: one lexeme, each number).
    by_swap: dict[tuple[str, int, str, str, str], dict[str, Composed]] = {}
    for orth, composed in found.items():
        for c in composed:
            if c.authored is None and not c.untaught:
                chosen = "".join(f"~{v}" for _, v in sorted(c.chosen.items()))
                by_swap.setdefault((c.item, c.n, c.lexeme, c.kind, chosen), {})[orth] = c
    # The last of a lexeme's swaps keeps the id that says no value: learners' logs name it so
    # from when it was the only one made (#693).
    plain_id = {key[:4]: key for key in by_swap}
    where = {
        str(s.id): (ui, si)
        for ui, unit in enumerate(units)
        for si, s in enumerate(unit.source.sentences)
    }
    authored = {orth: _authored_tokens(ctx, units, orth) for orth in orthographies}
    pinned = {orth: _pinned(units, orth) for orth in orthographies}
    # Compiled as an authored form is, on a copy of what it records: its diagnostics say only
    # whether the composed form compiles, and nothing it observes reaches the course's.
    # Folded tokens are known by id() (`Ctx.merged`): the scratch keeps its own record, and every
    # token built here stays alive (`built_tokens`) until composing ends, so no id is reused for
    # another token while the record names it, and nothing of it reaches the course's.
    scratch = dataclasses.replace(
        ctx, diags=Diagnostics(), observed=copy.deepcopy(ctx.observed), merged=dict(ctx.merged)
    )
    built_tokens: list[SourceToken] = []
    asks: dict[tuple[int, str], _Ask] = {}
    texts: set[tuple[str, ...]] = set()
    out: dict[int, list[dict[str, Any]]] = {}
    pending: list[tuple[int, dict[str, Any]]] = []
    # Those first, so that of two lines with one text the one shipped before keeps shipping.
    order = {key: i for i, key in enumerate(by_swap)}
    placed: dict[str, int] = {}
    for key in sorted(by_swap, key=lambda k: (plain_id[k[:4]] != k, order[k])):
        forms = by_swap[key]
        item, _n, lexeme, kind, chosen = key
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
                known = authored[orth].get(lexeme_key(new.lexemes), {})
                same = known.get(new.surface)
                small = known.get(new.uncapitalised or "")
                if (
                    same is None
                    and small is not None
                    and not any(x.surface for x in small.lexemes or [])
                ):
                    # The course's own word, with the capital core gave it for opening the sentence.
                    same = small.model_copy(update={"surface": new.surface})
                if same is None and not pinned[orth] <= set(new.readings):
                    # A word the course never writes, with no reading the rules make for a scheme
                    # every word of the course pins (hbo's tiberian): not composed.
                    ok = False
                    break
                made = same if same is not None else _new_token(scratch, orth, new)
                built_tokens.append(made)
                tokens.append(made)
            if not ok:
                break
            mark = word_mark(ctx.profiles[orth])
            text = _marked(c.text, tokens, mark)
            if text is None:
                break
            form = SentenceForm.model_construct(text=text, tokens=tokens, reverse=None)
            errors = len(scratch.diags.errors)
            tagged = compile_form(
                scratch, course, unit.doc, ("sentences", si, "forms", orth), form, orth, warn=False
            )
            if tagged is None or len(scratch.diags.errors) != errors:
                break
            relate(source.tokens, tagged["tokens"])
            check_relations(
                ctx, f"{item} with {lexeme}", tagged["tokens"], unit.doc.loc("sentences", si)
            )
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
                "changed": changed_at,
            }
            # Its accept set, made below for every sentence at once (`_reverses`).
            put: dict[int, str | None] = {t.n: t.surface for t in c.changed}
            asks[(len(pending), orth)] = _Ask(
                source.reverse or "",
                [t.surface for t in source.tokens if tk.written(t)],
                [put, *({**put, **v} for v in c.variant_puts)],
                _marked_lines([text, *c.variants], tokens, mark),
            )
        if set(built) != set(orthographies):
            for orth in orthographies:
                asks.pop((len(pending), orth), None)
            continue
        # The speech levels it is said in (ADR 0175): those every word of it is said in. A swap
        # whose words share none (kula beside ngoko words) makes no sentence; an honour swap may
        # move it to other levels than its sentence's (dhèwèké turu, ngoko lugu: panjenengané
        # saré, every level).
        levels = _levels(ctx, built[orthographies[0]]["text"]["tokens"], course.registers or [])
        if levels == []:
            for orth in orthographies:
                asks.pop((len(pending), orth), None)
            continue
        texts.add(seen)
        first = forms[orthographies[0]]
        parts += [u for u in dict.fromkeys(str(u) for u in s.uses or []) if u not in parts]
        short = lexeme.removeprefix(LEXEME) + ("" if plain_id[key[:4]] == key else chosen)
        placed[f"{item}.c{first.n}-{short}"] = order[key]
        for orth in orthographies:
            compiled.composed_words[(f"{item}.c{first.n}-{short}", orth)] = {
                t.n: t.lexemes for t in forms[orth].changed
            }
        pending.append(
            (
                ui,
                {
                    "id": f"{item}.c{first.n}-{short}",
                    "from": item,
                    "node": str(s.node),
                    "swap": {
                        "replaced": first.replaced,
                        "lexeme": lexeme,
                        "kind": kind,
                        # Known to be absurd in some orthography's phrase (ADR 0186): marked.
                        **({"absurd": True} if any(c.absurd for c in forms.values()) else {}),
                    },
                    "forms": built,
                    "parts": parts,
                    **({"tags": [{"register": r} for r in levels]} if levels else {}),
                    "provenance": {"author": AUTHOR, "status": "draft"},
                    "license": s.license or course.license,
                },
            )
        )
    for (k, orth), reverse in _reverses(ctx, compiled, asks).items():
        pending[k][1]["forms"][orth]["reverse"] = reverse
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
    for made in out.values():
        made.sort(key=lambda c: placed[c["id"]])
    return [
        unit.model_copy(update={"composed": [BundleComposed.model_validate(c) for c in out[ui]]})
        if ui in out
        else unit
        for ui, unit in enumerate(compiled.units)
    ]


def relate(source: Sequence[SourceToken], tokens: Sequence[dict[str, Any]]) -> None:
    """Gives the words of a composed form (`tokens`, one for each word of its `source`) the
    relations its source states, numbered as it writes its own lexemes: a word copied from another
    sentence brings that one's numbers (#691), and one written with more lexemes or fewer moves
    those after it. Of a changed word, a lexeme takes the place of the same lexeme, else the base
    the base's; one whose place is gone is named by its word's base."""
    before = [tk.written(t) for t in source if tk.written(t)]
    after = [parts for t in tokens if (parts := tk.lexemes_of(t))]
    stated: list[tuple[dict[str, Any], int, str]] = []
    # The source's numbers, each with the lexeme that now stands there.
    now: dict[int, dict[str, Any]] = {}
    for old, new in zip(before, after, strict=True):
        base = next((p for p in new if p.get("base")), new[0])
        for part in new:
            for key in ("n", "head", "rel"):
                part.pop(key, None)
        same = [p["lexeme"] for p in old] == [p["lexeme"] for p in new]
        for i, was in enumerate(old):
            own = (
                new[i]
                if same
                else next((p for p in new if p["lexeme"] == was["lexeme"]), None)
                or (base if was.get("base") or len(old) == 1 else None)
            )
            if "n" in was:
                now[int(was["n"])] = own or base
            if own is not None and "head" in was:
                stated.append((own, int(was["head"]), str(was["rel"])))
    numbers = {id(p): i for i, p in enumerate((p for new in after for p in new), 1)}
    for part, at, rel in stated:
        head = now.get(at)
        if head is None or head is part:
            continue
        part.update(n=numbers[id(part)], head=numbers[id(head)], rel=rel)
        head["n"] = numbers[id(head)]


def _levels(
    ctx: Ctx, tokens: Sequence[Mapping[str, Any]], taught: Sequence[Any]
) -> list[str] | None:
    """The course's speech levels every word of `tokens` is said in (ADR 0175), in the course's
    order: None where that is every level (or the course teaches fewer than two), [] where none."""
    from nabu.compiler.build import said_in

    levels = [str(r) for r in taught]
    if len(levels) < 2:
        return None
    words = [
        ident
        for t in tokens
        for part in tk.lexemes_of(t)
        for ident in [
            str(part["lexeme"]),
            *(str(m) for m in cast(Sequence[Any], part.get("merged") or [])),
        ]
    ]
    [said] = said_in(ctx, [words])
    out = levels if said is None else [r for r in levels if r in said]
    return None if out == levels else out


def _marked(text: str, tokens: Sequence[SourceToken], mark: str | None) -> str | None:
    """`text` (a bundle text: no word marks) as its source writes it: in an orthography whose source
    marks its words (`segmentation.wordMark`, ADR 0174), the mark between every two words that meet
    (None where the tokens' surfaces are not found in order)."""
    if mark is None:
        return text
    out: list[str] = []
    at = 0
    word = False
    for t in tokens:
        surface = t.surface
        i = text.find(surface, at)
        if i < 0:
            return None
        gap = text[at:i]
        out.append(mark + gap if word and gap == "" and tk.written(t) else gap)
        out.append(surface)
        at = i + len(surface)
        word = bool(tk.written(t))
    return "".join(out) + text[at:]


def _marked_lines(
    lines: Sequence[str], tokens: Sequence[SourceToken], mark: str | None
) -> list[str]:
    """An accept set's lines with their word marks, as the course's authored sets keep them (the
    words typed aksara is graded by, ADR 0174): the first is marked already; another is cut into
    the sentence's own words, longest first, and left out where a letter is in none of them."""
    if mark is None or not lines:
        return list(lines)
    words = sorted({t.surface for t in tokens if tk.written(t)}, key=len, reverse=True)
    out = [lines[0]]
    for line in lines[1:]:
        cut: list[str] = []
        at = 0
        word = False
        while at < len(line):
            found = next((w for w in words if line.startswith(w, at)), None)
            if found is None:
                ch = line[at]
                if unicodedata.category(ch)[0] in "LMN":
                    break
                cut.append(ch)
                at += 1
                word = False
                continue
            cut.append(mark + found if word else found)
            at += len(found)
            word = True
        else:
            out.append("".join(cut))
    return out


def _plain(text: Mapping[str, Any]) -> str:
    return "".join(str(t["surface"]) for t in text["tokens"])
