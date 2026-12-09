"""What is taught (ADR 0172, step 1): a course's atoms and their hosts (nabu.atoms)."""

from __future__ import annotations

from nabu.atoms import MAIN, report

from .conftest import CoreCli, compiled_course


def test_uz_writes_every_allomorph_on_two_words_of_each_track(core_cli: CoreCli) -> None:
    _diags, compiled = compiled_course(core_cli, "uz")
    assert compiled is not None and compiled.tokens is not None
    r = report("uz", compiled.tokens, compiled.units, compiled.lexicon, core_cli)
    assert r.tracks == [MAIN, "closed-first"]
    allomorphs = r.atoms["allomorph"]
    # The dative's three, named by derivation (core `allomorphAtom`).
    assert {"lexeme:dat|else", "lexeme:dat|after.endsIn=k", "lexeme:dat|after.endsIn=q"} <= set(
        allomorphs
    )
    for atom in allomorphs:
        for track in r.tracks:
            assert r.status("allomorph", atom, track) in ("ok", "-"), (atom, track)
    # Parkka, qishloqqa: written, and askable on the words the track introduces.
    k = allomorphs["lexeme:dat|after.endsIn=k"][MAIN]
    assert len(k.written) >= 2 and k.askable
    # The converb is the closed-first track's alone.
    assert r.status("allomorph", "lexeme:cvb-a|else", MAIN) == "-"
    # One alternation stated on eleven lexemes (ADR 0172 §8, step 2's first restatement).
    assert any(len(a.lexemes) >= 10 for a in r.alternations)
    # uz-Cyrl's е and э: a spell atom, uz-Latn none.
    assert any(a.startswith("spell:uz-Cyrl/standard|") for a in r.atoms["spell"])
    assert r.plain == ["uz-Latn/standard"]
