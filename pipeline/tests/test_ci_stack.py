"""CI on stacked pull requests (.github/scripts): one its stack's top covers waits for the
top's run. The scripts run on a small git repository, with a `gh` that answers from files."""

from __future__ import annotations

import json
import os
import shutil
import subprocess
from pathlib import Path
from typing import Any

import pytest

from .conftest import ROOT

SCRIPTS = ROOT / ".github" / "scripts"
pytestmark = pytest.mark.skipif(shutil.which("jq") is None, reason="needs jq")

GH = """#!/usr/bin/env bash
if [ "$2" = -X ]; then cat >> "$FAKE/posted"; exit; fi
case "$2" in
  */stacks) cat "$FAKE/stacks" ;;
  */check-runs*) sha=${2#*/commits/}; sha=${sha%%/*}
    cat "$FAKE/checks-$sha" 2>/dev/null || echo '{"check_runs": []}' ;;
  *) exit 1 ;;
esac
"""


class Repo:
    """main, and a branch a pull request, each on the one before."""

    def __init__(self, tmp: Path) -> None:
        self.dir = tmp / "repo"
        self.fake = tmp / "fake"
        (self.fake / "bin").mkdir(parents=True)
        gh = self.fake / "bin" / "gh"
        gh.write_text(GH)
        gh.chmod(0o755)
        self.dir.mkdir(parents=True)
        self.git("init", "-q", "-b", "main")
        self.git("remote", "add", "origin", str(self.dir))
        self.main = self.commit("README.md")
        self.git("update-ref", "refs/remotes/origin/main", self.main)

    def git(self, *args: str) -> str:
        who = (
            "-c",
            "user.name=t",
            "-c",
            "user.email=t@example.invalid",
            "-c",
            "commit.gpgsign=false",
        )
        done = subprocess.run(
            ["git", *who, *args], cwd=self.dir, check=True, capture_output=True, text=True
        )
        return done.stdout.strip()

    def commit(self, file: str, text: str = "x") -> str:
        path = self.dir / file
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)
        self.git("add", "-A")
        self.git("commit", "-q", "-m", file)
        return self.git("rev-parse", "HEAD")

    def stack(self, *prs: tuple[int, str]) -> None:
        listed = [{"number": n, "state": "open", "head": {"sha": sha}} for n, sha in prs]
        (self.fake / "stacks").write_text(json.dumps([{"open": True, "pull_requests": listed}]))

    def checks(self, sha: str, **conclusions: str) -> None:
        names = {
            "ci": "CI passed",
            "covered": "Covered by #2: its CI decides",
            "unit": "Unit tests",
        }
        runs = [
            {
                "id": i,
                "name": names[k],
                "app": {"id": 15368},
                "status": "completed",
                "conclusion": c,
            }
            for i, (k, c) in enumerate(conclusions.items())
        ]
        (self.fake / f"checks-{sha}").write_text(json.dumps({"check_runs": runs}))

    def run(self, script: str, *args: str, **env: str) -> str:
        output = self.fake / "output"
        output.write_text("")
        base = {
            "PATH": f"{self.fake / 'bin'}:{os.environ['PATH']}",
            "FAKE": str(self.fake),
            "GITHUB_OUTPUT": str(output),
            "REPO": "o/r",
            "EVENT": "pull_request",
            "DEFAULT_BRANCH": "main",
            "RUN_URL": "https://example.invalid/run",
            "POLL_SECONDS": "0",
        }
        done = subprocess.run(
            [str(SCRIPTS / script), *args],
            cwd=self.dir,
            env=base | env,
            capture_output=True,
            text=True,
        )
        assert done.returncode == 0, done.stderr
        return done.stdout

    def changes(self, pr: int, base: str, head: str, **env: str) -> dict[str, str]:
        self.run("ci-changes.sh", PR=str(pr), BASE=base, HEAD=head, **env)
        lines = (self.fake / "output").read_text().splitlines()
        return dict(line.split("=", 1) for line in lines)

    @property
    def posted(self) -> list[str]:
        """The commits "CI passed" was posted on."""
        path = self.fake / "posted"
        if not path.exists():
            return []
        decoder, text, found = json.JSONDecoder(), path.read_text().strip(), list[dict[str, Any]]()
        while text:
            value, end = decoder.raw_decode(text)
            found.append(value)
            text = text[end:].strip()
        assert all(v["name"] == "CI passed" and v["conclusion"] == "success" for v in found)
        return [v["head_sha"] for v in found]


@pytest.fixture
def repo(tmp_path: Path) -> Repo:
    return Repo(tmp_path)


def test_a_covered_pull_request_runs_nothing_and_the_top_runs(repo: Repo) -> None:
    low = repo.commit("packages/core/a.ts")
    top = repo.commit("packages/core/b.ts")
    repo.stack((1, low), (2, top))
    assert repo.changes(1, repo.main, low)["covered_by"] == "2"
    assert repo.changes(2, low, top) == {
        "code": "true",
        "pipeline": "true",
        "core": "true",
        "covered_by": "",
        "stacked": "true",
    }


@pytest.mark.parametrize(
    ("beneath", "code"),
    [
        ({}, "true"),
        ({"covered": "success"}, "true"),
        ({"unit": "cancelled", "ci": "success"}, "true"),
        ({"unit": "success", "ci": "success"}, "false"),
    ],
)
def test_a_top_of_prose_answers_for_what_is_untested_beneath(
    repo: Repo, beneath: dict[str, str], code: str
) -> None:
    low = repo.commit("packages/core/a.ts")
    top = repo.commit("docs/a.md")
    repo.stack((1, low), (2, top))
    repo.checks(low, **beneath)
    assert repo.changes(2, low, top)["code"] == code


def test_prose_on_main_runs_nothing(repo: Repo) -> None:
    head = repo.commit("docs/a.md")
    repo.stack()
    ran = repo.changes(1, repo.main, head)
    assert (ran["code"], ran["stacked"]) == ("false", "false")


@pytest.mark.parametrize(
    ("file", "pipeline", "code"),
    [
        ("languages/fa/lexemes.yaml", "true", "true"),
        ("numbers/fa.json", "false", "true"),
        ("languages/fa/notes/rules.md", "false", "false"),
    ],
)
def test_a_submodules_change_counts_by_its_files(
    repo: Repo, tmp_path: Path, file: str, pipeline: str, code: str
) -> None:
    theirs = Repo(tmp_path / "katantra")
    repo.git("clone", "-q", str(theirs.dir), "packages/katantra")
    base = repo.commit("apps/web/a.ts")
    repo.git("update-ref", "refs/remotes/origin/main", base)
    theirs.commit(file)
    repo.git("-C", "packages/katantra", "pull", "-q")
    head = repo.commit("docs/a.md")
    repo.stack()
    ran = repo.changes(1, base, head)
    assert (ran["pipeline"], ran["core"], ran["code"]) == (pipeline, pipeline, code)


def test_one_the_top_does_not_contain_yet_is_tested(repo: Repo) -> None:
    low = repo.commit("a.ts")
    top = repo.commit("b.ts")
    repo.git("checkout", "-q", low)
    pushed = repo.commit("c.ts")
    repo.stack((1, pushed), (2, top))
    assert repo.changes(1, repo.main, pushed)["covered_by"] == ""


def test_one_replayed_after_a_partial_merge_is_covered(repo: Repo) -> None:
    low = repo.commit("a.ts")
    top = repo.commit("b.ts")
    repo.git("checkout", "-q", repo.main)
    base = repo.commit("merged.ts")
    repo.git("cherry-pick", low)
    replayed = repo.git("rev-parse", "HEAD")
    repo.stack((1, replayed), (2, top))
    assert repo.changes(1, base, replayed)["covered_by"] == "2"


def test_the_top_passing_passes_those_that_wait(repo: Repo) -> None:
    low = repo.commit("a.ts")
    mid = repo.commit("b.ts")
    top = repo.commit("c.ts")
    repo.stack((1, low), (3, mid), (2, top))
    repo.checks(low, covered="success")
    repo.checks(mid, covered="success")
    repo.run("ci-cover.sh", "below", PR="2", HEAD=top)
    assert repo.posted == [low, mid]


@pytest.mark.parametrize("own", [{"unit": "failure", "ci": "failure"}, {"unit": "success"}])
def test_a_run_of_its_own_is_never_written_over(repo: Repo, own: dict[str, str]) -> None:
    low = repo.commit("a.ts")
    top = repo.commit("b.ts")
    repo.stack((1, low), (2, top))
    repo.checks(low, **own)
    repo.run("ci-cover.sh", "below", PR="2", HEAD=top)
    assert repo.posted == []


def test_one_that_failed_and_was_run_again_as_covered_waits(repo: Repo) -> None:
    low = repo.commit("a.ts")
    top = repo.commit("b.ts")
    repo.stack((1, low), (2, top))
    repo.checks(low, ci="failure", covered="success")
    repo.run("ci-cover.sh", "below", PR="2", HEAD=top)
    assert repo.posted == [low]


def test_a_head_the_top_lacks_is_not_passed(repo: Repo) -> None:
    low = repo.commit("a.ts")
    top = repo.commit("b.ts")
    repo.git("checkout", "-q", low)
    pushed = repo.commit("c.ts")
    repo.stack((1, pushed), (2, top))
    repo.checks(pushed, covered="success")
    repo.run("ci-cover.sh", "below", PR="2", HEAD=top)
    assert repo.posted == []


@pytest.mark.parametrize(
    ("top_checks", "passes"),
    [
        ({"unit": "success", "ci": "success"}, True),
        ({"unit": "success"}, False),
        ({"unit": "failure", "ci": "failure"}, False),
        # Superseded by a newer run (#407): green, but nothing was tested.
        ({"unit": "cancelled", "ci": "success"}, False),
    ],
)
def test_a_covered_one_asks_whether_the_top_has_passed(
    repo: Repo, top_checks: dict[str, str], passes: bool
) -> None:
    low = repo.commit("a.ts")
    top = repo.commit("b.ts")
    repo.stack((1, low), (2, top))
    repo.checks(low, covered="success")
    repo.checks(top, **top_checks)
    said = repo.run("ci-cover.sh", "self", "2", PR="1", HEAD=low)
    assert repo.posted == ([low] if passes else [])
    assert ("Waits for #2" in said) is not passes
