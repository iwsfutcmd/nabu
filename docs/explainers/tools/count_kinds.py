"""Count a course's tokens by kind for the explainers (simple, regular; irregular and provisional are the
`nabu forms` report's listed and pinned). Run from pipeline/: uv run python ../docs/explainers/tools/count_kinds.py es apc

given + one lexeme + no steps = simple; the rest of given = regular; "form" is a stored form (see `nabu forms`).
"""
import sys
from pathlib import Path
from nabu.analyzers import analyzers_by_tool
from nabu.compiler import compile_course, load_profiles
from nabu.corecli import CoreCli
profiles = load_profiles()
with CoreCli() as cli:
    for c in sys.argv[1:]:
        d, comp = compile_course(Path('../courses')/c, cli, profiles, analyzers_by_tool(), audio=False)
        t = comp.tokens if comp else None
        if t is None:
            print(c, 'no token report'); continue
        ch = t.checks
        given = [x for x in ch if x.verdict == 'given']
        n = lambda x: len(x.site.merged or x.site.written)
        one = sum(1 for x in given if n(x) == 1 and not x.steps)
        one_steps = sum(1 for x in given if n(x) == 1 and x.steps)
        print(c, len(ch), 'given', len(given), 'one', one, 'one+steps', one_steps, 'several', len(given)-one-one_steps,
              'form', sum(1 for x in ch if x.verdict=='form'), 'unacc', sum(1 for x in ch if x.verdict=='unaccounted'), flush=True)
