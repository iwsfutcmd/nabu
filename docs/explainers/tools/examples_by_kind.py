"""The most common tokens of each kind per course and orthography, as JSON on stdout (the examples table, §3 of
rules-and-stored-forms.html). Run from pipeline/: uv run python ../docs/explainers/tools/examples_by_kind.py es apc > ex.json

Kinds: one (simple), merged (regular), listed (irregular), pinned (provisional), unaccounted.
"""
import sys, json
from collections import Counter
from pathlib import Path
from nabu.analyzers import analyzers_by_tool
from nabu.compiler import compile_course, load_profiles
from nabu.corecli import CoreCli
profiles = load_profiles()
out = {}
with CoreCli() as cli:
    for c in sys.argv[1:]:
        d, comp = compile_course(Path('../courses')/c, cli, profiles, analyzers_by_tool(), audio=False)
        ch = comp.tokens.checks
        orths = sorted({x.site.orth for x in ch})
        res = {'orths': orths, 'cats': {}}
        for x in ch:
            ls = x.site.merged or x.site.written
            if x.verdict == 'given':
                cat = 'one' if len(ls) == 1 and not x.steps else 'merged'
            elif x.verdict == 'form':
                cat = x.status
            else:
                cat = 'unaccounted'
            lex = ' + '.join(str(w['lexeme']) for w in ls)
            res['cats'].setdefault(cat, {}).setdefault(x.site.orth, Counter())[(x.site.surface, lex)] += 1
        res['cats'] = {k: {o: [[s, l, n] for (s, l), n in cnt.most_common(60)] for o, cnt in v.items()} for k, v in res['cats'].items()}
        out[c] = res
        print(c, {k: sum(1 for _ in v) for k, v in res['cats'].items()}, file=sys.stderr, flush=True)
json.dump(out, sys.stdout, ensure_ascii=False, indent=1)
