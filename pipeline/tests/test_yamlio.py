"""nabu.yamlio reads YAML by libyaml where PyYAML has it: PyYAML's own parser took about six times
as long over the repository's files, most of a heavy test's time (2026-12-21)."""

from __future__ import annotations

import re
import subprocess

import yaml

from nabu import yamlio
from nabu.paths import REPO

# yaml.safe_load, or a SafeLoader made by hand: PyYAML's pure-Python parser.
_SLOW = re.compile(r"yaml\.safe_load\(|yaml\.SafeLoader\(|Loader=yaml\.SafeLoader\b")


def test_the_c_loader_is_used_where_pyyaml_has_it() -> None:
    assert yamlio.Loader is getattr(yaml, "CSafeLoader", yaml.SafeLoader)
    assert yamlio.load("a: [1, 'on', on]\nb: \u00e9\n") == {"a": [1, "on", True], "b": "\u00e9"}


def test_the_pipeline_reads_yaml_through_yamlio() -> None:
    files = subprocess.run(
        ["git", "ls-files", "pipeline/src/*.py", "pipeline/tests/*.py"],
        cwd=REPO,
        capture_output=True,
        text=True,
        check=True,
    ).stdout.split()
    slow = [
        f"{name}:{n}"
        for name in files
        if not name.endswith(("yamlio.py", "test_yamlio.py"))
        for n, line in enumerate((REPO / name).read_text(encoding="utf-8").splitlines(), 1)
        if _SLOW.search(line)
    ]
    assert slow == [], "read YAML with nabu.yamlio.load (or yamlio.Loader): " + ", ".join(slow)
