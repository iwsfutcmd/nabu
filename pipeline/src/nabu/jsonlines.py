"""A subprocess spoken to in JSON lines: one message a line on its stdin, one answer a line on its
stdout, in order. core-cli (the TypeScript grader, §5.1) runs this way, and so do the voice
runtimes that need an environment of their own (pipeline/runtimes: CosyVoice, VoxCPM2)."""

from __future__ import annotations

import contextlib
import json
import os
import selectors
import subprocess
import time
from collections.abc import Mapping, Sequence
from typing import Any, Self


class NoAnswerError(TimeoutError):
    """The process gave no answer to a message within its deadline."""


class JsonLinesProcess:
    """A long-lived subprocess and its pipes. `ask` sends a message and reads the answer, waiting
    `answer_timeout` seconds at most for it (None: as long as it takes); `close` ends the input,
    at whose end the process stops, and waits `timeout` seconds at most for it."""

    def __init__(
        self, command: Sequence[str], timeout: float, answer_timeout: float | None = None
    ) -> None:
        # Bytes, not text: the answer is read from the pipe's descriptor with a deadline, which a
        # text wrapper's own buffer would hide from the selector.
        self.process = subprocess.Popen(
            list(command),
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
        )
        self.timeout = timeout
        self.answer_timeout = answer_timeout
        self._pending = b""

    def __enter__(self) -> Self:
        return self

    def __exit__(self, *_: object) -> None:
        self.close()

    def ask(self, message: Mapping[str, Any]) -> dict[str, Any] | None:
        """The answer to `message`, or None if the process exited before giving one. Raises
        NoAnswerError, naming the message, when no answer comes within `answer_timeout`."""
        stdin = self.process.stdin
        assert stdin is not None
        text = json.dumps(message, ensure_ascii=False)
        stdin.write((text + "\n").encode("utf-8"))
        stdin.flush()
        line = self._readline(text)
        if line is None:
            return None
        answer: dict[str, Any] = json.loads(line.decode("utf-8"))
        return answer

    def _readline(self, asked: str) -> bytes | None:
        """The next line of the process's output (None at its end), read with the deadline."""
        stdout = self.process.stdout
        assert stdout is not None
        fd = stdout.fileno()
        deadline = None if self.answer_timeout is None else time.monotonic() + self.answer_timeout
        with selectors.DefaultSelector() as selector:
            selector.register(fd, selectors.EVENT_READ)
            while b"\n" not in self._pending:
                left = None if deadline is None else deadline - time.monotonic()
                if left is not None and (left <= 0 or not selector.select(left)):
                    # Its answer, if it ever came, would be taken for the next message's.
                    self.process.kill()
                    shown = asked if len(asked) <= 200 else asked[:200] + "…"
                    command = self.process.args
                    waited = self.answer_timeout
                    raise NoAnswerError(f"{command!r} gave no answer in {waited:g} s to {shown}")
                chunk = os.read(fd, 1 << 16)
                if not chunk:
                    return None
                self._pending += chunk
        line, _, self._pending = self._pending.partition(b"\n")
        return line

    def close(self) -> None:
        """Closes the process's input and waits for it to exit. Once it has exited, this only
        reaps it, so closing again does nothing. One still running after `timeout` is killed."""
        stdin = self.process.stdin
        if stdin is not None and not stdin.closed:
            # A process that died before reading a whole message leaves it in the buffer.
            with contextlib.suppress(BrokenPipeError):
                stdin.close()
        try:
            self.process.wait(timeout=self.timeout)
        except subprocess.TimeoutExpired:
            self.process.kill()
            self.process.wait()
            raise
