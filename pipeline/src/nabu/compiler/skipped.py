"""What each word of a course would be to one who leaves out a rule it takes (ADR 0198): the
rewrites of its form (core's `realiseToken` rivals: uz's linking y, es's g of tengo) and the rules
of its orthography that say where they apply (core's `spell` rivals: hbo's final letters, sk's soft
d). The grader reads them: an answer that is one of them is an error of that rule, never a typo (the
owner, #780). @nabu/core makes every form; here is only which are kept:

- none that is a spelling of the word itself, nor of another word the course writes with the same
  lexemes (a free way, a rule another form does not take);
- none with a character outside its orthography, which nobody types for it;
- none that writes another ending or stem in place of the right one (a rival with `by`): that is a
  choice, not a rule left out.
"""

from __future__ import annotations

import json
from collections import defaultdict
from collections.abc import Callable, Mapping
from typing import Any, cast

from nabu.corecli import CoreCli
from nabu.forms import TokenCheck, TokenReport
from nabu.schema import OrthographyProfile

#: By orthography, each written word's forms with a rule left out, and the rule.
type Skipped = dict[str, dict[str, dict[str, str]]]


def skipped_rules(
    report: TokenReport,
    profiles: Mapping[str, OrthographyProfile],
    cli: CoreCli,
    outside: Callable[[str, str], list[str]],
) -> Skipped:
    """Every token of one word the rules account for, in each orthography that states `spell`."""
    declared = report.lang.declared
    if declared.notation is None:
        return {}
    notation = declared.notation.model_dump(mode="json", by_alias=True, exclude_none=True)

    def spell(orth: str, form: str, surface: str | None = None) -> dict[str, Any]:
        """With `surface`, the forms with a rule left out too, of the spelling the course writes."""
        asked = {"op": "spell", "profile": orth, "notation": notation, "form": form}
        return asked if surface is None else {**asked, "rivals": True, "expected": surface}

    # One question a form as its neighbours make it, whatever sentence it stands in.
    words: dict[str, tuple[TokenCheck, dict[str, Any]]] = {}
    for c in report.checks:
        profile = profiles.get(c.site.orth)
        if c.verdict == "unaccounted" or c.form is None or " " in c.form:
            continue
        if profile is None or profile.spell is None:
            continue
        site = c.site
        request: dict[str, Any] = {
            "op": "realise-token",
            **report.source,
            "lexemes": site.merged or site.written,
            "spellings": False,
            "rivals": True,
        }
        if site.following is not None:
            request["next"] = site.following
        if site.following_text is not None:
            request["nextText"] = site.following_text
        if site.context:
            request["context"] = list(site.context)
        key = json.dumps([site.orth, site.surface, c.variant, request], sort_keys=True)
        words.setdefault(key, (c, request))
    kept = list(words.values())
    realised = _asked(cli, [request for _, request in kept])
    asks: list[dict[str, Any]] = []
    # (the word, the rule: None where the form is the word's own)
    of: list[tuple[int, str | None]] = []
    for n, ((c, _), result) in enumerate(zip(kept, realised, strict=True)):
        value = cast(dict[str, Any], result.get("value") or {})
        own = [
            str(c.variant or c.form),
            str(c.form),
            *(str(a["form"]) for a in cast(list[dict[str, Any]], value.get("alternatives") or [])),
            *(str(f) for f in cast(list[Any], value.get("free") or [])),
        ]
        for form in dict.fromkeys(own):
            asks.append(spell(c.site.orth, form, c.site.surface))
            of.append((n, None))
        # The rules' own form only: a free variant's rewrites are its own.
        if c.variant is None and str(value.get("form")) == c.form:
            for rival in cast(list[dict[str, str]], value.get("rivals") or []):
                if "by" not in rival:
                    asks.append(spell(c.site.orth, rival["form"]))
                    of.append((n, rival["atom"]))
    spellings = _asked(cli, asks)
    own_of: dict[int, set[str]] = defaultdict(set)
    found: dict[int, dict[str, str]] = defaultdict(dict)
    ruled: set[int] = set()
    for (n, rule), got in zip(of, spellings, strict=True):
        if rule is not None:
            found[n].setdefault(str(got["spelling"]), rule)
            continue
        own_of[n].add(str(got["spelling"]))
        own_of[n].update(str(a["spelling"]) for a in got["alternatives"])
        # A free form's only where the word is written so.
        if n in ruled and got["expected"] is None:
            continue
        ruled.add(n)
        for rival in cast(list[dict[str, str]], got.get("rivals") or []):
            found[n].setdefault(rival["spelling"], rival["rule"])
    # What the course writes of the same lexemes is never a rule left out.
    written: dict[tuple[str, str], set[str]] = defaultdict(set)
    for n, (c, _) in enumerate(kept):
        written[(c.site.orth, c.site.key)].update(own_of[n])
    out: Skipped = {}
    for n, (c, _) in enumerate(kept):
        orth, surface = c.site.orth, c.site.surface
        for spelling, rule in found[n].items():
            if spelling in written[(orth, c.site.key)] or not spelling:
                continue
            if outside(orth, spelling):
                continue
            out.setdefault(orth, {}).setdefault(surface, {}).setdefault(spelling, rule)
    return {
        orth: {w: dict(sorted(rs.items())) for w, rs in sorted(ws.items())}
        for orth, ws in sorted(out.items())
    }


def _asked(cli: CoreCli, requests: list[dict[str, Any]]) -> list[Any]:
    """One round trip, each distinct request asked once."""
    keys = [json.dumps(r, sort_keys=True, ensure_ascii=False) for r in requests]
    distinct = list(dict.fromkeys(keys))
    by_key = dict(zip(distinct, cli.batch([json.loads(k) for k in distinct]), strict=True))
    return [by_key[k] for k in keys]
