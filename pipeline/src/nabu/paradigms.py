"""The bundle's paradigms (docs/rules-design.md, stage 4; the owner's answer 3: the compiler lists
forms, the device looks them up): for a language with realisation rules, the lexicon's `cells` per
category, each lexeme's `paradigm` (per course orthography, each cell's spelling as its profile's
`spell` writes the realisation, with the marked text where the orthography has a layer that spells),
`regularised` where realising with blocking off gives another form, and, in a language whose words
are said in some speech levels only (its `scopes`, ADR 0175), `mixed`: each cell's form made of
lexemes said in no level in common, which the merge never makes, with those lexemes (what a learner
mixing levels builds: griyané for griyanipun; grading knows it, nothing shows it).

Python never realises or spells: every form comes from @nabu/core through core-cli (`paradigm`,
`spell`), in one batch for the course. What is decided here is only which cells are worth listing:

- a category is listed where the language's rules can say something of it (in a language that
  merges lexemes, ADR 0158: where some lexeme merges onto it, `merging_categories`): a realisation
  rule names it (`when.pos`), or names no category and every feature its `when` reads is one of the
  category's dimensions (uz: VERB by tense; not PRON or INTJ), or
  every feature its `when.own` reads is one the category has of itself (sk: NOUN and PROPN by
  gender and animacy);
- its cells are those the course's tokens choose on lexemes of that category (the values chosen on
  the base, and those of each affix lexeme the token lists that the category's rules write: an
  exponent's `lexeme`, uz's bor + past + past-1sg), cut to its dimensions,
  each value of them taught: a node introduces it, or it is the value of the category's citation or
  bare cell (a singular, a masculine), or the course introduces no value of its feature at all (apc
  teaches no person: a person is given, never a part), or it is one of the feature's `unmarked`
  values (language.yaml: es's Mood Ind, used from the start and never introduced). Then the
  language's principal parts;
- a lexeme the course writes, and never with a value chosen on it, does not inflect (apc's lezem,
  fi, badd): it has no paradigm;
- each lexeme is realised `strict` (a cell no exponent of the rule names, or a phrase, gives
  nothing) with forms that pin spellings only passed over, as the token check does: those are
  stems before a suffix (2al's ق), never words. A cell that sets a lexical feature (language.yaml
  `lexical`) the lexeme has otherwise, and does not choose, is no cell of it (null).
"""

from __future__ import annotations

import json
import unicodedata
from collections import Counter
from collections.abc import Callable, Iterable, Mapping, Sequence
from dataclasses import dataclass
from typing import Any, cast

from nabu.corecli import CoreCli
from nabu.forms import Site, language_args
from nabu.lexicon import Language
from nabu.schema.models import BundleLexicon, BundleUnit, Lexeme, OrthographyProfile

Feats = dict[str, str]


def cell_key(feats: Mapping[str, str]) -> str:
    """A cell as a form key's feature part (FormKey after `|form:`): Name=Value, sorted, `;`."""
    return ";".join(f"{name}={feats[name]}" for name in sorted(feats))


def _dumped(model: Any) -> dict[str, Any]:
    """A model as its JSON object (aliases, no nulls)."""
    return cast(dict[str, Any], model.model_dump(mode="json", by_alias=True, exclude_none=True))


def _table(value: Any) -> dict[str, Any]:
    return (
        {str(k): v for k, v in cast(dict[Any, Any], value).items()}
        if isinstance(value, dict)
        else {}
    )


def _items(value: Any) -> list[Any]:
    return list(cast(list[Any], value)) if isinstance(value, list) else []


def _feats(value: Any) -> Feats:
    return {k: str(v) for k, v in _table(value).items()}


def _names(value: Any) -> dict[str, list[str]]:
    """A table of lists of names (dimensions, a category's lexical features, a feature's values)."""
    return {k: [str(x) for x in _items(v)] for k, v in _table(value).items()}


def _categories(declared: Mapping[str, Any]) -> list[str]:
    """The categories some realisation rule can say something of."""
    dims = _names(declared.get("dimensions"))
    lexical = _names(declared.get("lexical"))
    out: list[str] = []
    for rule in _items(declared.get("realisation")):
        when = _table(_table(rule).get("when"))
        pos = when.get("pos")
        if pos is not None:
            if str(pos) not in out:
                out.append(str(pos))
            continue
        # A rule that reads the lexeme's own values (`own`: a Slovak noun's gender) speaks of each
        # category that has those features of itself.
        own = set(_table(when.get("own")))
        if own:
            for category, named in lexical.items():
                if own <= set(named) and category not in out:
                    out.append(category)
            continue
        names = set(_table(when.get("feats")))
        if not names:
            continue
        for category, named in dims.items():
            if names <= set(named) and category not in out:
                out.append(category)
    return out


def taught_values(units: Iterable[BundleUnit]) -> set[str]:
    """Each feature value a node of the course introduces, as Name=Value."""
    out: set[str] = set()
    for unit in units:
        for node in unit.nodes:
            for part in node.introduces:
                ident = str(part)
                if ident.startswith("feature:"):
                    out.add(ident.removeprefix("feature:"))
    return out


def _base(written: Sequence[Mapping[str, Any]]) -> Mapping[str, Any] | None:
    return written[0] if len(written) == 1 else next((w for w in written if w.get("base")), None)


def merged_hosts(
    lang: Language, written: Sequence[Mapping[str, Any]], cli: CoreCli
) -> dict[int, int]:
    """In a token of several words (a base and words of their own written onto it: bar afn, af
    with the article's n; mr राहुलची, the genitive -ची on its owner), the bound lexemes that merge
    onto a word of its own rather than the base, each place to its word's, as @nabu/core's
    `realiseToken` merges them (core-cli `token-hosts`: one the base's word cannot take, onto the
    word of its own it is written beside). Asked only of a token that could have one: a base, a
    word of its own beside it and a bound lexeme (an `on`, no part of speech)."""
    if len(written) < 3 or not merging(lang):
        return {}
    entries = [lang.get(_lexeme_id(w.get("lexeme"))) for w in written]
    base = [k for k, w in enumerate(written) if w.get("base")]
    words = [
        k for k, e in enumerate(entries) if e is not None and e.pos is not None and k not in base
    ]
    bound = [
        k for k, e in enumerate(entries) if e is not None and e.on is not None and e.pos is None
    ]
    if len(base) != 1 or not words or not bound:
        return {}
    lexemes = [
        {
            "lexeme": _lexeme_id(w.get("lexeme")),
            **({"base": True} if w.get("base") else {}),
            **({"feats": dict(_feats(w.get("feats")))} if w.get("feats") else {}),
        }
        for w in written
    ]
    # Keyed by the language object (kept, so its id is never another's) and the token.
    _LANGS[id(lang)] = lang
    key = (id(lang), json.dumps(lexemes, sort_keys=True, ensure_ascii=False))
    found = _HOSTS.get(key)
    if found is None:
        request = {
            "op": "token-hosts",
            **language_args(lang),
            "lexemes": lexemes,
            "spellings": False,
        }
        answer = cast(list[Any], cli.batch([request])[0])
        found = {k: int(h) for k, h in enumerate(answer) if h is not None}
        _HOSTS[key] = found
    return dict(found)


#: `merged_hosts`' answers, by language and token, and the languages asked about.
_HOSTS: dict[tuple[int, str], dict[int, int]] = {}
_LANGS: dict[int, Language] = {}


def _plain(value: Any) -> str:
    """A schema value (an enum or a root model) as its string."""
    return str(getattr(value, "value", getattr(value, "root", value)))


def _lexeme_id(ident: object) -> str:
    text = str(ident)
    return text if text.startswith("lexeme:") else f"lexeme:{text}"


def merging(lang: Language) -> bool:
    """Whether the language merges lexemes (ADR 0158): it states what each category `requires`."""
    return lang.declared.requires is not None


def _merging_affixes(lang: Language) -> dict[str, Feats]:
    """In a language that merges lexemes, every lexeme that merges onto another (`on`) and brings
    values (`realises`), with those values. A word of its own written onto its host (a clitic
    with a part of speech: fa's possessives and ezafe, ADR 0166) is none: what it brings says
    only what may stand beside it, never a form of its host."""
    return {
        str(entry.id): {str(k): str(v) for k, v in dict(entry.realises).items()}
        for entry in lang.lexicon.lexemes
        if entry.on is not None and entry.realises and entry.pos is None
    }


def is_zero(entry: Lexeme) -> bool:
    """Whether a merging lexeme writes nothing in any allomorph (hbo's qatal, a noun's
    singular): a zero, heard only by contrast with what could stand in its place (ADR 0159).
    A word of its own that merges (a part of speech and `on`: es me, apc b-, mr -t) writes
    its own form: never a zero."""
    if entry.on is None or any(a.form or a.prefix for a in entry.allomorphs or []):
        return False
    spelled = any(any(v) for v in (entry.spelled or {}).values())
    return entry.pos is None or not (entry.form or spelled)


def zero_cell(written: Sequence[Mapping[str, Any]]) -> Feats:
    """The cell a token's base stands in: its values, those its merged lexemes bring folded in
    (`_fold_merged`). What `silent_zeros` and the compiler's parts read a token by."""
    base = _base(written)
    return {} if base is None else _feats(base.get("feats"))


def stress_marks(lang: Language) -> set[str]:
    """The notation's stress marks (`notation.stress`: the mark and the unstressed one), which say
    where a word is stressed, never which word it is (hbo's ole and mahapakh)."""
    stress = _table(_table(_dumped(lang.declared).get("notation")).get("stress"))
    return {str(m) for m in (stress.get("mark"), stress.get("unstressed")) if m}


def _ask_silent(
    lang: Language,
    values: Mapping[str, list[str]],
    ident: str,
    cell: Feats,
    merged: Sequence[Mapping[str, Any]],
    cells: dict[tuple[str, str], Feats],
    asked: dict[tuple[str, str, str], list[str]],
) -> None:
    """For `silent_zeros`: each zero merged onto a word (`ident` in `cell`), with the cells its
    other values give, each to be realised."""
    key = cell_key(cell)
    cells.setdefault((ident, key), cell)
    for w in merged:
        zero = _lexeme_id(w.get("lexeme"))
        entry = lang.get(zero)
        if entry is None or w.get("base") or not is_zero(entry) or (ident, zero, key) in asked:
            continue
        others: list[str] = []
        for name, value in dict(entry.realises or {}).items():
            if str(name) not in cell:
                continue
            for other in values.get(str(name), []):
                if other != str(value):
                    changed = {**cell, str(name): other}
                    cells.setdefault((ident, cell_key(changed)), changed)
                    others.append(cell_key(changed))
        asked[(ident, zero, key)] = others


def silent_zeros(lang: Language, sites: Iterable[Site], cli: CoreCli) -> set[tuple[str, str, str]]:
    """The zero lexemes the course's tokens merge that no learner can hear (ADR 0159: a zero is
    learned by contrast), as (base, zero, cell key) for a base in that cell: where the base, with
    any of the zero's values changed for another the language declares, is made by merging (by
    @nabu/core, not strict: a cell only zeros make is still a word, Frau in the accusative) and
    every form so made is its own (bar's case on a noun: Hund in every case). A zero some other
    value changes is heard (hbo's qatal against the yiqtol, a noun's singular against its plural);
    so is one no other value makes a word of, which nothing shows silent (hbo's jussive, whose
    cells name no person: a cell nothing merges for is the citation form, no word of that cell)."""
    if not merging(lang):
        return set()
    values = _names(_dumped(lang.declared).get("features"))
    # (base, cell key) -> the cell, and every (base, zero, cell key) with its other cells.
    cells: dict[tuple[str, str], Feats] = {}
    asked: dict[tuple[str, str, str], list[str]] = {}
    for site in sites:
        base = _base(site.written)
        if base is None or not site.merged:
            continue
        # Each word the token's lexemes merge onto (`merged_hosts`), with its cell and its lexemes.
        hosts = merged_hosts(lang, site.merged, cli)
        words: list[tuple[str, Feats, Sequence[Mapping[str, Any]]]] = [
            (
                _lexeme_id(base.get("lexeme")),
                zero_cell(site.written),
                [w for k, w in enumerate(site.merged) if k not in hosts],
            )
        ]
        for at in sorted(set(hosts.values())):
            theirs = [site.merged[k] for k, h in hosts.items() if h == at]
            word: Feats = dict(_feats(site.merged[at].get("feats")))
            for w in theirs:
                entry = lang.get(_lexeme_id(w.get("lexeme")))
                word.update(
                    {str(f): _plain(v) for f, v in dict(entry.realises or {}).items()}
                    if entry
                    else {}
                )
            words.append((_lexeme_id(site.merged[at].get("lexeme")), word, theirs))
        for ident, cell, theirs in words:
            _ask_silent(lang, values, ident, cell, theirs, cells, asked)
    by_base: dict[str, list[str]] = {}
    for ident, key in cells:
        by_base.setdefault(ident, []).append(key)
    requests = [
        {
            "op": "paradigm",
            **language_args(lang),
            "lexeme": ident,
            "cells": [cells[(ident, k)] for k in keys],
            "spellings": False,
            "strict": False,
        }
        for ident, keys in by_base.items()
    ]
    #: Each cell's form where lexemes were merged to make it (None otherwise).
    form: dict[tuple[str, str], str | None] = {}
    for (ident, keys), answer in zip(by_base.items(), cli.batch(requests), strict=True):
        for k, r in zip(keys, _items(answer), strict=True):
            form[(ident, k)] = _realised(r)[0] if _merged(r) else None
    # The notation's stress marks are the stress, never another word: a stored whole form leaves
    # its stress unmarked where the rules mark a made one's (hbo's רַחֲמִים).
    prosodic = stress_marks(lang)

    def unstressed(f: str | None) -> str | None:
        return None if f is None else "".join(c for c in f if c not in prosodic)

    silent: set[tuple[str, str, str]] = set()
    for (ident, zero, key), others in asked.items():
        own = unstressed(form.get((ident, key)))
        made = [unstressed(form.get((ident, k))) for k in others]
        made = [f for f in made if f is not None]
        if own is not None and made and all(f == own for f in made):
            silent.add((ident, zero, key))
    return silent


def merging_categories(lang: Language) -> list[str]:
    """In a language that merges lexemes, the categories some lexeme merges onto: the parts of
    speech its `on` names, or else those whose dimensions hold every feature its `on` reads. A
    word of its own written onto its host (ADR 0166) makes no form of it, so names none."""
    dims = _names(_dumped(lang.declared).get("dimensions"))
    out: list[str] = []
    for entry in lang.lexicon.lexemes:
        on = entry.on
        if on is None or not entry.realises or entry.pos is not None:
            continue
        for host in [on, *(on.or_ or [])]:
            named = [str(p) for p in host.pos or []]
            if not named:
                read = set(_table(_dumped(host).get("has"))) | {str(f) for f in host.needs or []}
                named = [c for c, d in dims.items() if read and read <= set(d)]
            for c in named:
                if c not in out:
                    out.append(c)
    return out


def written_affixes(lang: Language) -> dict[str, dict[str, Feats]]:
    """Per category, the affix lexemes its realisation rules write (an exponent's `lexeme`: uz's
    past -di), each with the values it realises (its entry's `realises`). Empty for a language
    whose exponents add text only. In a language that merges lexemes (ADR 0158), every lexeme
    that merges onto another, for each category: what a token writes is its lexemes."""
    if merging(lang):
        affixes = _merging_affixes(lang)
        return {c: affixes for c in merging_categories(lang)}
    declared = _dumped(lang.declared)
    out: dict[str, dict[str, Feats]] = {}
    for rule in _items(declared.get("realisation")):
        pos = _table(_table(rule).get("when")).get("pos")
        if pos is None:
            continue
        for block in _items(_table(rule).get("blocks")):
            for side in ("prefix", "suffix"):
                for exponent in _items(_table(block).get(side)):
                    named = _table(exponent).get("lexeme")
                    entry = None if named is None else lang.get(_lexeme_id(named))
                    if entry is not None and entry.realises:
                        realised = {str(k): str(v) for k, v in dict(entry.realises).items()}
                        out.setdefault(str(pos), {})[_lexeme_id(named)] = realised
    return out


def token_cell(
    written: Sequence[Mapping[str, Any]],
    category: str | None,
    affixes: Mapping[str, Mapping[str, Feats]],
) -> Feats:
    """The cell a token writes its base in: the values chosen on the base, and the values each
    affix lexeme it lists realises where its category's rules write that lexeme (uz's bor + past
    + past-1sg: Tense=Past, Person=1, Number=Sing)."""
    base = _base(written)
    if base is None:
        return {}
    cell = _feats(base.get("feats"))
    named = affixes.get(category or "", {})
    if named:
        for w in written:
            if w is base:
                continue
            cell.update(named.get(_lexeme_id(w.get("lexeme")), {}))
    return cell


def cells_of(
    lang: Language, sites: Iterable[Site], taught: set[str], pos_of: Mapping[str, str]
) -> dict[str, list[Feats]]:
    """The cells worth listing, by category, in the language's order (its dimensions, then each
    feature's values as declared): see the module's docstring."""
    declared = _dumped(lang.declared)
    dims = _names(declared.get("dimensions"))
    values = _names(declared.get("features"))
    citation = {k: _feats(v) for k, v in _table(declared.get("citation")).items()}
    bare = {k: _feats(v) for k, v in _table(declared.get("bare")).items()}
    unmarked = _names(declared.get("unmarked"))
    introduced = {v.split("=", 1)[0] for v in taught}

    def is_taught(category: str, name: str, value: str) -> bool:
        return all(
            f"{name}={v}" in taught
            or name not in introduced
            or citation.get(category, {}).get(name) == v
            or bare.get(category, {}).get(name) == v
            or v in unmarked.get(name, [])
            for v in value.split(",")
        )

    found: dict[str, dict[str, Feats]] = {}
    categories = merging_categories(lang) if merging(lang) else _categories(declared)
    affixes = written_affixes(lang)

    def add(category: str, feats: Feats) -> None:
        named = dims.get(category, [])
        cell = {k: v for k, v in feats.items() if k in named}
        if not cell or not all(is_taught(category, k, v) for k, v in cell.items()):
            return
        found.setdefault(category, {}).setdefault(cell_key(cell), cell)

    for site in sites:
        base = _base(site.written)
        if base is None:
            continue
        category = pos_of.get(str(base["lexeme"]))
        if category is None or category not in categories:
            continue
        add(category, token_cell(site.written, category, affixes))
    for category, parts in _table(declared.get("principalParts")).items():
        if category in categories:
            for feats in _items(parts):
                add(category, _feats(feats))

    def order(category: str, cell: Feats) -> list[int]:
        return [
            values.get(d, []).index(cell[d])
            if cell.get(d) in values.get(d, [])
            else (99 if d in cell else -1)
            for d in dims.get(category, [])
        ]

    return {
        category: [
            cell
            for _, cell in sorted(
                found[category].items(), key=lambda kv: (order(category, kv[1]), kv[0])
            )
        ]
        for category in categories
        if category in found
    }


@dataclass(frozen=True)
class Refused:
    """A form not shipped: its spelling has characters outside its orthography's script, or begins
    with a joining carrier (`form.spelling-script`)."""

    lexeme: str
    cell: str
    orth: str
    #: `paradigm`, `regularised` or `mixed`.
    where: str
    spelling: str
    outside: list[str]


@dataclass(frozen=True)
class _Where:
    orth: str
    layer: str | None


def _wheres(orth: str, profile: OrthographyProfile | None) -> list[_Where]:
    """Where an orthography spells a realisation: its `spell`, then its layer's (marked text)."""
    if profile is None or profile.spell is None:
        return []
    out = [_Where(orth, None)]
    for layer in profile.annotations or []:
        if layer.spell is not None:
            out.append(_Where(orth, layer.id))
            break
    return out


def _spell_request(where: _Where, notation: Any, form: str) -> dict[str, Any]:
    ask: dict[str, Any] = {"op": "spell", "profile": where.orth, "notation": notation, "form": form}
    if where.layer is not None:
        ask["layer"] = where.layer
    return ask


def _key(request: Mapping[str, Any]) -> str:
    return json.dumps(request, sort_keys=True, ensure_ascii=False)


def _realised(result: Any) -> tuple[str | None, bool]:
    """A paradigm cell's answer: its lexical form (None where the rules give none) and whether any
    rule was taken, or a merged lexeme inflected it (a citation form takes none)."""
    r = _table(_table(result).get("result"))
    if not r.get("ok"):
        return None, False
    value = _table(r.get("value"))
    # In a language that merges lexemes, a merged lexeme that writes letters or chooses the stem is
    # what a rule was (core's `inflected`): the he-past's zero, which chooses the past stem.
    return str(value.get("form")), bool(_items(value.get("steps"))) or bool(value.get("inflected"))


def _merged(result: Any) -> list[str] | None:
    """The lexemes a paradigm cell's realisation merged with its base (core's `merged`, ADR 0159),
    before it then after it, as a token writes them; None where it merged none (a language that does
    not merge, or a cell the rules gave no form)."""
    r = _table(_table(result).get("result"))
    if not r.get("ok"):
        return None
    merged = _table(_table(r.get("value")).get("merged"))
    if not merged:
        return None
    return [str(x) for x in [*_items(merged.get("before")), *_items(merged.get("after"))]]


def leading_carrier(text: str) -> str | None:
    """The modifier letter a spelling begins with, where it does. A modifier letter that joins
    (the tatweel) is a carrier of the lexical notation, never a word's first character: a
    spelling that begins with one is a realisation that went wrong, though it is in the script."""
    return text[0] if text and unicodedata.category(text[0]) == "Lm" else None


def in_script(
    entry: str | list[str] | None,
    orth: str,
    lexeme: str,
    cell: str,
    where: str,
    outside: Callable[[str, str, bool], list[str]] | None,
    refused: list[Refused] | None,
) -> bool:
    """Whether a form's spelling and marked text are in its orthography's script; one that is
    not is added to `refused`."""
    if entry is None or outside is None:
        return True
    texts = [entry] if isinstance(entry, str) else entry
    leading = {c for t in texts if (c := leading_carrier(t)) is not None}
    bad = sorted({c for i, t in enumerate(texts) for c in outside(orth, t, i > 0)} | leading)
    if bad and refused is not None:
        refused.append(Refused(lexeme, cell, orth, where, texts[0], bad))
    return not bad


def paradigms(
    lexicon: BundleLexicon,
    lang: Language,
    sites: Iterable[Site],
    units: Iterable[BundleUnit],
    orthographies: Iterable[str],
    profiles: Mapping[str, OrthographyProfile],
    cli: CoreCli,
    outside: Callable[[str, str, bool], list[str]] | None = None,
    refused: list[Refused] | None = None,
) -> BundleLexicon:
    """The lexicon with its `cells` and `principalParts`, and each lexeme's `paradigm`,
    `regularised` and `mixed`. Unchanged for a language with no realisation rules (nor lexemes
    that merge), or a course whose tokens choose no cell worth listing. A form whose spelling (or
    marked text) has characters outside its orthography's script (`outside(orthography, text,
    marked)`: the script audit's test) is not shipped: null in the paradigm, left out of
    `regularised` and `mixed`, and added to `refused`."""
    declared = _dumped(lang.declared)
    notation = declared.get("notation")
    if not (_items(declared.get("realisation")) or merging(lang)) or notation is None:
        return lexicon
    pos_of = {str(lx.id): str(lx.pos) for lx in lexicon.lexemes if lx.pos is not None}
    sites = list(sites)
    cells = cells_of(lang, sites, taught_values(units), pos_of)
    # A lexeme the course writes, and never with a value chosen, is a word of its category that
    # does not inflect (apc's lezem, fi, badd: the rules would conjugate them): no paradigm.
    chosen: dict[str, bool] = {}
    affixes = written_affixes(lang)
    for site in sites:
        base = _base(site.written)
        if base is not None:
            ident = str(base["lexeme"])
            cell = token_cell(site.written, pos_of.get(ident), affixes)
            chosen[ident] = chosen.get(ident, False) or bool(cell)
    wheres = [w for o in orthographies for w in _wheres(o, profiles.get(o))]
    if not cells or not wheres:
        return lexicon
    source = language_args(lang)
    lexical = _names(declared.get("lexical"))
    # Where words are said in some speech levels only (ADR 0175), a third question: the forms a
    # learner mixing levels builds, each cell made of lexemes said in no level in common (core's
    # `unsaid`), which grading knows as `mixed`.
    scoped = bool(_table(declared.get("scopes")))

    # One question per lexeme and blocking: its category's cells, realised.
    asked = [
        lx
        for lx in lexicon.lexemes
        if lx.pos is not None and str(lx.pos) in cells and chosen.get(str(lx.id), True)
    ]
    requests: list[dict[str, Any]] = []
    for lx in asked:
        for blocking in (True, False):
            request: dict[str, Any] = {
                "op": "paradigm",
                **source,
                "lexeme": str(lx.id),
                "cells": cells[str(lx.pos)],
                "spellings": False,
                "strict": True,
            }
            if not blocking:
                request["blocking"] = False
            requests.append(request)
        if scoped:
            requests.append(
                {
                    "op": "paradigm",
                    **source,
                    "lexeme": str(lx.id),
                    "cells": cells[str(lx.pos)],
                    "spellings": False,
                    "strict": True,
                    "unsaid": True,
                }
            )
    answers = iter(cli.batch(requests))
    realised: dict[str, tuple[list[tuple[str | None, bool]], list[tuple[str | None, bool]]]] = {}
    #: Per lexeme, the lexemes each cell merged with it (blocking on), where the language merges.
    made_of: dict[str, list[list[str] | None]] = {}
    #: Per lexeme, each cell's form said in no speech level and the lexemes it merged (ADR 0175).
    unsaid: dict[str, list[tuple[str | None, list[str] | None]]] = {}
    for lx in asked:
        on, off = _items(next(answers)), _items(next(answers))
        realised[str(lx.id)] = ([_realised(r) for r in on], [_realised(r) for r in off])
        made_of[str(lx.id)] = [_merged(r) for r in on]
        if scoped:
            mixed = _items(next(answers))
            unsaid[str(lx.id)] = [(_realised(r)[0], _merged(r)) for r in mixed]

    # A cell no rule gives any lexeme (only citation forms stand in it: a noun's singular, a
    # plural-only noun's plural) says nothing the lexicon does not: kept only as the category's
    # citation cell beside cells the rules do give.
    kept: dict[str, list[int]] = {}
    for category, listed in cells.items():
        ruled = [
            any(realised[str(lx.id)][0][k][1] for lx in asked if str(lx.pos) == category)
            for k in range(len(listed))
        ]
        if any(ruled):
            cited = _feats(_table(declared.get("citation")).get(category))
            kept[category] = [
                k
                for k, cell in enumerate(listed)
                if ruled[k] or (cited and all(cited.get(n) == v for n, v in cell.items()))
            ]
    cells = {category: [cells[category][k] for k in ks] for category, ks in kept.items()}
    if not cells:
        return lexicon

    # Each lexeme's forms, cell by cell, with and without blocking, and said in no level; each
    # spelled once.
    forms: dict[str, tuple[list[str | None], list[str | None]]] = {}
    mixed_of: dict[str, list[tuple[str | None, list[str] | None]]] = {}
    asks: dict[str, dict[str, Any]] = {}
    for lx in asked:
        ident = str(lx.id)
        category = str(lx.pos)
        if category not in kept:
            continue
        own = _feats(lx.feats)
        chooses = {str(c) for c in (lx.chooses or [])}
        # A cell that sets a lexical feature the lexeme has otherwise, and does not choose.
        conflicts = [
            any(
                name in lexical.get(category, [])
                and name not in chooses
                and own.get(name, value) != value
                for name, value in cell.items()
            )
            for cell in cells[category]
        ]
        on, off = realised[ident]
        given = [None if conflicts[i] else on[k][0] for i, k in enumerate(kept[category])]
        regular = [None if conflicts[i] else off[k][0] for i, k in enumerate(kept[category])]
        forms[ident] = (given, regular)
        mixed = (
            [
                (None, None) if conflicts[i] else unsaid[ident][k]
                for i, k in enumerate(kept[category])
            ]
            if ident in unsaid
            else []
        )
        if any(f is not None and m for f, m in mixed):
            mixed_of[ident] = mixed
        for form in [*given, *regular, *(f for f, _ in mixed)]:
            if form is not None:
                for w in wheres:
                    ask = _spell_request(w, notation, form)
                    asks.setdefault(_key(ask), ask)
    keys = list(asks)
    spelled = dict(zip(keys, cli.batch([asks[k] for k in keys]), strict=True))

    def entry(form: str | None, orth: str) -> str | list[str] | None:
        """A cell's form in an orthography: its spelling, or its spelling and its marked text."""
        if form is None:
            return None
        texts = [
            str(_table(spelled[_key(_spell_request(w, notation, form))]).get("spelling"))
            for w in wheres
            if w.orth == orth
        ]
        return texts[0] if len(texts) == 1 else texts

    orths = list(dict.fromkeys(w.orth for w in wheres))
    # What each cell is made of (ADR 0159): per category, the lexemes most of its lexemes merge to
    # make it; a lexeme that merges others (its own values make the cell otherwise) lists its own.
    merges: dict[str, list[list[str]]] = {}
    for category, ks in kept.items():
        column: list[list[str]] = []
        for i, k in enumerate(ks):
            seen = Counter(
                tuple(m)
                for lx in asked
                if str(lx.pos) == category
                and str(lx.id) in forms
                and forms[str(lx.id)][0][i] is not None
                and (m := made_of[str(lx.id)][k]) is not None
            )
            column.append(list(seen.most_common(1)[0][0]) if seen else [])
        if any(column):
            merges[category] = column
    lexemes: list[dict[str, Any]] = []
    for lx in lexicon.lexemes:
        ident = str(lx.id)
        data = _dumped(lx)
        if ident in forms and str(lx.pos) in merges:
            category = str(lx.pos)
            own_merges = {
                cell_key(cells[category][i]): made
                for i, k in enumerate(kept[category])
                if forms[ident][0][i] is not None
                and (made := made_of[ident][k]) is not None
                and made != merges[category][i]
            }
            if own_merges:
                data["merges"] = own_merges
        if ident in forms:
            given, regular = forms[ident]
            listed = cells[str(lx.pos)]
            paradigm: dict[str, list[str | list[str] | None]] = {}
            regularised: dict[str, dict[str, str | list[str] | None]] = {}
            for orth in orths:
                raw = [entry(f, orth) for f in given]
                row = [
                    e
                    if in_script(e, orth, ident, cell_key(listed[k]), "paradigm", outside, refused)
                    else None
                    for k, e in enumerate(raw)
                ]
                if any(e is not None for e in row):
                    paradigm[orth] = row
                other: dict[str, str | list[str] | None] = {}
                for k, (g, r) in enumerate(zip(given, regular, strict=True)):
                    e = entry(r, orth)
                    cell = cell_key(listed[k])
                    if (
                        r is not None
                        and r != g
                        and e != raw[k]
                        and in_script(e, orth, ident, cell, "regularised", outside, refused)
                    ):
                        other[cell] = e
                if other:
                    regularised[orth] = other
            if paradigm:
                data["paradigm"] = paradigm
            if regularised:
                data["regularised"] = regularised
            # What a learner mixing speech levels builds (ADR 0175): per cell, the lexemes merged
            # and the form spelled; never a spelling some cell says in a level (dhahara, the
            # active's irrealis, beside krama's bare passive with ngoko's -a).
            mixed_cells: dict[str, dict[str, Any]] = {}

            def hashed(e: str | list[str]) -> str | tuple[str, ...]:
                return e if isinstance(e, str) else tuple(e)

            said = {
                orth: {hashed(e) for g in given if (e := entry(g, orth)) is not None}
                for orth in orths
            }
            for k, (form, made) in enumerate(mixed_of.get(ident, [])):
                if form is None or not made:
                    continue
                cell = cell_key(listed[k])
                spelled_in = {
                    orth: e
                    for orth in orths
                    if (e := entry(form, orth)) is not None
                    and hashed(e) not in said[orth]
                    and in_script(e, orth, ident, cell, "mixed", outside, refused)
                }
                if spelled_in:
                    mixed_cells[cell] = {"merged": made, "forms": spelled_in}
            if mixed_cells:
                data["mixed"] = mixed_cells
        lexemes.append(data)
    principal: dict[str, list[str]] = {}
    dims = _names(declared.get("dimensions"))
    for category, parts in _table(declared.get("principalParts")).items():
        listed_keys = {cell_key(c) for c in cells.get(category, [])}
        named = [
            cell_key({k: v for k, v in _feats(p).items() if k in dims.get(category, [])})
            for p in _items(parts)
        ]
        if any(k in listed_keys for k in named):
            principal[category] = [k for k in named if k in listed_keys]
    out = _dumped(lexicon) | {"lexemes": lexemes}
    out["cells"] = {category: [cell_key(c) for c in cs] for category, cs in cells.items()}
    if merges:
        out["merges"] = merges
    if principal:
        out["principalParts"] = principal
    return BundleLexicon.model_validate(out)
