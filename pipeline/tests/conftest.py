import fcntl
import os
import pickle
import re
import shutil
import tempfile
from collections.abc import Iterator
from pathlib import Path
from typing import Any, cast

import pytest

from nabu import yamlio
from nabu.analyzers import analyzers_by_tool
from nabu.compiler import Diagnostics, compile_course, load_profiles, saved
from nabu.compiler.build import Compiled
from nabu.corecli import CoreCli

from .schedule import CACHE_KEY, KEPT_FROM, committed, deal, shard_of, split

ROOT = Path(__file__).resolve().parents[2]
SCHEMAS = ROOT / "schemas"
PROFILES = ROOT / "profiles"
EXAMPLES = SCHEMAS / "examples"
CORE_CLI = ROOT / "packages" / "core-cli" / "src" / "main.ts"
FIXTURES = Path(__file__).parent / "fixtures"
# CI sets this so missing analyzers or ICU fail instead of skipping.
REQUIRE_TOOLS = os.environ.get("NABU_REQUIRE_TOOLS") == "1"

__all__ = [
    "CORE_CLI",
    "EXAMPLES",
    "FIXTURES",
    "PROFILES",
    "REQUIRE_TOOLS",
    "ROOT",
    "SCHEMAS",
    "CoreCli",
    "compiled_course",
    "trimmed_copy",
]


@pytest.fixture(scope="session")
def core_cli() -> Iterator[CoreCli]:
    c = CoreCli()
    yield c
    c.close()


_compiled: dict[str, tuple[Diagnostics, Compiled | None]] = {}
#: Where xdist workers share their compiles for one run: set by the controlling process before it
#: starts the workers, which inherit it.
_SHARED = "NABU_TEST_COMPILES"
_shared_key = pytest.StashKey[str]()


def pytest_configure(config: pytest.Config) -> None:
    cache = _cache(config)
    if not hasattr(config, "workerinput") and cache is not None:
        config.pluginmanager.register(_Times(cache), "nabu-test-times")
    if not hasattr(config, "workerinput") and _SHARED not in os.environ:
        os.environ[_SHARED] = tempfile.mkdtemp(prefix="nabu-compiles-")
        config.stash[_shared_key] = os.environ[_SHARED]


def pytest_unconfigure(config: pytest.Config) -> None:
    shared = config.stash.get(_shared_key, None)
    if shared is not None:
        shutil.rmtree(shared, ignore_errors=True)
        os.environ.pop(_SHARED, None)


# The longest tests first on every worker (tests/schedule.py), by what each took last run.
def _cache(config: pytest.Config) -> pytest.Cache | None:
    return getattr(config, "cache", None)


def _times(cache: pytest.Cache) -> dict[str, float]:
    kept = cast(object, cache.get(CACHE_KEY, {}))  # pyright: ignore[reportUnknownMemberType]
    if not isinstance(kept, dict):
        return {}
    return {
        str(k): float(v)
        for k, v in cast(dict[object, object], kept).items()
        if isinstance(v, int | float)
    }


def pytest_collection_modifyitems(config: pytest.Config, items: list[pytest.Item]) -> None:
    # This runner's share of the suite (CI's runners: NABU_PYTEST_SHARD=k/n), split by the committed
    # times alone so every runner splits alike (tests/schedule.py).
    shard = os.environ.get("NABU_PYTEST_SHARD")
    if shard:
        k, n = shard_of(shard)
        keep = set(split([item.nodeid for item in items], committed(), n)[k - 1])
        config.hook.pytest_deselected(items=[x for i, x in enumerate(items) if i not in keep])
        items[:] = [x for i, x in enumerate(items) if i in keep]
    workerinput = getattr(config, "workerinput", None)
    cache = _cache(config)
    if workerinput is None:
        return
    times = (_times(cache) if cache is not None else {}) or committed()
    if times:
        order = deal([item.nodeid for item in items], times, int(workerinput["workercount"]))
        items[:] = [items[i] for i in order]


class _Times:
    """What each test took (setup, call and teardown), kept in pytest's cache at the end. Registered
    on the controlling process alone, which under xdist gets every worker's reports."""

    def __init__(self, cache: pytest.Cache) -> None:
        self.cache = cache
        self.measured: dict[str, float] = {}

    def pytest_runtest_logreport(self, report: pytest.TestReport) -> None:
        self.measured[report.nodeid] = self.measured.get(report.nodeid, 0.0) + report.duration

    def pytest_sessionfinish(self) -> None:
        if not self.measured:
            return
        times = _times(self.cache)
        for nodeid, seconds in self.measured.items():
            if seconds >= KEPT_FROM:
                times[nodeid] = round(seconds, 2)
            else:
                times.pop(nodeid, None)
        self.cache.set(CACHE_KEY, times)


def _compile(cli: CoreCli, course: str) -> tuple[Diagnostics, Compiled | None]:
    kept = saved.kept(ROOT / "courses" / course)
    if kept is not None:
        return kept
    return compile_course(ROOT / "courses" / course, cli, load_profiles(), analyzers_by_tool())


def compiled_course(cli: CoreCli, course: str) -> tuple[Diagnostics, Compiled | None]:
    """courses/<course> compiled once per test run (every profile and analyzer), for tests that
    only read it: a course compile takes seconds, and some twenty test files used to make their own.
    Where `pnpm bundles` kept the course's compile from these same inputs (compiler/saved.py), it is
    read instead of compiled.
    Under xdist the first worker to need a course compiles it and the others load its pickle.
    Never change what it returns; a test that edits a course copies it and compiles the copy."""
    if course in _compiled:
        return _compiled[course]
    shared = os.environ.get(_SHARED)
    if shared is None or "PYTEST_XDIST_WORKER" not in os.environ:
        _compiled[course] = _compile(cli, course)
        return _compiled[course]
    stored = Path(shared) / f"{course}.pickle"
    with (Path(shared) / f"{course}.lock").open("w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if stored.exists():
            _compiled[course] = pickle.loads(stored.read_bytes())
        else:
            _compiled[course] = _compile(cli, course)
            partial = stored.with_suffix(".partial")
            partial.write_bytes(pickle.dumps(_compiled[course], protocol=pickle.HIGHEST_PROTOCOL))
            partial.replace(stored)
    return _compiled[course]


def trimmed_copy(
    course: str,
    parent: Path,
    units: list[str],
    *,
    audio: bool = True,
    cli: CoreCli | None = None,
) -> Path:
    """A copy of courses/<course> at parent/courses/<course> holding only `units`, its main track's
    (no other tracks), for a test that needs a few units and compiles the copy: a whole course takes
    seconds. Pictures and lexicons are where the repo has them (parent/courses/images,
    parent/lexicons). Given a cli, the copy is compiled and must have no errors: the course's own
    lexicon is then a copy, with the pinned forms only the units left out write taken out (each
    would be `form.pinned-differs`, an error: apc's)."""
    out = parent / "courses" / course
    shutil.copytree(
        ROOT / "courses" / course, out, ignore=None if audio else shutil.ignore_patterns("audio")
    )
    (parent / "courses" / "images").symlink_to(ROOT / "courses" / "images")
    path = out / "course.yaml"
    data = cast(dict[str, Any], yamlio.load(path.read_text(encoding="utf-8")))
    language = str(data["lexicon"])
    lexicons = parent / "lexicons"
    lexicons.mkdir()
    for entry in (ROOT / "lexicons").iterdir():
        if cli is not None and entry.name == language:
            shutil.copytree(entry, lexicons / entry.name)
        else:
            (lexicons / entry.name).symlink_to(entry)
    tracks = cast(list[dict[str, Any]], data.get("tracks") or [])
    assert set(units) <= {*data["units"], *(u for t in tracks for u in t["units"])}
    data["units"] = units
    data.pop("tracks", None)
    path.write_text(yamlio.dump(data), encoding="utf-8")
    if cli is None:
        return out
    diags, _ = compile_course(out, cli)
    differs = {
        (m.group(1), m.group(2))
        for d in diags.items
        if d.lint == "form.pinned-differs"
        if (m := re.match(r"'([^|]+)\|form:(\S*) ", d.message))
    }
    if differs:
        file = lexicons / language / "lexemes.yaml"
        lexicon = yamlio.load(file.read_text(encoding="utf-8"))
        for lexeme in cast(list[dict[str, Any]], lexicon["lexemes"]):
            forms = [
                f
                for f in cast(list[dict[str, Any]], lexeme.get("forms") or [])
                if (lexeme["id"], ";".join(f"{k}={v}" for k, v in sorted(f["feats"].items())))
                not in differs
            ]
            if forms:
                lexeme["forms"] = forms
            else:
                lexeme.pop("forms", None)
        file.write_text(yamlio.dump(lexicon), encoding="utf-8")
        diags, _ = compile_course(out, cli)
    errors = [d.format() for d in diags.items if d.severity == "error"]
    assert not errors, errors
    return out
