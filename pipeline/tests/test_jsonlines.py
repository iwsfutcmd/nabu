"""JSON lines to a subprocess (nabu.jsonlines): answers are read with a deadline, so a core-cli that
stops answering fails the compile in seconds, naming the request, instead of hanging it."""

from __future__ import annotations

import sys
import time

import pytest

from nabu.corecli import CoreCli
from nabu.jsonlines import JsonLinesProcess, NoAnswerError

#: A stand-in that reads every message and never answers.
SILENT = [sys.executable, "-c", "import sys, time\nfor _ in sys.stdin: time.sleep(3600)"]
#: A stand-in that answers each message with it, then writes a second answer in the same write.
ECHO_TWICE = [
    sys.executable,
    "-c",
    "import sys\nfor line in sys.stdin:\n    sys.stdout.write(line + line)\n    sys.stdout.flush()",
]


def test_a_core_cli_that_never_answers_fails_in_seconds_naming_the_request() -> None:
    started = time.monotonic()
    cli = CoreCli(SILENT, answer_timeout=1)
    try:
        with pytest.raises(NoAnswerError, match=r'gave no answer in 1 s to .*"op": "normalize"'):
            cli.result("normalize", text="سلام")
    finally:
        cli.close()
    assert time.monotonic() - started < 10
    assert cli.process.returncode is not None  # killed, not left behind


def test_answers_are_read_one_line_at_a_time() -> None:
    with JsonLinesProcess(ECHO_TWICE, timeout=5, answer_timeout=5) as process:
        assert process.ask({"n": 1, "text": "سلام"}) == {"n": 1, "text": "سلام"}
        # The second copy came in the same read: it is the next answer, not lost.
        assert process.ask({"n": 2}) == {"n": 1, "text": "سلام"}


def test_none_when_the_process_exits_without_answering() -> None:
    exits = [sys.executable, "-c", "import sys\nsys.stdin.readline()"]
    with JsonLinesProcess(exits, timeout=5) as process:
        assert process.answer_timeout is None
        assert process.ask({"op": "anything"}) is None
