"""Sentences composed from a course's own (step 2 of recombination: docs/rules/chg.md, "Composed
sentences"; the owner's rulings of 2026-12-07 and 2026-12-08).

A composed sentence is a course sentence with one word put in another's place, its head made again
by the one merge across words: a subject swapped (män kättim → ular kättilär), or, where the
course lists its part of speech (`lexicalSwaps`), a word's lexeme put for another of another
meaning (man kitābni oqudum → man atni oqudum). Core does it all (core-cli `find-heads` for the
relations, `phrase-swaps` for each lexeme that can stand in a dependent's place, `phrase-puts`
for each lexeme tried in a word's, and the phrase the merge then makes, `spell` for each word that
changed); this module picks which lexemes a word tries (`candidates`), puts the spelled words
back into the sentence's text and says what a learner would need to have been taught at the
sentence's place. Its accept set is the sentence and its variants (core-cli
`phrase-variants`: the subject left out, an ending left unmarked, by language.yaml's `drop` and
`unmarked`), which the compiler also asks of every authored sentence's `reverse`
(`grading.variant-missing`). Nothing here realises, spells or matches. A composed sentence is
grammatical by the rules; whether it is sensible is not asked (absurd ones are welcome).
"""

from __future__ import annotations

import hashlib
import unicodedata
from collections import Counter
from collections.abc import Callable, Collection, Iterable, Mapping, Sequence
from dataclasses import dataclass, field
from itertools import pairwise
from typing import Any, Literal, cast

from nabu import sandhi, yamlio
from nabu.corecli import CoreCli
from nabu.forms import Site, TokenReport, language_args
from nabu.heads import FormHeads, find, word_of
from nabu.notation import escape, segments, unbracketed
from nabu.schema import OrthographyProfile
from nabu.schema.models import BundleLexicon, BundleUnit, LexicalSwaps, Writing
from nabu.schemes import schemes

#: The kinds of swap (the bundle's `swap.kind`).
type SwapKind = Literal["grammatical", "lexical"]


@dataclass(frozen=True)
class ComposedToken:
    """A word of a composed sentence that is not the course's: its surface, the lexemes it writes
    (base first marked), and its readings in each scheme whose Latin orthography spells forms."""

    n: int
    surface: str
    lexemes: list[dict[str, Any]]
    readings: dict[str, str] = field(default_factory=lambda: {})
    #: Its lexical form, as the merge makes it (what a vocalization layer spells its marks from).
    form: str | None = None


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
    #: Its other texts by the subject rules (`phrase-variants`): with the text, its accept set.
    variants: list[str] = field(default_factory=lambda: [])
    #: Each variant's words put in place of the composed sentence's (None: left out), by number.
    variant_puts: list[dict[int, str | None]] = field(default_factory=lambda: [])
    #: Which swap it is (ADR 0171, Rulings of 2026-12-15): `grammatical`, a word swapped for one
    #: its head merges with (`phrase-swaps`: a subject); `lexical`, another lexeme of another
    #: meaning in a word's place (`phrase-puts`, `lexicalSwaps`). A release keeps them apart.
    kind: SwapKind = "grammatical"
    #: Known to be absurd (ADR 0186): core's swap says the lexeme put in has semantic classes,
    #: none of which its head's frame expects in its slot. Shipped all the same, marked.
    absurd: bool = False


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


def _texts(
    units: Sequence[BundleUnit],
    orth: str,
    written: Mapping[tuple[str, str], Sequence[str]] | None = None,
) -> dict[str, list[tuple[str, str]]]:
    """Each sentence's tokens in `orth` as the bundle has them: (kind, surface), a word as the
    source writes it where the bundle added vowel marks (`written`, ADR 0053: fa, apc), so the
    sentence is composed from the source and compiled with its marks as an authored one is."""
    out: dict[str, list[tuple[str, str]]] = {}
    for unit in units:
        for s in unit.sentences:
            if orth not in s.forms:
                continue
            tokens = [(str(t.kind), str(t.surface)) for t in s.forms[orth].text.tokens]
            plain = (written or {}).get((str(s.id), orth))
            if plain is not None and len(plain) == len(tokens):
                tokens = [(kind, surface) for (kind, _), surface in zip(tokens, plain, strict=True)]
            out[str(s.id)] = tokens
    return out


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


def written_key(lexemes: Iterable[Mapping[str, Any]], form: str | None) -> tuple[str, ...]:
    """A word as the course writes it: its lexemes (`lexeme_key`) and the form the rules realise
    in its place, for an allomorph the next word chooses (es la casa, el agua: el + fem + sg)."""
    return (*lexeme_key(lexemes), f"={form}")


def lexeme_key(lexemes: Iterable[Mapping[str, Any]]) -> tuple[str, ...]:
    """A word's lexemes, whatever their order, with the values each chooses."""
    out: list[str] = []
    for w in lexemes:
        feats = cast(Mapping[str, str], w.get("feats") or {})
        out.append(f"{w['lexeme']}{sorted(feats.items())}")
    return tuple(sorted(out))


def _cased(
    writes: Counter[tuple[str, tuple[tuple[str, str], ...]]], like: str, spelled: str | None = None
) -> tuple[tuple[str, tuple[tuple[str, str], ...]], int]:
    """The course's most common way of writing a word whose first letter is in the case of the
    word it replaces (jv Panjenengan to open a sentence, panjenengan inside one; a script with no
    case has one), else its most common way. Never a case changed in code. A way written as core
    spells the word (`spelled`) comes first: a mark the word before gave it in another sentence
    (hbo's spirant after a vowel, בָאת) is not carried to a new place (#292)."""
    ranked = sorted(writes.most_common(), key=lambda wc: wc[0][0] != spelled)
    upper = like[:1] != like[:1].lower()
    for way, count in ranked:
        if (way[0][:1] != way[0][:1].lower()) == upper:
            return way, count
    return ranked[0]


def _capital(word: str) -> bool:
    """Whether a word begins with a capital (a letter whose lower case differs)."""
    return word[:1] != word[:1].lower()


def _uncased(word: str) -> str:
    """A word with its first letter in lower case, as the course's case tests read it (a word
    opening a sentence beside the same word inside one)."""
    return word[:1].lower() + word[1:]


def _before_written(
    f: FormHeads,
    put: Mapping[int, str | None],
    n: int,
    course: Mapping[tuple[str, ...], Counter[tuple[str, tuple[tuple[str, str], ...]]]],
    before: Mapping[tuple[tuple[str, ...], str], set[str]],
    key_of: Callable[[Site], tuple[str, ...]],
) -> bool:
    """Whether the word before changed word n may stand there as its source writes it: there is
    none, or it changed too, or the course writes it in one way only (the first letter's case
    aside), or the changed word begins with the letter its source began with, or, before a word
    beginning with the changed word's letter, the course writes it in that way and no other (sk
    v aute, vo vlaku: a free word's way is chosen by the next word, as an allomorph's `before`
    reads it; a letter the course writes it both ways before, as v škole and vo štvrtok, or
    neither, is not guessed: jv's aksara, whose words join the next, lose a few too)."""
    k = n - 1
    if k < 1 or k in put:
        return True
    site = f.sites[k - 1]
    ways = {_uncased(x) for (x, _), _n in course.get(key_of(site), Counter()).items()}
    if len(ways) <= 1:
        return True
    word = put.get(n) or f.sites[n - 1].surface
    if _uncased(word)[:1] == _uncased(f.sites[n - 1].surface)[:1]:
        # It begins as the word it replaces: what chose the way before it still holds.
        return True
    return before.get((key_of(site), _uncased(word)[:1]), set()) == {_uncased(site.surface)}


def respell(text: str, surfaces: Sequence[str], words: Mapping[int, str | None]) -> str | None:
    """`text` with word n (its lexical tokens are `surfaces`, in order) written as `words[n]`, or
    left out where that is None, with the space beside it (None where the surfaces are not found
    in order)."""
    out: list[str] = []
    at = 0
    for n, surface in enumerate(surfaces, 1):
        i = text.find(surface, at)
        if i < 0:
            return None
        out.append(text[at:i])
        at = i + len(surface)
        if n not in words:
            out.append(surface)
            continue
        word = words[n]
        if word is not None:
            out.append(word)
            continue
        rest = text[at:]
        space = len(rest) - len(rest.lstrip())
        if space > 0:
            # The space after it goes with it; the last word takes the space before it.
            at += space
        else:
            out = ["".join(out).rstrip()]
    return "".join(out) + text[at:]


def _never_written(
    writing: Writing, surfaces: Sequence[str], put: Mapping[int, str | None], text: str
) -> bool:
    """Whether `text` writes side by side two words its orthography never does (`writing.never`:
    es de el), one of them put in (`put`, by word number)."""
    words = [put.get(k, x) for k, x in enumerate(surfaces, 1)]
    return any(
        a is not None
        and b is not None
        and (k in put or k + 1 in put)
        and f"{a} {b}" in text
        and any(
            sandhi.matches(x.word, a) and sandhi.matches(x.next, b) for x in writing.never or []
        )
        for k, (a, b) in enumerate(pairwise(words), 1)
    )


def phrase_words(f: FormHeads) -> list[dict[str, Any]]:
    """A form's words as core-cli's phrase words, with the relations found."""
    joined = {r.n: r for r in f.found}
    return [
        {
            **word_of(n, s),
            **({"head": joined[n].head, "rel": joined[n].rel} if n in joined else {}),
        }
        for n, s in enumerate(f.sites, 1)
    ]


def notation_of(report: TokenReport) -> dict[str, Any]:
    """The language's notation, as core-cli's `spell` takes it."""
    declared = report.lang.declared.notation
    return (
        {"sets": {}}
        if declared is None
        else declared.model_dump(mode="json", by_alias=True, exclude_none=True)
    )


def course_writes(
    report: TokenReport, orth: str, items: Collection[str]
) -> dict[tuple[str, ...], str]:
    """How the course's sentences (`items`) most often write each word (its lexemes, whatever
    their order) in `orth`. Story lines keep their source's spellings: not counted."""
    counts: dict[tuple[str, ...], Counter[str]] = {}
    for check in report.checks:
        site = check.site
        if site.orth == orth and site.item in items:
            counts.setdefault(lexeme_key(site.merged or site.written), Counter())[site.surface] += 1
    return {k: c.most_common(1)[0][0] for k, c in counts.items()}


def variants(
    report: TokenReport,
    orth: str,
    cli: CoreCli,
    phrases: Sequence[tuple[str, Sequence[str], Sequence[Mapping[str, Any]]]],
    writes: Mapping[tuple[str, ...], str],
    *,
    open_values: bool = False,
) -> list[list[tuple[str, dict[int, str | None]]]]:
    """Each phrase's other texts by its words' hosts (core-cli `phrase-variants`; with
    `open_values`, a composed sentence's, also each value a word leaves open that its host marks:
    apc ana fer7an, ana fer7ane, which no tag of its own decides): a phrase is its
    text, its words' surfaces in order and its words (core-cli's phrase words, with relations). A
    word the variant leaves as it was keeps its surface; a changed one is written as `writes` has
    the same lexemes (`course_writes`), else as core spells its form, but only where core spells
    the word it replaces as the phrase writes it (else the variant is left out: a spelling to look
    at, as `nabu compose` lists). Repeats and the text itself left out. Each with the words it
    puts in the phrase's place, by number (None: left out), for `reverse_lines`."""
    source = language_args(report.lang)
    notation = notation_of(report)
    known = writes
    asks: list[dict[str, Any]] = []
    for _, _, words in phrases:
        asks.append(
            {
                "op": "phrase-variants",
                **source,
                "words": list(words),
                "spellings": False,
                **({"open": True} if open_values else {}),
            }
        )
        asks.append({"op": "realise-phrase", **source, "words": list(words), "spellings": False})
    found = cli.batch(asks)
    spells: list[dict[str, Any]] = []
    # Per phrase, per variant: the words put, and those core spells (n, and its surface before).
    plans: list[list[tuple[dict[int, str | None], list[tuple[int, str]]]]] = []
    for k, (_, surfaces, words) in enumerate(phrases):
        result, whole = found[2 * k], found[2 * k + 1]
        plan: list[tuple[dict[int, str | None], list[tuple[int, str]]]] = []
        if result["ok"] and whole["ok"]:
            given = {int(w["n"]): lexeme_key(w["lexemes"]) for w in words}
            before = {int(w["n"]): str(w["realisation"]["form"]) for w in whole["value"]}
            for variant in result["value"]:
                put: dict[int, str | None] = {int(d): None for d in variant["dropped"]}
                pending: list[tuple[int, str]] = []
                for w in variant["words"]:
                    n = int(w["n"])
                    key = lexeme_key(w["lexemes"])
                    if key == given.get(n):
                        continue
                    if key in known:
                        put[n] = known[key]
                        continue
                    pending.append((n, surfaces[n - 1]))
                    for form in (w["realisation"]["form"], before.get(n, "")):
                        spells.append(
                            {"op": "spell", "profile": orth, "notation": notation, "form": form}
                        )
                plan.append((put, pending))
        plans.append(plan)
    spelled = iter(cli.batch(spells))
    out: list[list[tuple[str, dict[int, str | None]]]] = []
    for (text, surfaces, _), plan in zip(phrases, plans, strict=True):
        texts: list[tuple[str, dict[int, str | None]]] = []
        for put, pending in plan:
            sure = True
            for n, was in pending:
                now, then = next(spelled), next(spelled)
                put[n] = str(now["spelling"])
                ways = {str(then["spelling"]), *(str(x["spelling"]) for x in then["alternatives"])}
                sure = sure and was in ways
            made = None if not sure else respell(text, surfaces, put)
            if made is not None and made != text and made not in [t for t, _ in texts]:
                texts.append((made, put))
        out.append(texts)
    return out


#: The verdicts that accept an answer.
_ACCEPTED = ("CORRECT", "CORRECT_ALT")


def plain_line(cli: CoreCli, orth: str, text: str) -> str:
    """A sentence of a course whose text carries its orthography's marks (hbo's points) as its
    reverse sets write it: its words as core folds them (`fold-units`: the marks the profile
    ignores left off, punctuation and a maqaf's join gone), a space apart."""
    return " ".join(str(u) for u in cli.result("fold-units", profile=orth, text=text))


def reverse_lines(
    cli: CoreCli,
    orth: str,
    asks: Sequence[tuple[str, Sequence[str], Mapping[int, str | None]]],
    *,
    plain: bool = False,
) -> list[list[str]]:
    """For each (reverse set, the sentence's words, the words put in): the set's lines that write
    the sentence's words in order, one word of the line a word of the sentence
    (`notation.segments`, each accepting its word: core `grade`), with each word put in written in
    its place (left out where None). So the alternatives the authored set gives the other words
    stay (ADR 0085: hbo's (אנכי|אנוכי) beside a verb made again, es [Yo] beside a changed
    ending), and a line keeps the set's spelling: a word put in is written as a reverse set
    writes it (`plain`: without the marks a pointed course's text carries, `plain_line`). Each
    ask's lines distinct, in the set's order; none where no line writes the words one by one."""
    cut: list[list[list[str]]] = []
    pairs: dict[tuple[str, str], int] = {}
    for reverse, surfaces, _put in asks:
        each = [segments(line) for line in reverse.split("\n")]
        fit = [ws for ws in each if ws is not None and len(ws) == len(surfaces)]
        cut.append(fit)
        for ws in fit:
            for w, surface in zip(ws, surfaces, strict=True):
                pairs.setdefault((w, surface), len(pairs))
    asked = list(pairs)
    # Each word of a line asked alone (an optional word as its inside); one that is no accept set
    # alone (core refuses it) takes nothing.
    graded = cli.result(
        "batch",
        requests=[
            {
                "op": "grade",
                "profile": orth,
                "accept": escape(u, True) if u.startswith("#") else u,
                "answer": surface,
            }
            for w, surface in asked
            for u in [unbracketed(w)]
        ],
    )
    takes = {
        pair: bool(g["ok"]) and g["result"].get("verdict") in _ACCEPTED
        for pair, g in zip(asked, graded, strict=True)
    }
    words = sorted({w for _, _, put in asks for w in put.values() if w is not None})
    folded = (
        dict(zip(words, (plain_line(cli, orth, w) for w in words), strict=True)) if plain else {}
    )
    out: list[list[str]] = []
    for (_reverse, surfaces, put), fit in zip(asks, cut, strict=True):
        lines: list[str] = []
        for ws in fit:
            if not all(takes[(w, surface)] for w, surface in zip(ws, surfaces, strict=True)):
                continue
            made = [
                ws[k - 1]
                if k not in put
                else (
                    None if put[k] is None else escape(folded.get(str(put[k]), str(put[k])), False)
                )
                for k in range(1, len(ws) + 1)
            ]
            line = " ".join(w for w in made if w)
            if line.startswith("#"):
                line = "\\" + line
            if line and line not in lines:
                lines.append(line)
        out.append(lines)
    return out


def _id(lexeme: str) -> str:
    """A lexeme's id with its `lexeme:` prefix, as a token may write it without."""
    return lexeme if lexeme.startswith("lexeme:") else f"lexeme:{lexeme}"


def candidates(
    item: str,
    n: int,
    base: str,
    pos: str,
    lexicon: BundleLexicon,
    known: Collection[str],
    hosts: Collection[Collection[str]] = (),
) -> list[str]:
    """The lexemes word `n` of sentence `item` tries in its base's place (a lexical swap): those of
    `pos` its sentence's place has taught (`known`), neither closed-class nor zero nor the base,
    and in each of `hosts` (the lexemes the course writes with a bound lexeme the word carries
    whose hosts the rules cannot yet tell apart: `lexicalSwaps.attested`), in an order fixed by the
    sentence, the word and the lexeme (a hash: the same in every build and orthography, and no
    lexeme favoured everywhere). Core decides which of them the word takes."""
    out = [
        str(x.id)
        for x in lexicon.lexemes
        if str(x.pos) == pos
        and str(x.id) != base
        and str(x.id) in known
        and not x.closed
        and not x.zero
        and all(_id(str(x.id)) in h for h in hosts)
    ]
    return sorted(out, key=lambda x: hashlib.sha256(f"{item}|{n}|{x}".encode()).hexdigest())


def beside_ids(profile: OrthographyProfile | None, layer: str | None = None) -> set[str]:
    """The ids of the profile's spelling alternatives a sentence chooses (`beside`: grc's grave
    before another word, an enclitic's accent; hbo's spirant after a vowel), not free: its own
    `spell`'s, and the `layer`'s (a vocalization layer whose marks the course writes) where the
    words are spelled in it."""
    if profile is None:
        return set()
    spells = [profile.spell] + [
        a.spell for a in profile.annotations or [] if layer is not None and a.id == layer
    ]
    return {
        str(a.id)
        for spell in spells
        if spell is not None
        for rule in spell.rules
        for a in rule.alternatives or []
        if a.beside
    }


def beside_settled(profile: OrthographyProfile | None, layer: str | None = None) -> bool:
    """Whether the profile's `writing.beside` says of every variation a sentence chooses
    (`beside_ids`) where it stands (grc, sk); where it does not (hbo's spirant depends on accents
    its text does not write, #436), the course's own lines still say."""
    writing = None if profile is None else profile.writing
    stated = {str(e.take) for e in (writing.beside or [] if writing is not None else [])}
    return bool(stated) and beside_ids(profile, layer) <= stated


def edge_ids(profile: OrthographyProfile | None, layer: str | None = None) -> set[str]:
    """The ids of the spelling alternatives a rule takes at a word's edge (`at`: start or end), in
    the profile's `spell` or its layer's: the word beside chooses them (hbo's spirant after a
    word ending in a vowel, the dagesh conjunctive), so a word written so in one sentence is not
    written so in another place on that account (#292)."""
    if profile is None:
        return set()
    spell: Any = profile.spell
    if layer is not None:
        spell = next((a.spell for a in profile.annotations or [] if str(a.id) == layer), None)
    if spell is None:
        return set()
    out: set[str] = set()
    for rule in cast(list[Any], spell.rules):
        if rule.at is not None:
            out.update(str(a.id) for a in cast(list[Any], rule.alternatives or []))
    return out


def course_pairs(
    texts: Mapping[str, Sequence[tuple[str, str]]],
) -> set[tuple[str | None, str | None]]:
    """Each two tokens the course writes side by side (spaces aside; None before the first and
    after the last): where a word's spelling is chosen by its neighbour, the course's own say."""
    out: set[tuple[str | None, str | None]] = set()
    for tokens in texts.values():
        stream: list[str | None] = [None, *(t for k, t in tokens if k != "space"), None]
        out.update(pairwise(stream))
    return out


def _stream(tokens: Sequence[tuple[str, str]], sites: int) -> list[int | str] | None:
    """A sentence's tokens, spaces aside, each word as its number (1-based) and anything else as
    its text; None where its words are not the form's `sites`."""
    out: list[int | str] = []
    n = 0
    for kind, surface in tokens:
        if kind == "space":
            continue
        if kind in ("punct", "symbol"):
            out.append(surface)
        else:
            n += 1
            out.append(n)
    return out if n == sites else None


def _by(beside: set[str], alternative: Mapping[str, Any]) -> bool:
    """Whether a spelling alternative took a variation its sentence chooses (`beside`)."""
    return bool(beside & {str(b) for b in cast(Sequence[Any], alternative["by"])})


def _unique(ways: Iterable[tuple[str, dict[str, str]]]) -> list[tuple[str, dict[str, str]]]:
    """Each surface once, its first readings kept, in order."""
    out: dict[str, dict[str, str]] = {}
    for surface, readings in ways:
        out.setdefault(surface, readings)
    return list(out.items())


def beside_choice(
    stream: Sequence[int | str],
    options: Mapping[int, Sequence[str]],
    varies: Mapping[int, bool],
    surfaces: Sequence[str],
    pairs: Collection[tuple[str | None, str | None]],
) -> dict[int, str] | None:
    """The words in `options` written so that each two tokens side by side, one of them a word
    given there and one a word whose spelling its neighbour chooses (`varies`), are two the course
    writes side by side (`pairs`): the first such choice, options tried in order; None if none is.
    Words not in `options` stay as `surfaces` has them."""
    touched = sorted(options)
    at = {x: i for i, x in enumerate(stream) if isinstance(x, int)}
    checks: list[tuple[int | str | None, int | str | None]] = []
    for n in touched:
        i = at[n]
        left = stream[i - 1] if i > 0 else None
        right = stream[i + 1] if i + 1 < len(stream) else None
        for pair in ((left, n), (n, right)):
            if pair not in checks:
                checks.append(pair)

    def text(x: int | str | None, chosen: Mapping[int, str]) -> str | None:
        if isinstance(x, int):
            return chosen.get(x, surfaces[x - 1])
        return x

    def moves(x: int | str | None) -> bool:
        return isinstance(x, int) and varies.get(x, False)

    tried = 0

    # Depth first over the words in order: few words touch a change, each with a few spellings.
    def walk(k: int, chosen: dict[int, str]) -> dict[int, str] | None:
        nonlocal tried
        if k == len(touched):
            tried += 1
            ok = all(
                not (moves(a) or moves(b)) or (text(a, chosen), text(b, chosen)) in pairs
                for a, b in checks
            )
            return dict(chosen) if ok else None
        for option in options[touched[k]]:
            if tried > 512:
                return None
            chosen[touched[k]] = option
            got = walk(k + 1, chosen)
            if got is not None:
                return got
        chosen.pop(touched[k], None)
        return None

    return walk(0, {})


def compose(
    report: TokenReport,
    units: Sequence[BundleUnit],
    lexicon: BundleLexicon,
    orth: str,
    profiles: Mapping[str, OrthographyProfile],
    cli: CoreCli,
    forms: Sequence[FormHeads] | None = None,
    lexical: LexicalSwaps | None = None,
    written: Mapping[tuple[str, str], Sequence[str]] | None = None,
    pointed: Mapping[str, str] | None = None,
) -> list[Composed]:
    """Every sentence of the course in `orth` with each found dependent swapped (`find-heads`,
    then `phrase-swaps`), and each word of a part of speech `lexical` lists given other lexemes
    (`phrase-puts`, at most `lexical.each` a word), spelled. Story lines are left as they are.
    Where the course writes an orthography's marks in its text (`pointed`: the vocalization layer
    by orthography, hbo's points), a changed word is spelled with them, as the text is."""
    heads = list(find(report, orth, cli) if forms is None else forms)
    texts = _texts(units, orth, written)
    by_text = {"".join(t for _, t in tokens): sid for sid, tokens in texts.items()}
    taught = _taught(units)
    zeros = {str(x.id) for x in lexicon.lexemes if x.zero}
    closed = {_id(str(x.id)) for x in lexicon.lexemes if x.closed}
    source = language_args(report.lang)
    notation = notation_of(report)
    latin = _latin((s for f in heads for s in f.sites), profiles)
    # Each form as the merge makes it unchanged: what each word is realised as in its place (an
    # allomorph its next word chooses: es la casa, el agua), by its site.
    whole = [f for f in heads if f.error is None and f.item in texts]
    made = cli.batch(
        [
            {"op": "realise-phrase", **source, "words": phrase_words(f), "spellings": False}
            for f in whole
        ]
    )
    was: dict[int, str] = {
        id(f.sites[int(w["n"]) - 1]): str(w["realisation"]["form"])
        for f, r in zip(whole, made, strict=True)
        if r["ok"]
        for w in r["value"]
    }
    # How the course writes each word (its lexemes, whatever their order, and the form the rules
    # realise there: `written_key`): surface and readings, by how often. A composed word the course
    # writes is written as the course writes that form, never another's (es el agua, la casa).
    course: dict[tuple[str, ...], Counter[tuple[str, tuple[tuple[str, str], ...]]]] = {}
    site_key: dict[int, tuple[str, ...]] = {}
    for check in report.checks:
        site = check.site
        if site.orth == orth and site.item in texts:
            readings = tuple(sorted((latin[x], r) for x, r in site.readings if x in latin))
            key = written_key(site.merged or site.written, was.get(id(site), check.form))
            site_key[id(site)] = key
            # A token read in a context (hbo's pause, a maqaf's bound reading) is written for that
            # place: never copied to another (#292). A word put in such a place is realised there
            # (below).
            if not site.context:
                course.setdefault(key, Counter())[(site.surface, readings)] += 1

    def key_of(site: Site) -> tuple[str, ...]:
        return site_key.get(id(site), lexeme_key(site.merged or site.written))

    # How the course writes each word inside a sentence (never its first word), and each word's
    # ways before a word beginning with each letter (the first letter's case aside): a word the
    # course writes in more than one way (sk v, vo; k, ku) stands before a changed word only as
    # the course writes it there, since what chooses its way is not stated (the next word's sound).
    inner: dict[tuple[str, ...], Counter[tuple[str, tuple[tuple[str, str], ...]]]] = {}
    before: dict[tuple[tuple[str, ...], str], set[str]] = {}
    for f in heads:
        if f.orth != orth:
            continue
        for k, site in enumerate(f.sites, 1):
            if k > 1:
                readings = tuple(sorted((latin[x], r) for x, r in site.readings if x in latin))
                inner.setdefault(key_of(site), Counter())[(site.surface, readings)] += 1
                prev = f.sites[k - 2]
                before.setdefault((key_of(prev), _uncased(site.surface)[:1]), set()).add(
                    _uncased(prev.surface)
                )
    pos_of = {str(x.id): str(x.pos) for x in lexicon.lexemes if x.pos is not None}
    swap_pos: set[str] = {str(p) for p in lexical.pos} if lexical is not None else set()
    each = (lexical.each or 1) if lexical is not None else 0
    # The lexemes the course writes with each bound lexeme whose hosts must be attested.
    attested: set[str] = (
        {_id(str(x)) for x in (lexical.attested or [])} if lexical is not None else set()
    )
    hosts_of: dict[str, set[str]] = {a: set() for a in attested}
    for check in report.checks:
        on = {_id(str(x["lexeme"])) for x in check.site.written}
        base_of = next((str(x["lexeme"]) for x in check.site.written if x.get("base")), None)
        for a in attested & on:
            if base_of is not None:
                hosts_of[a].add(_id(base_of))
    # Tried per word: enough that `each` survive what the merge refuses.
    tried = 4 * each
    asks: list[tuple[FormHeads, int, dict[str, Any]]] = []
    for f in heads:
        if f.error is not None or f.item not in texts:
            continue
        words = phrase_words(f)
        for r in f.found:
            if r.n in f.shared:
                continue
            ask = {"op": "phrase-swaps", **source, "words": words, "n": r.n, "spellings": False}
            asks.append((f, r.n, ask))
        if not swap_pos:
            continue
        _node, known = taught.get(f.item, ("", set()))
        for w in words:
            n = int(w["n"])
            base = next((str(x["lexeme"]) for x in w["lexemes"] if x.get("base")), None)
            if base is None and len(w["lexemes"]) == 1:
                base = str(w["lexemes"][0]["lexeme"])
            pos = None if base is None else pos_of.get(base)
            if base is None or pos not in swap_pos:
                continue
            assert pos is not None
            carried = [
                hosts_of[_id(str(x["lexeme"]))]
                for x in w["lexemes"]
                if _id(str(x["lexeme"])) in hosts_of
            ]
            tries = candidates(f.item, n, base, pos, lexicon, known, carried)[:tried]
            if tries:
                ask = {
                    "op": "phrase-puts",
                    **source,
                    "words": words,
                    "n": n,
                    "lexemes": tries,
                    "spellings": False,
                }
                asks.append((f, n, ask))
    swapped = cli.batch([a for _, _, a in asks])
    # An orthography that states no `spell` (sitelen pona: a logograph is lexical) writes a changed
    # word only as the course writes the same lexemes; a sentence needing another is not composed.
    spells_orth = profiles[orth].spell is not None if orth in profiles else True
    # Where a sentence chooses a spelling (`beside`: grc's grave before another word), a changed
    # word and the words beside it are written only as the course writes them side by side.
    layer = (pointed or {}).get(orth)
    beside: set[str] = beside_ids(profiles.get(orth), layer) if spells_orth else set()
    pairs: set[tuple[str | None, str | None]] = course_pairs(texts) if beside else set()
    edge: set[str] = edge_ids(profiles.get(orth), layer) if spells_orth else set()
    edge_pairs = pairs if pairs or not edge else course_pairs(texts)
    # Where the profile says which variation a word takes beside its neighbours (`writing.beside`:
    # grc's sandhi, sk's v/vo), the changed words and the words beside them are written by it, as
    # the gate builder writes them (#338); `beside_choice` (the course's own pairs) where it does
    # not state every variation (hbo's spirant depends on accents its text does not write, #436).
    # A word's readings in a scheme that spells (grc's attic) take the same variations.
    writing = profiles[orth].writing if orth in profiles else None
    settled = bool(beside) and beside_settled(profiles.get(orth), layer)
    entries = list(writing.beside or []) if settled and writing is not None else []
    reading_schemes = sorted(
        sid
        for sid, scheme in schemes().items()
        if entries and scheme.spell is not None and str(scheme.language) == report.lang.code
    )
    # Each changed word spelled in the orthography and in each Latin orthography its readings are.
    pending: list[
        tuple[
            FormHeads,
            int,
            str,
            str,
            list[dict[str, Any]],
            list[dict[str, Any]],
            SwapKind,
            list[dict[str, Any]] | None,
            bool,
        ]
    ] = []
    spells: list[dict[str, Any]] = []
    # A word put in a place the course reads in a context (hbo's pause at a verse's end) is
    # realised in that context (core `realise-token`, its `context`), as the course's token there
    # was (#292); a word the rules do not realise there is not put in.
    contextual: list[tuple[int, int, dict[str, Any]]] = []
    for k, ((f, put_at, _ask), result) in enumerate(zip(asks, swapped, strict=True)):
        for j, swap in enumerate(result["value"] if result["ok"] else []):
            for w in swap["words"]:
                site = f.sites[int(w["n"]) - 1]
                if site.context and (w["added"] or w["removed"] or int(w["n"]) == put_at):
                    contextual.append((k, j, w))
    in_context = cli.batch(
        [
            {
                "op": "realise-token",
                **source,
                "lexemes": w["lexemes"],
                "spellings": False,
                "context": list(asks[k][0].sites[int(w["n"]) - 1].context),
            }
            for k, _j, w in contextual
        ]
    )
    refused: set[tuple[int, int]] = set()
    for (k, j, w), r in zip(contextual, in_context, strict=True):
        value = cast(dict[str, Any], r["value"]) if r["ok"] else {}
        if "form" not in value or value.get("missing"):
            refused.add((k, j))
        else:
            w["realisation"] = {**w["realisation"], "form": value["form"]}
    for k, ((f, n, ask), result) in enumerate(zip(asks, swapped, strict=True)):
        if not result["ok"]:
            continue
        if refused:
            result = {
                **result,
                "value": [x for j, x in enumerate(result["value"]) if (k, j) not in refused],
            }
        base = next(
            (str(w["lexeme"]) for w in word_of(n, f.sites[n - 1])["lexemes"] if w.get("base")),
            str(word_of(n, f.sites[n - 1])["lexemes"][0]["lexeme"]),
        )
        kind: SwapKind = "lexical" if ask["op"] == "phrase-puts" else "grammatical"
        # A grammatical swap puts a closed-class word for another (a pronoun: ana for enta, ular for
        # män). An open-class word differing only in what its head marks is another meaning (apc's
        # teta and every masculine noun, Nour and Beirut: their gender is their own): a lexical
        # swap, which `lexicalSwaps` asks for, never a grammatical one (#38).
        found = (
            [s for s in result["value"] if _id(base) in closed and _id(str(s["lexeme"])) in closed]
            if kind == "grammatical"
            else result["value"][:each]
        )
        for swap in found:
            # The word put in, the words the merge remade, and a word the rules now realise
            # otherwise beside them (an allomorph chosen by the next word: es la casa, el agua).
            changed = [
                w
                for w in swap["words"]
                if w["n"] == n
                or w["added"]
                or w["removed"]
                or was.get(id(f.sites[int(w["n"]) - 1]), w["realisation"]["form"])
                != w["realisation"]["form"]
            ]
            # The words beside a changed one, whose spelling it may choose (None: the sentence's
            # words are not its form's, so nothing is known of them).
            beside_words: list[dict[str, Any]] | None = []
            if beside:
                stream = _stream(texts[f.item], len(f.sites))
                ns = {int(w["n"]) for w in changed}
                if stream is None:
                    beside_words = None
                else:
                    adjacent = {
                        x
                        for i, x in enumerate(stream)
                        if isinstance(x, int)
                        and x not in ns
                        and any(
                            isinstance(y, int) and y in ns for y in stream[max(0, i - 1) : i + 2]
                        )
                    }
                    beside_words = [w for w in swap["words"] if int(w["n"]) in adjacent]
            pending.append(
                (
                    f,
                    n,
                    base,
                    str(swap["lexeme"]),
                    changed,
                    swap["words"],
                    kind,
                    beside_words,
                    swap.get("absurd") is True,
                )
            )
            for w in changed:
                for profile in [orth, *latin] if spells_orth else latin:
                    spells.append(
                        {
                            "op": "spell",
                            "profile": profile,
                            "notation": notation,
                            "form": w["realisation"]["form"],
                            **({"layer": layer} if profile == orth and layer else {}),
                        }
                    )
            for w in beside_words or []:
                spells.append(
                    {
                        "op": "spell",
                        "profile": orth,
                        "notation": notation,
                        "form": w["realisation"]["form"],
                        **({"layer": layer} if layer else {}),
                    }
                )
    spelled = iter(cli.batch(spells))
    # Core's spelling of every word of a sentence written by `writing.beside`, with the
    # alternatives its variations make, in the orthography and in each scheme that spells.
    spoken: dict[tuple[str, str], dict[str, Any]] = {}
    if entries:
        every_form = sorted(
            {
                sandhi.enclitic(report.lang, w["lexemes"], w["realisation"])[1]
                for p in pending
                for w in p[5]
                if "realisation" in w
            }
        )
        keys = [(orth, x) for x in every_form] + [
            (f"scheme:{sid}", x) for sid in reading_schemes for x in every_form
        ]
        asked = [
            {
                "op": "spell",
                "notation": notation,
                "form": x,
                **(
                    {"scheme": k.removeprefix("scheme:")}
                    if k.startswith("scheme:")
                    else {"profile": k, **({"layer": layer} if layer else {})}
                ),
            }
            for k, x in keys
        ]
        spoken = dict(zip(keys, cast(list[dict[str, Any]], cli.batch(asked)), strict=True))

    def written_beside(
        f: FormHeads,
        stream: Sequence[int | str],
        whole: Sequence[dict[str, Any]],
        tokens: Sequence[ComposedToken],
        others: Mapping[int, Sequence[tuple[str, dict[str, str]]]],
        near: Mapping[int, tuple[dict[str, Any], Sequence[tuple[str, dict[str, str]]]]],
    ) -> tuple[list[ComposedToken], dict[int, str]]:
        """The changed words and the words beside them written as `writing.beside` says, read
        over the whole sentence (`nabu.sandhi`); and, by number, each written without an optional
        variation it took (grc's elision, the movable ν), which the accept set takes too. A word
        whose first letter's case the choice would change keeps its writing (no case is changed
        in code)."""
        by_n = {int(w["n"]): w for w in whole}
        count = len(f.sites)
        spellings: list[dict[str, Any] | None] = []
        enclitics: list[bool] = []
        made: list[str | None] = []
        for k in range(1, count + 1):
            w = by_n.get(k)
            if w is None or "realisation" not in w:
                spellings.append(None)
                enclitics.append(False)
                made.append(None)
                continue
            encl, form = sandhi.enclitic(report.lang, w["lexemes"], w["realisation"])
            spellings.append(spoken.get((orth, form)))
            enclitics.append(encl)
            made.append(form)
        joined = [False] * count
        for a, b in pairwise(stream):
            if isinstance(a, int) and isinstance(b, int):
                joined[a - 1] = True
        written = sandhi.sandhi(
            entries, beside, spellings, enclitics, [list(s.context) for s in f.sites], joined
        )

        def read(
            k: int, picked: sandhi.Written, known: Mapping[str, dict[str, str]]
        ) -> dict[str, str]:
            if picked.surface in known:
                return dict(known[picked.surface])
            form = made[k - 1]
            out: dict[str, str] = {}
            for sid in reading_schemes:
                scheme_spelled = spoken.get((f"scheme:{sid}", form or ""))
                if scheme_spelled is None:
                    continue
                exact = [
                    str(x["spelling"])
                    for x in cast(list[dict[str, Any]], scheme_spelled.get("alternatives") or [])
                    if set(cast(list[str], x["by"])) == set(picked.by)
                ]
                chosen = sandhi.choose(scheme_spelled, picked.by, beside)
                out[sid] = (
                    str(scheme_spelled["spelling"])
                    if not picked.by
                    else exact[0]
                    if exact
                    else chosen[0]
                    if chosen
                    else str(scheme_spelled["spelling"])
                )
            return out

        def same_case(a: str, b: str) -> bool:
            return (a[:1] != a[:1].lower()) == (b[:1] != b[:1].lower())

        mine = {t.n: t for t in tokens}
        out: list[ComposedToken] = []
        plain: dict[int, str] = {}
        for k in sorted(set(mine) | set(near)):
            picked = written[k - 1]
            if k in mine:
                t = mine[k]
                if (
                    picked is None
                    or picked.surface == t.surface
                    or not same_case(picked.surface, t.surface)
                ):
                    out.append(t)
                    continue
                readings = {**t.readings, **read(k, picked, dict(others.get(k, [])))}
                out.append(ComposedToken(k, picked.surface, t.lexemes, readings, t.form))
            else:
                w, ways = near[k]
                old = f.sites[k - 1].surface
                if picked is None or picked.surface == old or not same_case(picked.surface, old):
                    continue
                form = str(w["realisation"]["form"]) if "realisation" in w else None
                out.append(
                    ComposedToken(
                        k, picked.surface, list(w["lexemes"]), read(k, picked, dict(ways)), form
                    )
                )
            if picked.plain is not None:
                plain[k] = picked.plain
        return out, plain

    out: list[Composed] = []
    plains: list[tuple[str, dict[int, str]] | None] = []
    phrases: list[tuple[str, list[str], list[dict[str, Any]]]] = []
    for f, n, base, lexeme, changed, whole, kind, beside_words, absurd in pending:
        tokens: list[ComposedToken] = []
        differs: list[tuple[str, list[str]]] = []
        unwritten = False
        inside: set[int] = set()
        # Each changed word's other spellings, where a sentence chooses its spelling: the course's
        # other writings of it, then core's (`beside`), with its readings.
        others: dict[int, list[tuple[str, dict[str, str]]]] = {}
        moves: dict[int, bool] = {}
        for w in changed:
            surface: str | None = None
            ways: set[str] = set()
            took: list[tuple[str, dict[str, str]]] = []
            got: dict[str, Any] = {"alternatives": []}
            if spells_orth:
                got = next(spelled)
                ways = {str(got["spelling"]), *(str(x["spelling"]) for x in got["alternatives"])}
                surface = str(got["spelling"])
                moves[int(w["n"])] = any(_by(beside, x) for x in got["alternatives"])
                if not latin:
                    took = [(surface, dict[str, str]())] + [
                        (str(x["spelling"]), dict[str, str]())
                        for x in got["alternatives"]
                        if _by(beside, x)
                    ]
            readings = {latin[lat]: str(next(spelled)["spelling"]) for lat in latin}
            writes = course.get(written_key(w["lexemes"], str(w["realisation"]["form"])))
            if writes and edge and surface is not None:
                # A way the course wrote for its neighbour there (an alternative at the word's
                # edge: hbo's בָאת after a vowel) is the way here only where the course writes it
                # after what stands before it here; else core's spelling, or another way the
                # course writes (#292).
                alternatives = cast(list[dict[str, Any]], got["alternatives"])
                edged = {str(x["spelling"]) for x in alternatives if _by(edge, x)} - {surface}
                order = _stream(texts[f.item], len(f.sites)) or []
                at = order.index(int(w["n"])) if int(w["n"]) in order else -1
                ahead = order[at - 1] if at > 0 else None
                prev = f.sites[ahead - 1].surface if isinstance(ahead, int) else ahead
                writes = (
                    Counter(
                        {
                            x: c
                            for x, c in writes.items()
                            if x[0] not in edged or (prev, x[0]) in edge_pairs
                        }
                    )
                    or None
                )
            k = int(w["n"])
            replaced_site = f.sites[k - 1]
            old = replaced_site.surface
            # A capital inside a sentence on a word the course never writes in lower case is the
            # word's own (sk Slovenka, a nationality), not the sentence's: the word put in its
            # place is written as the course most often writes it inside a sentence (pani), else
            # as core spells it, and may open with a small letter.
            own_capital = (
                k > 1
                and _capital(old)
                and all(
                    _capital(x)
                    for (x, _), _n in course.get(key_of(replaced_site), Counter()).items()
                )
            )
            if own_capital:
                inside.add(k)
                within = inner.get(written_key(w["lexemes"], str(w["realisation"]["form"])))
                if within:
                    writes = Counter({within.most_common(1)[0][0]: 1})
                elif surface is not None:
                    old = surface
            if writes:
                (way, pinned), _ = _cased(writes, old, surface)
                capital = way[:1] != way[:1].lower()
                # The course writes it only capitalized, as a sentence's first word, where core
                # spells it in lower case: in place of a word in lower case it is core's spelling
                # (bar hattsch, sie for they inside a sentence; never a case changed in code).
                if (
                    spells_orth
                    and capital
                    and old[:1] == old[:1].lower()
                    and not any(x[:1] != x[:1].lower() for x in ways)
                ):
                    pass
                else:
                    surface = way
                    readings = {**readings, **dict(pinned)}
                    if spells_orth and surface not in ways:
                        differs.append((surface, sorted(ways)))
                    took = [
                        (x, dict(r))
                        for (x, r), _c in writes.most_common()
                        if (x[:1] != x[:1].lower()) == (way[:1] != way[:1].lower())
                    ] + took
            if surface is None:
                unwritten = True
                continue
            others[int(w["n"])] = _unique([(surface, readings), *took])
            tokens.append(
                ComposedToken(
                    int(w["n"]),
                    surface,
                    list(w["lexemes"]),
                    readings,
                    str(w["realisation"]["form"]),
                )
            )
        # The words beside a changed one, spelled (each consumed here, whatever is composed).
        near: dict[int, tuple[dict[str, Any], list[tuple[str, dict[str, str]]]]] = {}
        for w in beside_words or []:
            got = next(spelled)
            k = int(w["n"])
            moves[k] = any(_by(beside, x) for x in got["alternatives"])
            ways = {str(got["spelling"]), *(str(x["spelling"]) for x in got["alternatives"])}
            old = f.sites[k - 1].surface
            mine: tuple[str, dict[str, str]] = (old, {})
            alike = [
                (x, dict(r))
                for (x, r), _c in course.get(
                    written_key(w["lexemes"], str(w["realisation"]["form"])), Counter()
                ).most_common()
                if x in ways
                and x != old
                and (x[:1] != x[:1].lower()) == (old[:1] != old[:1].lower())
            ]
            near[k] = (w, _unique([mine, *alike]))
        if unwritten:
            continue
        # A word that replaces a capitalized one (a sentence's first word, in a cased script) and
        # that the course never writes capitalized would leave the sentence in the wrong case: no
        # case is changed in code, so no such sentence is composed (uz ism for Kitob, #94).
        if any(
            t.n not in inside
            and _capital(f.sites[t.n - 1].surface)
            and t.surface[:1] == t.surface[:1].lower()
            and t.surface[:1] != t.surface[:1].upper()
            for t in tokens
        ):
            continue
        plain: dict[int, str] = {}
        if entries:
            if beside_words is None:
                continue
            stream = _stream(texts[f.item], len(f.sites))
            assert stream is not None
            tokens, plain = written_beside(f, stream, whole, tokens, others, near)
        elif beside:
            # Where its neighbour chooses a word's spelling (grc's grave, an enclitic's accent),
            # the changed words and the words beside them are written as the course writes them
            # side by side, or the sentence is not composed: never guessed.
            if beside_words is None:
                continue
            stream = _stream(texts[f.item], len(f.sites))
            assert stream is not None
            options = {k: [x for x, _ in v] for k, v in others.items()}
            options.update({k: [x for x, _ in v] for k, (_w, v) in near.items()})
            chosen = beside_choice(stream, options, moves, [x.surface for x in f.sites], pairs)
            if chosen is None:
                continue
            tokens = [
                ComposedToken(
                    t.n,
                    chosen[t.n],
                    t.lexemes,
                    dict(others[t.n])[chosen[t.n]] if chosen[t.n] != t.surface else t.readings,
                    t.form,
                )
                for t in tokens
            ]
            for k, (w, v) in near.items():
                if chosen[k] != f.sites[k - 1].surface:
                    tokens.append(
                        ComposedToken(
                            k,
                            chosen[k],
                            list(w["lexemes"]),
                            dict(v)[chosen[k]],
                            str(w["realisation"]["form"]) if "realisation" in w else None,
                        )
                    )
            tokens.sort(key=lambda t: t.n)
        put: dict[int, str | None] = {t.n: t.surface for t in tokens}
        # The word before a changed one, where the course writes it in more than one way (sk v,
        # vo), only as the course writes it before that letter (vo vlaku; never v farbe).
        if not all(_before_written(f, put, t.n, course, before, key_of) for t in tokens):
            continue
        surfaces = [s.surface for s in f.sites]
        text = respell("".join(t for _, t in texts[f.item]), surfaces, put)
        if text is None:
            continue
        if writing is not None and _never_written(writing, surfaces, put, text):
            continue
        unvaried = (
            respell("".join(t for _, t in texts[f.item]), surfaces, {**put, **plain})
            if plain
            else None
        )
        relations = {r.n: r for r in f.found}
        phrases.append(
            (
                text,
                [put.get(k, x) or x for k, x in enumerate(surfaces, 1)],
                [
                    {
                        "n": int(w["n"]),
                        "lexemes": w["lexemes"],
                        **(
                            {"head": relations[int(w["n"])].head, "rel": relations[int(w["n"])].rel}
                            if int(w["n"]) in relations
                            else {}
                        ),
                    }
                    for w in whole
                ],
            )
        )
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
                by_text.get(text),
                differs,
                kind=kind,
                absurd=absurd,
            )
        )
        plains.append(None if unvaried is None else (unvaried, dict(plain)))
    # The variants' words, by their lexemes alone (`course_writes`).
    by_lexemes: dict[tuple[str, ...], Counter[str]] = {}
    for k, c in course.items():
        for (surface, _), count in c.items():
            by_lexemes.setdefault(k[:-1], Counter())[surface] += count
    writes = {k: c.most_common(1)[0][0] for k, c in by_lexemes.items()}
    for c, texts_ in zip(
        out, variants(report, orth, cli, phrases, writes, open_values=True), strict=True
    ):
        c.variants.extend(t for t, _ in texts_)
        c.variant_puts.extend(put for _, put in texts_)
    # The text written without the optional variations its words took (grc's ἀλλὰ for ἀλλ’, the
    # movable ν): its accept set takes it too, as the gate builder's reverse set does (#339).
    for c, plain_of in zip(out, plains, strict=True):
        if plain_of is not None and plain_of[0] != c.text and plain_of[0] not in c.variants:
            c.variants.append(plain_of[0])
            c.variant_puts.append(dict(plain_of[1]))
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
        f"{differs} with a word the course writes otherwise; "
        f"{sum(len(c.variants) for c in composed)} variants by the subject rules"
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
        lines.extend(f"    also {v}" for v in c.variants)
    return lines


def refusals(report: TokenReport, forms: Sequence[FormHeads], cli: CoreCli) -> list[str]:
    """How many of the course's sentences core refuses to realise as they are written, and why:
    nothing is swapped in one (#560). By reason (core's error, the relation or feature it names,
    and the word's part of speech), the most frequent first, each with where one stands."""
    pos = {str(x.id): str(x.pos) for x in report.lang.lexicon.lexemes if x.pos is not None}
    whole = [f for f in forms if f.error is None]
    made = cli.batch(
        [
            {
                "op": "realise-phrase",
                **language_args(report.lang),
                "words": phrase_words(f),
                "spellings": False,
            }
            for f in whole
        ]
    )
    found: dict[str, list[FormHeads]] = {}
    for f in forms:
        if f.error is not None:
            found.setdefault(f"heads: {f.error}", []).append(f)
    for f, result in zip(whole, made, strict=True):
        if result["ok"]:
            continue
        error = result["error"]
        inner = error.get("error", error)
        lexeme = inner.get("lexeme")
        names = [
            str(inner["kind"]),
            str(inner.get("rel") or inner.get("feature") or " ".join(inner.get("missing") or [])),
            pos.get(_id(str(lexeme)), "") if lexeme is not None else "",
        ]
        found.setdefault(" ".join(x for x in names if x), []).append(f)
    refused = sum(len(v) for v in found.values())
    lines = [f"{refused} of {len(forms)} sentences and story lines passed over: core refuses them"]
    for why, where in sorted(found.items(), key=lambda x: (-len(x[1]), x[0])):
        one = where[0]
        said = " ".join(one.surfaces)
        lines.append(f"  {len(where)} {why}: {one.file}:{one.line}: {one.item} {said}")
    return lines


def add_to_reverse(text: str, line: int, lines: Sequence[str]) -> str:
    """A unit file's `text` with `lines` added to the reverse set whose key stands on `line`
    (1-based), each without the sentence's final punctuation where the set's first line has none,
    the set written again with nabu.yamlio. The rest of the file is left as it is."""
    rows = text.splitlines(keepends=True)
    i = line - 1
    head = rows[i]
    indent = len(head) - len(head.lstrip())
    if not head.lstrip().startswith("reverse:"):
        raise ValueError(f"line {line} is no reverse set: {head.strip()!r}")
    j = i + 1
    while j < len(rows) and (not rows[j].strip() or len(rows[j]) - len(rows[j].lstrip()) > indent):
        j += 1
    while j - 1 > i and not rows[j - 1].strip():
        j -= 1
    old = str(yamlio.load("".join(r[indent:] for r in rows[i:j]))["reverse"])
    first = old.split("\n", 1)[0]
    added: list[str] = []
    for got in lines:
        while got and unicodedata.category(got[-1]).startswith("P") and not first.endswith(got[-1]):
            got = got[:-1].rstrip()
        if got and got not in added and got not in old.split("\n"):
            added.append(got)
    if not added:
        return text
    dumped = yamlio.dump({"reverse": "\n".join([old, *added])}).rstrip("\n").split("\n")
    rows[i:j] = [" " * indent + dumped[0] + "\n"] + [
        (" " * indent + r if r.strip() else r) + "\n" for r in dumped[1:]
    ]
    return "".join(rows)
